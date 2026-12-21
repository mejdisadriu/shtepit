import "server-only";

/**
 * Server-side environment configuration.
 *
 * Never import this from a client component — it reads secrets.
 *
 * Phase 1 deliberately tolerates missing configuration in development so the
 * application still boots and can *show* what is unconfigured, rather than
 * crashing or silently pretending a feature works. In production the same
 * variables are mandatory and a missing one is a hard startup failure.
 * See docs/adr/0005-no-fake-functionality.md.
 */
import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production";

/** Vercel may inject BLOB_READ_WRITE_TOKEN or a prefixed *_READ_WRITE_TOKEN when Blob is linked. */
export function resolveBlobReadWriteToken(
  source: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const direct = source.BLOB_READ_WRITE_TOKEN?.trim();
  if (direct) return direct;

  const tokens = Object.entries(source)
    .filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[1].trim().length > 0,
    )
    .filter(([key]) => key.endsWith("_READ_WRITE_TOKEN"));

  const blobNamed = tokens.find(([key]) => key.includes("BLOB"));
  if (blobNamed) return blobNamed[1].trim();
  if (tokens.length === 1) return tokens[0][1].trim();
  return undefined;
}

/** Canonical env input: apply aliases before Zod parse and production checks. */
export function normalizeProcessEnv(
  source: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const smtpPass =
    source.SMTP_PASS?.trim() ||
    source.SMTP_PASSWORD?.trim() ||
    undefined;

  const blobToken = resolveBlobReadWriteToken(source);

  return {
    ...source,
    ...(smtpPass ? { SMTP_PASS: smtpPass } : {}),
    ...(blobToken ? { BLOB_READ_WRITE_TOKEN: blobToken } : {}),
  };
}

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  APP_URL: z.url().default("http://localhost:3000"),

  /** PostgreSQL connection string. Required in production. */
  DATABASE_URL: z.string().min(1).optional(),

  /**
   * Enables GET /api/internal/db-diagnostic (Bearer or X-Db-Diagnostic-Secret).
   * Omit in normal operation; remove after production troubleshooting.
   */
  DB_DIAGNOSTIC_SECRET: z.string().min(16).optional(),

  /** Signing secret for sessions. Required in production. */
  AUTH_SECRET: z.string().min(32).optional(),
  AUTH_URL: z.url().optional(),

  /** Google OAuth (optional). Redirect: {AUTH_URL}/api/auth/callback/google */
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),

  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  SMTP_USER: z.string().min(1).optional(),
  /** Canonical SMTP password (set in production). */
  SMTP_PASS: z.string().min(1).optional(),
  /** @deprecated Use SMTP_PASS — still read from the environment and merged in normalizeProcessEnv. */
  SMTP_PASSWORD: z.string().min(1).optional(),
  MAIL_FROM: z.string().min(1).optional(),

  /** When true, explicit demo-data actions are enabled. Never enable in production. */
  NEXA_DEMO_MODE: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .default("false")
    .transform((v) => v === "true" || v === "1"),

  /** Object storage driver: local (dev), vercel_blob (Vercel production), s3/r2/supabase (planned). */
  STORAGE_DRIVER: z
    .enum(["local", "vercel_blob", "s3", "r2", "supabase"])
    .default("local"),
  /** Directory for the local storage driver. Defaults to .data/storage under the project root. */
  LOCAL_STORAGE_PATH: z.string().min(1).optional(),
  /** Vercel Blob read-write token (auto-injected on Vercel when a Blob store is linked). */
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),

  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  AI_MODEL: z.string().min(1).optional().default("claude-sonnet-4-20250514"),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(256).max(8192).optional().default(2048),
  AI_MAX_CALLS_PER_USER_PER_MINUTE: z.coerce.number().int().min(1).max(120).optional().default(12),

  TWILIO_ACCOUNT_SID: z.string().min(1).optional(),
  TWILIO_AUTH_TOKEN: z.string().min(1).optional(),
  TWILIO_WHATSAPP_FROM: z.string().min(1).optional(),

  NOTARY_REMINDER_HOURS_BEFORE: z.coerce.number().int().min(1).max(168).optional().default(24),
  VIEWING_REMINDER_HOURS_BEFORE: z.coerce.number().int().min(1).max(168).optional().default(2),

  /** Comma-separated emails granted super_admin until added to platform_staff. */
  PLATFORM_ADMIN_EMAILS: z.string().optional(),

  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),

  /** Optional OSRM-compatible router base URL for travel-time search. */
  OSRM_BASE_URL: z.string().url().optional(),
}).transform((data) => ({
  ...data,
  SMTP_PASS: data.SMTP_PASS || data.SMTP_PASSWORD,
}));

export type ServerEnv = z.infer<typeof schema>;

const PRODUCTION_REQUIRED_KEYS = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "SMTP_HOST",
  "SMTP_USER",
  "SMTP_PASS",
  "MAIL_FROM",
] as const satisfies readonly (keyof ServerEnv)[];

export function missingProductionEnvKeys(data: ServerEnv): string[] {
  return PRODUCTION_REQUIRED_KEYS.filter((key) => {
    const value = data[key];
    return typeof value !== "string" || value.length === 0;
  });
}

function load(): ServerEnv {
  const parsed = schema.safeParse(normalizeProcessEnv());

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  // `next build` runs with NODE_ENV=production but has no business needing
  // production secrets. Validation still happens on the first request the
  // built server handles.
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

  if (isProduction && !isBuildPhase) {
    const missing = missingProductionEnvKeys(parsed.data);
    if (missing.length > 0) {
      throw new Error(
        `Missing required production environment variables: ${missing.join(", ")}. ` +
          `See .env.example.`,
      );
    }
  }

  return parsed.data;
}

let cached: ServerEnv | undefined;

export function env(): ServerEnv {
  cached ??= load();
  return cached;
}

/**
 * Origin used for Better Auth and verification links.
 * Prefers AUTH_URL, then non-localhost APP_URL, then VERCEL_URL in production deploys.
 */
export function resolvePublicAppUrl(source: ServerEnv = env()): string {
  const strip = (url: string) => url.replace(/\/$/, "");
  if (source.AUTH_URL) return strip(source.AUTH_URL);
  if (source.APP_URL && !source.APP_URL.includes("localhost")) {
    return strip(source.APP_URL);
  }
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "");
    return `https://${host}`;
  }
  return strip(source.APP_URL);
}

/** Test-only: clears the memoised environment so a test can vary it. */
export function resetEnvCache() {
  cached = undefined;
}
