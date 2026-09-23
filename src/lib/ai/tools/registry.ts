import "server-only";

import type { RegisteredTool } from "@/lib/ai/tools/types";

const registry = new Map<string, RegisteredTool<unknown, unknown>>();

export function registerTool<TInput, TOutput>(tool: RegisteredTool<TInput, TOutput>): void {
  if (registry.has(tool.name)) {
    throw new Error(`Tool already registered: ${tool.name}`);
  }
  registry.set(tool.name, tool as RegisteredTool<unknown, unknown>);
}

export function getTool(name: string): RegisteredTool<unknown, unknown> | undefined {
  return registry.get(name);
}

export function listRegisteredTools(): RegisteredTool<unknown, unknown>[] {
  return [...registry.values()];
}

export function clearToolRegistryForTests(): void {
  registry.clear();
}
