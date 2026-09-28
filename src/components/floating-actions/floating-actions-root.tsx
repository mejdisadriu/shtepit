"use client";

import { FloatingActionsProvider } from "@/components/floating-actions/floating-actions-context";
import { FloatingActions } from "@/components/floating-actions/floating-actions";

export function FloatingActionsRoot({ aiConfigured }: { aiConfigured: boolean }) {
  return (
    <FloatingActionsProvider aiConfigured={aiConfigured}>
      <FloatingActions />
    </FloatingActionsProvider>
  );
}
