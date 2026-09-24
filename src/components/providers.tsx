"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="nexa-theme"
      disableTransitionOnChange
    >
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast:
              "!rounded-[var(--radius-lg)] !border !border-border !bg-surface !text-foreground !shadow-overlay",
            description: "!text-muted-foreground",
          },
        }}
      />
    </ThemeProvider>
  );
}
