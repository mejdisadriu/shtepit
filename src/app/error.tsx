"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Replace with the error reporting service once one is configured.
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-bold tracking-[0.2em] text-brand">Shtëpit</p>
      <h1 className="mt-3 text-xl font-semibold tracking-[-0.015em]">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The page could not be rendered. The error has been logged on the server.
      </p>

      {error.digest ? (
        <p className="mt-4 font-mono text-[12px] text-muted-foreground">
          Reference: {error.digest}
        </p>
      ) : null}

      <div className="mt-8">
        <Button onClick={reset} variant="secondary">
          <RotateCcw aria-hidden />
          Try again
        </Button>
      </div>
    </main>
  );
}
