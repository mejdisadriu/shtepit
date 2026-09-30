/** Browser-safe app origin for auth client callbacks (no secrets). */
export function publicAppOrigin(): string | undefined {
  // Always match the tab the user opened (www vs apex). A baked-in NEXT_PUBLIC_APP_URL
  // that differs from window.origin sends auth requests cross-origin and sign-up fails.
  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/$/, "");
  }
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return undefined;
}
