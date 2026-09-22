/**
 * Authentication and organization creation against real PostgreSQL.
 *
 * Skipped unless NEXA_LIVE_DB_TESTS=1, which `pnpm test:live` sets. The gate is
 * deliberate: this suite creates real accounts and organizations, so it must
 * never run merely because DATABASE_URL happens to be present in the shell.
 *
 * Requests go through auth.handler() with standard Request objects — the same
 * entry point src/app/api/auth/[...all]/route.ts uses — so what passes here is
 * the path production takes, not a rearranged copy of it.
 *
 * Apply migrations first: pnpm db:migrate
 */
import { randomBytes } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Verification links exist only inside the email that carries them, so the
 * mailer is captured rather than stubbed away. Hoisted because vi.mock factories
 * run before module-level initialisers.
 */
const { sentMail } = vi.hoisted(() => ({
  sentMail: [] as { to: string; subject: string; text: string }[],
}));

vi.mock("@/lib/email/mailer", () => ({
  sendMail: async (mail: { to: string; subject: string; text: string }) => {
    sentMail.push(mail);
  },
}));

const enabled = process.env.NEXA_LIVE_DB_TESTS === "1";

const BASE = "http://localhost:3000";
const PASSWORD = "correct-horse-battery-staple";

/** Unique per run so repeated runs never collide on the email unique index. */
const run = randomBytes(4).toString("hex");
const alice = `alice-${run}@nexa.test`;
const bob = `bob-${run}@nexa.test`;

type Auth = Awaited<typeof import("@/lib/auth/auth")>["getAuth"] extends () => infer A
  ? A
  : never;

let auth: Auth;
let db: Awaited<typeof import("@/lib/db/client")>["getDb"] extends () => infer D ? D : never;
let runInOrgContext: Awaited<typeof import("@/lib/db/tenant")>["runInOrgContext"];
let schema: Awaited<typeof import("@/lib/db/schema")>["schema"];

