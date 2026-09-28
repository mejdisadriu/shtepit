import "server-only";

import { randomUUID } from "node:crypto";

import type { PropertySearchState } from "@/lib/marketplace/ai-search/schema";
import { propertySearchStateSchema } from "@/lib/marketplace/ai-search/schema";

type Session = {
  state: PropertySearchState;
  updatedAt: number;
};

const TTL_MS = 60 * 60 * 1000;

const globalSessions = globalThis as unknown as {
  nexaAiSearchSessions?: Map<string, Session>;
};

function sessions(): Map<string, Session> {
  globalSessions.nexaAiSearchSessions ??= new Map();
  return globalSessions.nexaAiSearchSessions;
}

function prune(): void {
  const now = Date.now();
  for (const [id, session] of sessions()) {
    if (now - session.updatedAt > TTL_MS) sessions().delete(id);
  }
}

export function resolveSessionId(provided: string | undefined): string {
  prune();
  const trimmed = provided?.trim();
  if (trimmed && trimmed.length <= 64) {
    if (!sessions().has(trimmed)) {
      sessions().set(trimmed, { state: {}, updatedAt: Date.now() });
    }
    return trimmed;
  }
  const id = randomUUID();
  sessions().set(id, { state: {}, updatedAt: Date.now() });
  return id;
}

export function getSessionState(sessionId: string): PropertySearchState {
  prune();
  return sessions().get(sessionId)?.state ?? {};
}

export function setSessionState(sessionId: string, state: PropertySearchState): void {
  sessions().set(sessionId, {
    state: propertySearchStateSchema.parse(state),
    updatedAt: Date.now(),
  });
}

export function resetSessionsForTests(): void {
  sessions().clear();
}
