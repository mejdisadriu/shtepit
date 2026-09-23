/**
 * Node custom resolver for CLI scripts under scripts/.
 * Maps @/* → src/* and server-only → test stub (same as Vitest).
 */
import { existsSync, statSync } from "node:fs";
import { dirname, resolve as pathResolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const hookDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = pathResolve(hookDir, "..");
const srcRoot = pathResolve(repoRoot, "src");
const serverOnlyStub = pathResolve(repoRoot, "src/tests/helpers/server-only-stub.ts");

function resolveAlias(specifier) {
  if (specifier === "server-only") {
    return pathToFileURL(serverOnlyStub).href;
  }

  if (!specifier.startsWith("@/")) {
    return null;
  }

  const rel = specifier.slice(2);
  const candidates = [
    pathResolve(srcRoot, rel),
    pathResolve(srcRoot, `${rel}.ts`),
    pathResolve(srcRoot, `${rel}.tsx`),
    pathResolve(srcRoot, rel, "index.ts"),
  ];

  for (const filePath of candidates) {
    if (!existsSync(filePath)) continue;
    if (statSync(filePath).isDirectory()) {
      const indexTs = pathResolve(filePath, "index.ts");
      if (existsSync(indexTs)) {
        return pathToFileURL(indexTs).href;
      }
      continue;
    }
    return pathToFileURL(filePath).href;
  }

  return pathToFileURL(pathResolve(srcRoot, `${rel}.ts`)).href;
}

export async function resolve(specifier, context, nextResolve) {
  const mapped = resolveAlias(specifier);
  if (mapped) {
    return { shortCircuit: true, url: mapped };
  }

  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith(".") && context.parentURL) {
      const parentDir = dirname(fileURLToPath(context.parentURL));
      const base = specifier.endsWith(".ts") ? specifier : `${specifier}.ts`;
      const candidate = pathResolve(parentDir, base);
      if (existsSync(candidate)) {
        return { shortCircuit: true, url: pathToFileURL(candidate).href };
      }
    }
    throw error;
  }
}
