/** Client-safe ICS download path for a viewing (requires signed-in agency session). */
export function viewingIcsHref(orgSlug: string, viewingId: string): string {
  return `/api/${encodeURIComponent(orgSlug)}/viewings/${encodeURIComponent(viewingId)}/ics`;
}
