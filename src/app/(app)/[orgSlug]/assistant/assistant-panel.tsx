"use client";

import { useCallback, useState } from "react";

import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type EvidenceBlock = {
  kind: "confirmed" | "inferred" | "unknown";
  text: string;
};

type ToolTraceEntry = {
  name: string;
  ok: boolean;
  durationMs: number;
  errorCode?: string;
};

type TurnResponse =
  | {
      status: "success";
      summary: string;
      evidence: EvidenceBlock[];
      toolTrace: ToolTraceEntry[];
    }
  | {
      status: "error";
      code: string;
      message: string;
      toolTrace: ToolTraceEntry[];
      missing?: string[];
    };

type UiPhase = "idle" | "thinking" | "error" | "success";

const EVIDENCE_LABELS: Record<EvidenceBlock["kind"], string> = {
  confirmed: "Confirmed",
  inferred: "Inferred",
  unknown: "Unknown",
};

export function AssistantPanel({
  orgSlug,
  aiConfigured,
  canUseAi,
}: {
  orgSlug: string;
  aiConfigured: boolean;
  canUseAi: boolean;
}) {
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<UiPhase>("idle");
  const [response, setResponse] = useState<TurnResponse | null>(null);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  const submit = useCallback(async () => {
    if (!message.trim() || !canUseAi) return;

    setPhase("thinking");
    setResponse(null);
    setActiveTool(null);

    try {
      const res = await fetch(`/api/${orgSlug}/ai/turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim() }),
      });

      const data = (await res.json()) as TurnResponse;

      if (data.status === "success") {
        const lastTool = data.toolTrace[data.toolTrace.length - 1];
        if (lastTool) setActiveTool(lastTool.name);
        setResponse(data);
        setPhase("success");
      } else {
        setResponse(data);
        setPhase("error");
      }
    } catch {
      setResponse({
        status: "error",
        code: "internal",
        message: "Could not reach the assistant. Check your connection.",
        toolTrace: [],
      });
      setPhase("error");
    }
  }, [canUseAi, message, orgSlug]);

  if (!aiConfigured) {
    return (
      <Alert tone="info">
        AI assistant is not configured. Set{" "}
        <code className="font-mono text-[12px]">ANTHROPIC_API_KEY</code> in{" "}
        <code className="font-mono text-[12px]">.env.local</code> and restart the dev server.
      </Alert>
    );
  }

  if (!canUseAi) {
    return (
      <Alert tone="warning">
        Your role does not include the <code className="font-mono text-[12px]">ai:use</code>{" "}
        permission. Contact an organization admin if you need access.
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <Textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={4}
        placeholder='e.g. "Find properties for Maria Silva" or "Search clients named Ana"'
        disabled={phase === "thinking"}
        aria-label="Message for AI assistant"
      />

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="primary"
          size="sm"
          loading={phase === "thinking"}
          disabled={!message.trim()}
          onClick={() => void submit()}
        >
          Ask assistant
        </Button>
        {phase === "thinking" ? (
          <p className="text-[13px] text-muted-foreground">
            {activeTool ? `Running tool: ${activeTool}…` : "Thinking…"}
          </p>
        ) : null}
      </div>

      {phase === "error" && response?.status === "error" ? (
        <Alert tone="danger">
          {response.message}
          {response.code === "timeout" ? " The model took too long to respond." : null}
          {response.code === "rate_limited" ? " Please wait before trying again." : null}
        </Alert>
      ) : null}

      {phase === "success" && response?.status === "success" ? (
        <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <p className="text-[14px] font-medium text-foreground">{response.summary}</p>

          {response.toolTrace.length > 0 ? (
            <div className="text-[12px] text-muted-foreground">
              Tools:{" "}
              {response.toolTrace
                .map((t) => `${t.name}${t.ok ? " ✓" : " ✗"} (${t.durationMs}ms)`)
                .join(" · ")}
            </div>
          ) : null}

          <div className="space-y-3">
            {response.evidence.map((block, index) => (
              <div key={`${block.kind}-${index}`} className="space-y-1">
                <p
                  className={cn(
                    "text-[11px] font-semibold uppercase tracking-wide",
                    block.kind === "confirmed" && "text-success",
                    block.kind === "inferred" && "text-warning",
                    block.kind === "unknown" && "text-muted-foreground",
                  )}
                >
                  {EVIDENCE_LABELS[block.kind]}
                </p>
                <pre className="whitespace-pre-wrap rounded-md border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground">
                  {block.text}
                </pre>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
