"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type FloatingActionsContextValue = {
  aiConfigured: boolean;
  aiOpen: boolean;
  openAiFinder: () => void;
  closeAiFinder: () => void;
  setAiOpen: (open: boolean) => void;
};

const FloatingActionsContext = createContext<FloatingActionsContextValue | null>(null);

export function FloatingActionsProvider({
  aiConfigured,
  children,
}: {
  aiConfigured: boolean;
  children: ReactNode;
}) {
  const [aiOpen, setAiOpen] = useState(false);

  const openAiFinder = useCallback(() => setAiOpen(true), []);
  const closeAiFinder = useCallback(() => setAiOpen(false), []);

  const value = useMemo(
    () => ({
      aiConfigured,
      aiOpen,
      openAiFinder,
      closeAiFinder,
      setAiOpen,
    }),
    [aiConfigured, aiOpen, openAiFinder, closeAiFinder],
  );

  return (
    <FloatingActionsContext.Provider value={value}>{children}</FloatingActionsContext.Provider>
  );
}

export function useFloatingActions(): FloatingActionsContextValue {
  const ctx = useContext(FloatingActionsContext);
  if (!ctx) {
    throw new Error("useFloatingActions must be used within FloatingActionsProvider");
  }
  return ctx;
}

export function useFloatingActionsOptional(): FloatingActionsContextValue | null {
  return useContext(FloatingActionsContext);
}
