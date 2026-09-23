/**
 * Mint a fresh email-verification URL (development only).
 *
 *   pnpm dev:auth-link you@example.com
 *
 * Uses the same JWT shape Better Auth expects at /verify-email.
 */
import { signJWT } from "../node_modules/better-auth/dist/crypto/jwt.mjs";
import postgres from "postgres";

const emailArg = process.argv[2]?.trim().toLowerCase();

if (!emailArg) {
  console.error("Usage: pnpm dev:auth-link <email>");
  process.exit(1);
}

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run in production.");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
const secret = process.env.AUTH_SECRET;
const base = process.env.AUTH_URL ?? process.env.APP_URL ?? "http://localhost:3000";

if (!url || !secret || secret.length < 32) {
  console.error("Set DATABASE_URL and AUTH_SECRET (32+ chars) in .env.local");
  process.exit(1);
}

const client = postgres(url, { max: 1 });

try {
  const users = await client`
    SELECT id, email, email_verified FROM users WHERE lower(email) = ${emailArg} LIMIT 1
  `;
  if (users.length === 0) {
    console.error(`No user found for ${emailArg}`);
    process.exit(1);
  }

  const user = users[0]!;
  if (user.email_verified) {
    console.log(`Already verified: ${user.email}`);
    process.exit(0);
  }

  const token = await signJWT({ email: emailArg }, secret, 3600);

  const verifyUrl = `${base.replace(/\/$/, "")}/verify-email?token=${token}&callbackURL=${encodeURIComponent("/")}`;

  console.log("\nVerification link (expires in 1 hour):\n");
  console.log(verifyUrl);
  console.log("");
} finally {
  await client.end();
}
