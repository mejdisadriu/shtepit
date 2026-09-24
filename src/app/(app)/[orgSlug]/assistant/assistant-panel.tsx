"use client";

import { useCallback, useState } from "react";

import { AssistantUiBlocks } from "@/components/ai/assistant-blocks";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { AgentTurnResult } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

type EvidenceBlock = {
  kind: "confirmed" | "inferred" | "unknown";
  text: string;
};

type TurnSuccess = Extract<AgentTurnResult, { status: "success" }>;

type UiPhase = "idle" | "thinking" | "streaming" | "error" | "success";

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
  const [response, setResponse] = useState<TurnSuccess | null>(null);
  const [streamedSummary, setStreamedSummary] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmPending, setConfirmPending] = useState<string | null>(null);

  const parseSse = useCallback(async (res: Response): Promise<AgentTurnResult | null> => {
    const reader = res.body?.getReader();
    if (!reader) return null;
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: AgentTurnResult | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith("data: ")) continue;
        const event = JSON.parse(line.slice(6)) as {
          type: string;
          delta?: string;
          result?: AgentTurnResult;
        };
        if (event.type === "text_delta" && event.delta) {
          setStreamedSummary((prev) => prev + event.delta);
        }
        if (event.type === "result" && event.result) {
          finalResult = event.result;
        }
      }
    }
    return finalResult;
  }, []);

  const submit = useCallback(async () => {
    if (!message.trim() || !canUseAi) return;

    setPhase(aiConfigured ? "streaming" : "thinking");
    setResponse(null);
    setStreamedSummary("");
    setErrorMessage(null);

    try {
      if (aiConfigured) {
        const streamRes = await fetch(`/api/${orgSlug}/ai/turn/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: message.trim() }),
        });

        if (streamRes.ok && streamRes.headers.get("content-type")?.includes("text/event-stream")) {
          const result = await parseSse(streamRes);
          if (result?.status === "success") {
            setResponse(result);
            setPhase("success");
            return;
          }
          if (result?.status === "error") {
            setErrorMessage(result.message);
            setPhase("error");
            return;
          }
        }
      }

      setPhase("thinking");
      const res = await fetch(`/api/${orgSlug}/ai/turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim() }),
      });
      const data = (await res.json()) as AgentTurnResult;
      if (data.status === "success") {
        setResponse(data);
        setStreamedSummary(data.summary);
        setPhase("success");
      } else {
        setErrorMessage(data.message);
        setPhase("error");
      }
    } catch {
      setErrorMessage("Could not reach the assistant.");
      setPhase("error");
    }
  }, [aiConfigured, canUseAi, message, orgSlug, parseSse]);

  const handleConfirm = useCallback(
    async (actionId: string) => {
      setConfirmPending(actionId);
      try {
        const res = await fetch(`/api/${orgSlug}/ai/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionId, decision: "approve" }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMessage(data.message ?? "Confirmation failed.");
          setPhase("error");
          return;
        }
        setResponse((prev) =>
          prev
            ? {
                ...prev,
                summary: `${prev.summary}\n\nConfirmed: ${data.message ?? "Action completed."}`,
                ui: {
                  blocks: prev.ui.blocks.filter(
                    (b) => b.type !== "confirmation" || b.actionId !== actionId,
                  ),
                },
              }
            : prev,
        );
      } finally {
        setConfirmPending(null);
      }
    },
    [orgSlug],
  );

  const handleReject = useCallback(
    async (actionId: string) => {
      await fetch(`/api/${orgSlug}/ai/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionId, decision: "reject" }),
      });
      setResponse((prev) =>
        prev
          ? {
              ...prev,
              ui: {
                blocks: prev.ui.blocks.filter(
                  (b) => b.type !== "confirmation" || b.actionId !== actionId,
                ),
              },
            }
          : prev,
      );
    },
    [orgSlug],
  );

  if (!aiConfigured) {
    return (
      <Alert tone="info">
        AI assistant is not configured. Set{" "}
        <code className="font-mono text-[12px]">ANTHROPIC_API_KEY</code> in{" "}
        <code className="font-mono text-[12px]">.env.local</code>.
      </Alert>
    );
  }

  if (!canUseAi) {
    return (
      <Alert tone="warning">
        Your role does not include the <code className="font-mono text-[12px]">ai:use</code> permission.
      </Alert>
    );
  }

  const displaySummary = streamedSummary || response?.summary || "";

  return (
    <div className="space-y-4">
      <Textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={4}
        placeholder='e.g. "Show matches for client Maria and explain the top listing"'
        disabled={phase === "thinking" || phase === "streaming"}
      />

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="primary"
          size="sm"
          loading={phase === "thinking" || phase === "streaming"}
          disabled={!message.trim()}
          onClick={() => void submit()}
        >
          Ask assistant
        </Button>
        {phase === "streaming" ? (
          <p className="text-[13px] text-muted-foreground">Streaming response…</p>
        ) : null}
      </div>

      {phase === "error" && errorMessage ? (
        <Alert tone="danger">{errorMessage}</Alert>
      ) : null}

      {response && phase === "success" ? (
        <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <p className="text-[14px] font-medium text-foreground">{displaySummary}</p>

          {response.ui.blocks.length > 0 ? (
            <AssistantUiBlocks
              ui={response.ui}
              onConfirm={(id) => void handleConfirm(id)}
              onReject={(id) => void handleReject(id)}
              confirmPending={confirmPending}
            />
          ) : null}

          {response.toolTrace.length > 0 ? (
            <div className="text-[12px] text-muted-foreground">
              Tools:{" "}
              {response.toolTrace
                .map((t) => `${t.name}${t.ok ? " ✓" : " ✗"}`)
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
                <pre className="whitespace-pre-wrap rounded-md border border-border bg-background p-3 font-mono text-[11px]">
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
