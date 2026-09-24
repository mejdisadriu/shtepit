import "server-only";

import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/config/env";
import type { WhatsAppSendInput } from "./types";

export type DevWhatsAppOutboxEntry = {
  to: string;
  text: string;
  template: string | null;
  variables: Record<string, string> | null;
  recordedAt: string;
};

const globalForOutbox = globalThis as unknown as {
  nexaDevWhatsAppOutbox?: DevWhatsAppOutboxEntry[];
};

function outboxPath(): string {
  return path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
}

export function isDevWhatsAppOutboxEnabled(): boolean {
  return env().NODE_ENV === "development";
}

export async function recordDevWhatsAppOutbox(
  input: WhatsAppSendInput,
): Promise<DevWhatsAppOutboxEntry> {
  const entry: DevWhatsAppOutboxEntry = {
    to: input.to,
    text: input.text ?? "",
    template: input.template ?? null,
    variables: input.variables ?? null,
    recordedAt: new Date().toISOString(),
  };

  if (!isDevWhatsAppOutboxEnabled()) return entry;

  const list = globalForOutbox.nexaDevWhatsAppOutbox ?? [];
  list.push(entry);
  if (list.length > 50) list.shift();
  globalForOutbox.nexaDevWhatsAppOutbox = list;

  try {
    await mkdir(path.dirname(outboxPath()), { recursive: true });
    await appendFile(outboxPath(), `${JSON.stringify(entry)}\n`, "utf8");
  } catch {
    // Best-effort persistence; in-memory copy still works for this process.
  }

  return entry;
}

export function latestDevWhatsAppOutboxForPhone(phone: string): DevWhatsAppOutboxEntry | null {
  const normalized = phone.replace(/\s+/g, "");
  const list = globalForOutbox.nexaDevWhatsAppOutbox ?? [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i]!.to.replace(/\s+/g, "") === normalized) return list[i]!;
  }
  return null;
}

export async function latestDevWhatsAppOutboxFromDisk(): Promise<DevWhatsAppOutboxEntry | null> {
  const list = globalForOutbox.nexaDevWhatsAppOutbox ?? [];
  if (list.length > 0) return list[list.length - 1]!;

  if (!isDevWhatsAppOutboxEnabled()) return null;

  try {
    const raw = await readFile(outboxPath(), "utf8");
    const lines = raw.trim().split("\n").filter(Boolean);
    if (lines.length === 0) return null;
    return JSON.parse(lines[lines.length - 1]!) as DevWhatsAppOutboxEntry;
  } catch {
    return null;
  }
}
