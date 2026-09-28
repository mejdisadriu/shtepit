/** Client-safe template variable substitution. */

export function renderDocumentTemplate(
  bodyMarkdown: string,
  variables: Record<string, string>,
): string {
  let out = bodyMarkdown;
  for (const [key, value] of Object.entries(variables)) {
    out = out.replaceAll(`{{${key}}}`, value);
  }
  return out;
}