async function post(path: string, body: unknown, cookie?: string) {
  return auth.handler(
    new Request(`${BASE}/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    }),
  );
}

async function get(path: string, cookie?: string) {
  return auth.handler(
    new Request(`${BASE}/api/auth${path}`, {
      headers: cookie ? { cookie } : {},
    }),
  );
}

/** Collapses Set-Cookie headers into a Cookie header the next request can send. */
function cookiesFrom(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}

/** The most recent verification link sent to an address. */
function verificationUrl(email: string): string {
  const mail = [...sentMail].reverse().find((m) => m.to === email);
  if (!mail) throw new Error(`No mail was sent to ${email}`);
  const match = mail.text.match(/https?:\/\/\S+/);
  if (!match) throw new Error(`No link in mail to ${email}: ${mail.text}`);
  return match[0];
}

describe.skipIf(!enabled)("authentication against real PostgreSQL", () => {
  let aliceCookie = "";
  let aliceOrgId = "";
  let bobOrgId = "";

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) {
      throw new Error("NEXA_LIVE_DB_TESTS=1 but DATABASE_URL is unset.");
    }
    // Real signing, but never a secret that also protects real sessions.
    process.env.AUTH_SECRET ||= randomBytes(32).toString("hex");

    const { resetEnvCache } = await import("@/lib/config/env");
    resetEnvCache();

    auth = (await import("@/lib/auth/auth")).getAuth();
    db = (await import("@/lib/db/client")).getDb();
    ({ runInOrgContext } = await import("@/lib/db/tenant"));
    ({ schema } = await import("@/lib/db/schema"));

    // A missing schema should say so, not surface as a confusing query error.
    try {
      await db.select().from(schema.users).limit(1);
    } catch (cause) {
      throw new Error(
        "Could not read the users table. Run `pnpm db:migrate` first.",
        { cause },
      );
    }
  });

  afterAll(async () => {
    // Leave the database as it was found, even if assertions failed midway.
    if (!db || !schema) return;
    const created = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(inArray(schema.users.email, [alice, bob]));
    const ids = created.map((u) => u.id);

    const orgIds = [aliceOrgId, bobOrgId].filter(Boolean);
    if (orgIds.length > 0) {
      await db.delete(schema.organizations).where(inArray(schema.organizations.id, orgIds));
    }
    if (ids.length > 0) {
      await db.delete(schema.users).where(inArray(schema.users.id, ids));
    }

    await db.$client.end({ timeout: 5 });
  });

  it("creates an account and sends a verification email", async () => {
    const response = await post("/sign-up/email", {
      name: "Alice Agent",
      email: alice,
      password: PASSWORD,
    });

    expect(response.status).toBe(200);

    const [row] = await db
      .select({ id: schema.users.id, verified: schema.users.emailVerified })
      .from(schema.users)
      .where(eq(schema.users.email, alice));

    expect(row).toBeDefined();
    expect(row.verified).toBe(false);
    expect(sentMail.some((m) => m.to === alice)).toBe(true);
  });

  it("stores the password as a hash, never as plaintext", async () => {
    const [account] = await db
      .select({ password: schema.accounts.password })
      .from(schema.accounts)
      .innerJoin(schema.users, eq(schema.users.id, schema.accounts.userId))
      .where(eq(schema.users.email, alice));

    expect(account.password).toBeTruthy();
    expect(account.password).not.toContain(PASSWORD);
  });

  it("refuses sign-in until the address is verified", async () => {
    const response = await post("/sign-in/email", { email: alice, password: PASSWORD });

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(cookiesFrom(response)).not.toContain("session_token");
  });

  it("verifies the address through the emailed link", async () => {
    const url = new URL(verificationUrl(alice));
    const response = await get(`${url.pathname.replace("/api/auth", "")}${url.search}`);

    // Better Auth redirects after a successful verification.
    expect([200, 302]).toContain(response.status);

    const [row] = await db
      .select({ verified: schema.users.emailVerified })
      .from(schema.users)
      .where(eq(schema.users.email, alice));

    expect(row.verified).toBe(true);
  });

  it("signs in a verified account and persists the session", async () => {
    const response = await post("/sign-in/email", { email: alice, password: PASSWORD });
    expect(response.status).toBe(200);

    aliceCookie = cookiesFrom(response);
    expect(aliceCookie).toContain("session_token");

    const session = await get("/get-session", aliceCookie);
    const body = (await session.json()) as { user?: { email?: string } } | null;
    expect(body?.user?.email).toBe(alice);
  });

  it("rejects the wrong password", async () => {
    const response = await post("/sign-in/email", { email: alice, password: "not-the-password" });
    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it("makes the creator an owner of a new organization", async () => {
    const response = await post(
      "/organization/create",
      { name: `Alice Realty ${run}`, slug: `alice-realty-${run}` },
      aliceCookie,
    );
    expect(response.status).toBe(200);

    const created = (await response.json()) as { id: string };
    aliceOrgId = created.id;
    expect(aliceOrgId).toBeTruthy();

    const [membership] = await db
      .select({ role: schema.memberships.role, userId: schema.memberships.userId })
      .from(schema.memberships)
      .where(eq(schema.memberships.organizationId, aliceOrgId));

    expect(membership.role).toBe("owner");

    const [user] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, alice));
    expect(membership.userId).toBe(user.id);
  });

  it("hides one organization's members from another", async () => {
    // A second, entirely separate tenant.
    await post("/sign-up/email", { name: "Bob Broker", email: bob, password: PASSWORD });
    const bobUrl = new URL(verificationUrl(bob));
    await get(`${bobUrl.pathname.replace("/api/auth", "")}${bobUrl.search}`);
    const bobSignIn = await post("/sign-in/email", { email: bob, password: PASSWORD });
    const bobCookie = cookiesFrom(bobSignIn);

    const bobOrg = await post(
      "/organization/create",
      { name: `Bob Brokerage ${run}`, slug: `bob-brokerage-${run}` },
      bobCookie,
    );
    bobOrgId = ((await bobOrg.json()) as { id: string }).id;
    expect(bobOrgId).toBeTruthy();

    // Scoped to Alice's organization, Bob's membership must be invisible — the
    // query deliberately omits a WHERE clause, so only RLS can exclude it.
    const visibleToAlice = await runInOrgContext(db, aliceOrgId, (tx) =>
      tx.select({ organizationId: schema.memberships.organizationId }).from(schema.memberships),
    );

    expect(visibleToAlice.length).toBeGreaterThan(0);
    expect(visibleToAlice.every((m) => m.organizationId === aliceOrgId)).toBe(true);

    const visibleToBob = await runInOrgContext(db, bobOrgId, (tx) =>
      tx.select({ organizationId: schema.memberships.organizationId }).from(schema.memberships),
    );

    expect(visibleToBob.every((m) => m.organizationId === bobOrgId)).toBe(true);
  });

  it("denies the restricted role access to credential tables", async () => {
    // nexa_app must never reach password hashes or session tokens, whatever
    // organization it is scoped to.
    await expect(
      runInOrgContext(db, aliceOrgId, (tx) => tx.select().from(schema.accounts)),
    ).rejects.toThrow();
  });
});
