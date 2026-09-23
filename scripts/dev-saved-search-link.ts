#!/usr/bin/env node
/**
 * Prints the latest dev-outbox confirmation link for a saved-search email.
 * Usage: pnpm dev:saved-search-link alerts@example.com
 */
import { latestDevOutboxForEmailFromDisk } from "../src/lib/email/dev-outbox.ts";

const email = process.argv[2];
if (!email) {
  console.error("Usage: pnpm dev:saved-search-link <email>");
  process.exit(1);
}

const entry = await latestDevOutboxForEmailFromDisk(email);
if (!entry?.url) {
  console.error(`No dev outbox entry with a link found for ${email}.`);
  process.exit(1);
}

console.log(entry.url);
