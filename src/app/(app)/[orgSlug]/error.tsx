"use client";

import { RotateCcw, ShieldAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function OrganizationError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldAlert className="size-4 text-danger" aria-hidden />
          <CardTitle>This page could not be loaded</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Either something failed on the server, or your role does not permit
          this action. The details have been logged.
        </p>

        {error.digest ? (
          <p className="font-mono text-[12px] text-muted-foreground">
            Reference: {error.digest}
          </p>
        ) : null}

        <Button variant="secondary" onClick={reset}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
