import { readFile } from "node:fs/promises";
import path from "node:path";

import type { DevWhatsAppOutboxEntry } from "@/lib/whatsapp/dev-outbox";

export function devWhatsAppOutboxPath(): string {
  return path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
}

export function devEmailOutboxPath(): string {
  return path.join(process.cwd(), ".data", "dev-outbox.jsonl");
}

export async function readDevWhatsAppOutboxEntries(): Promise<DevWhatsAppOutboxEntry[]> {
  try {
    const raw = await readFile(devWhatsAppOutboxPath(), "utf8");
    return raw
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as DevWhatsAppOutboxEntry);
  } catch {
    return [];
  }
}

/** Line count in the JSONL file (for isolating entries written during a test action). */
export async function countDevWhatsAppOutboxLines(): Promise<number> {
  const entries = await readDevWhatsAppOutboxEntries();
  return entries.length;
}

export async function readNewDevWhatsAppOutboxEntries(
  sinceLineCount: number,
): Promise<DevWhatsAppOutboxEntry[]> {
  const all = await readDevWhatsAppOutboxEntries();
  return all.slice(sinceLineCount);
}

export async function readNewDevEmailOutboxLines(sinceLineCount: number): Promise<string[]> {
  try {
    const raw = await readFile(devEmailOutboxPath(), "utf8");
    const lines = raw.trim().split("\n").filter(Boolean);
    return lines.slice(sinceLineCount);
  } catch {
    return [];
  }
}

export async function countDevEmailOutboxLines(): Promise<number> {
  try {
    const raw = await readFile(devEmailOutboxPath(), "utf8");
    return raw.trim().split("\n").filter(Boolean).length;
  } catch {
    return 0;
  }
}
