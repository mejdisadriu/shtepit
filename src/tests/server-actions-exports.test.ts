/**
 * Next.js "use server" modules may only export async functions.
 * State shapes and initial values live in sibling action-state.ts files.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SERVER_ACTION_FILES = [
  "src/app/(app)/[orgSlug]/crm/actions.ts",
  "src/app/(app)/[orgSlug]/properties/actions.ts",
  "src/app/(app)/[orgSlug]/settings/actions.ts",
  "src/app/(marketplace)/actions.ts",
  "src/app/(auth)/sign-in/actions.ts",
  "src/app/(consumer-account)/account/actions.ts",
  "src/app/(consumer-account)/account/settings/actions.ts",
];

describe('"use server" action modules', () => {
  it.each(SERVER_ACTION_FILES)("%s exports only async functions", (relativePath) => {
    const content = readFileSync(join(process.cwd(), relativePath), "utf8");
    expect(content.startsWith('"use server"')).toBe(true);

    const illegalExports = content.match(/^export (?!async function)\w+/gm);
    expect(illegalExports, `Move to action-state.ts: ${illegalExports?.join(", ")}`).toBeNull();
  });
});
