import "server-only";

import { createHash, randomUUID } from "node:crypto";

import type { OrgContext } from "@/lib/authz/guards";
import { AppError } from "@/lib/errors";

export type PendingActionRecord = {
  id: string;
  organizationId: string;
  userId: string;
  toolName: string;
  input: unknown;
  preview: string;
  payloadHash: string;
  expiresAt: number;
};

const TTL_MS = 15 * 60 * 1000;

const globalPending = globalThis as unknown as {
  nexaAiPendingActions?: Map<string, PendingActionRecord>;
};

function store(): Map<string, PendingActionRecord> {
  globalPending.nexaAiPendingActions ??= new Map();
  return globalPending.nexaAiPendingActions;
}

function hashPayload(toolName: string, input: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify({ toolName, input }))
    .digest("hex");
}

export function createPendingAction(input: {
  org: OrgContext;
  toolName: string;
  toolInput: unknown;
  preview: string;
}): PendingActionRecord {
  const record: PendingActionRecord = {
    id: randomUUID(),
    organizationId: input.org.organization.id,
    userId: input.org.user.id,
    toolName: input.toolName,
    input: input.toolInput,
    preview: input.preview,
    payloadHash: hashPayload(input.toolName, input.toolInput),
    expiresAt: Date.now() + TTL_MS,
  };
  store().set(record.id, record);
  return record;
}

export function getPendingAction(actionId: string): PendingActionRecord | undefined {
  const record = store().get(actionId);
  if (!record) return undefined;
  if (Date.now() > record.expiresAt) {
    store().delete(actionId);
    return undefined;
  }
  return record;
}

export function assertPendingForUser(
  record: PendingActionRecord,
  org: OrgContext,
): void {
  if (record.organizationId !== org.organization.id || record.userId !== org.user.id) {
    throw new AppError("forbidden", "This confirmation is not available.");
  }
}

export function consumePendingAction(actionId: string): PendingActionRecord | undefined {
  const record = getPendingAction(actionId);
  if (!record) return undefined;
  store().delete(actionId);
  return record;
}

export function rejectPendingAction(actionId: string, org: OrgContext): boolean {
  const record = getPendingAction(actionId);
  if (!record) return false;
  assertPendingForUser(record, org);
  store().delete(actionId);
  return true;
}

export function resetPendingActionsForTests(): void {
  store().clear();
}

export { hashPayload };
