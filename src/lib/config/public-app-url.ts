/** Browser-safe app origin for auth client callbacks (no secrets). */
export function publicAppOrigin(): string | undefined {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return undefined;
}
