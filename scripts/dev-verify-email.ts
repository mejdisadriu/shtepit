/**
 * Mark an account verified without SMTP (development only).
 *
 *   pnpm dev:verify-email you@example.com
 */
import postgres from "postgres";

const emailArg = process.argv[2]?.trim().toLowerCase();

if (!emailArg) {
  console.error("Usage: pnpm dev:verify-email <email>");
  process.exit(1);
}

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run in production.");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = postgres(url, { max: 1 });

try {
  const updated = await client`
    UPDATE users
    SET email_verified = true, updated_at = now()
    WHERE lower(email) = ${emailArg}
    RETURNING id, email, email_verified
  `;

  if (updated.length === 0) {
    console.error(`No user found for ${emailArg}`);
    process.exit(1);
  }

  await client`
    DELETE FROM verifications WHERE lower(identifier) = ${emailArg}
  `;

  console.log(`Verified ${updated[0]!.email} — you can sign in now.`);
} finally {
  await client.end();
}
