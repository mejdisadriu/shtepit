/**
 * Preload for `node --import ./scripts/node-preload.mjs` when running scripts/*.ts
 * that transitively import application code using @/ path aliases.
 */
import { register } from "node:module";

register("./node-alias-hook.mjs", import.meta.url);
