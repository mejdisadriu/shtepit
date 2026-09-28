import "server-only";

type UsageEvent = {
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  source: "interpreter" | "deterministic";
};

const globalMetrics = globalThis as unknown as {
  nexaAiSearchMetrics?: {
    requests: number;
    inputTokens: number;
    outputTokens: number;
    deterministicSkips: number;
    errors: number;
    lastEvents: UsageEvent[];
  };
};

function metrics() {
  globalMetrics.nexaAiSearchMetrics ??= {
    requests: 0,
    inputTokens: 0,
    outputTokens: 0,
    deterministicSkips: 0,
    errors: 0,
    lastEvents: [],
  };
  return globalMetrics.nexaAiSearchMetrics;
}

export function recordAiSearchUsage(event: UsageEvent): void {
  const m = metrics();
  m.requests += 1;
  m.inputTokens += event.inputTokens;
  m.outputTokens += event.outputTokens;
  m.lastEvents.unshift(event);
  m.lastEvents = m.lastEvents.slice(0, 50);
}

export function recordDeterministicSkip(): void {
  metrics().deterministicSkips += 1;
}

export function recordAiSearchError(): void {
  metrics().errors += 1;
}

export function getAiSearchMetricsSnapshot() {
  const m = metrics();
  return {
    requests: m.requests,
    inputTokens: m.inputTokens,
    outputTokens: m.outputTokens,
    deterministicSkips: m.deterministicSkips,
    errors: m.errors,
  };
}

export function resetAiSearchMetricsForTests(): void {
  delete globalMetrics.nexaAiSearchMetrics;
}
