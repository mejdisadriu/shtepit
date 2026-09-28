export const MARKETPLACE_AI_SESSION_STORAGE_KEY = "nexa-ai-search-session";

export function getOrCreateMarketplaceAiSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(MARKETPLACE_AI_SESSION_STORAGE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(MARKETPLACE_AI_SESSION_STORAGE_KEY, id);
  }
  return id;
}

export function persistMarketplaceAiSessionId(sessionId: string | undefined): void {
  if (typeof window === "undefined" || !sessionId?.trim()) return;
  window.localStorage.setItem(MARKETPLACE_AI_SESSION_STORAGE_KEY, sessionId.trim());
}
