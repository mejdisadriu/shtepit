import "server-only";

import { mkdir, appendFile, readFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/config/env";
import type { Mail } from "./mailer";

export type DevOutboxEntry = {
  to: string;
  subject: string;
  url: string | null;
  text: string;
  recordedAt: string;
};

const globalForOutbox = globalThis as unknown as {
  nexaDevOutbox?: DevOutboxEntry[];
};

function extractUrl(text: string): string | null {
  const match = text.match(/https?:\/\/\S+/);
  return match ? match[0].replace(/[)\].,]+$/, "") : null;
}

function outboxPath(): string {
  return path.join(process.cwd(), ".data", "dev-outbox.jsonl");
}

export function isDevOutboxEnabled(): boolean {
  return env().NODE_ENV === "development";
}

/** Retains the latest dev-only copies of undelivered mail (including action links). */
export async function recordDevOutbox(mail: Mail): Promise<DevOutboxEntry> {
  const entry: DevOutboxEntry = {
    to: mail.to.toLowerCase(),
    subject: mail.subject,
    url: extractUrl(mail.text),
    text: mail.text,
    recordedAt: new Date().toISOString(),
  };

  if (!isDevOutboxEnabled()) return entry;

  const list = globalForOutbox.nexaDevOutbox ?? [];
  list.push(entry);
  if (list.length > 50) list.shift();
  globalForOutbox.nexaDevOutbox = list;

  try {
    await mkdir(path.dirname(outboxPath()), { recursive: true });
    await appendFile(outboxPath(), `${JSON.stringify(entry)}\n`, "utf8");
  } catch {
    // Best-effort persistence; in-memory copy still works for this process.
  }

  return entry;
}

export function latestDevOutboxForEmail(email: string): DevOutboxEntry | null {
  const normalized = email.toLowerCase();
  const list = globalForOutbox.nexaDevOutbox ?? [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i]!.to === normalized) return list[i]!;
  }
  return null;
}

export async function latestDevOutboxForEmailFromDisk(
  email: string,
): Promise<DevOutboxEntry | null> {
  const fromMemory = latestDevOutboxForEmail(email);
  if (fromMemory) return fromMemory;

  if (!isDevOutboxEnabled()) return null;

  try {
    const raw = await readFile(outboxPath(), "utf8");
    const lines = raw.trim().split("\n").filter(Boolean);
    const normalized = email.toLowerCase();
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const entry = JSON.parse(lines[i]!) as DevOutboxEntry;
      if (entry.to === normalized) return entry;
    }
  } catch {
    return null;
  }

  return null;
}
