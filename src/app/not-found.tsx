import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-bold tracking-[0.2em] text-brand">Shtëpit</p>
      <h1 className="mt-3 text-xl font-semibold tracking-[-0.015em]">Not found</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        This page does not exist, or you do not have access to it.
      </p>
      <div className="mt-8">
        <Button asChild variant="secondary">
          <Link href="/">Back to your workspace</Link>
        </Button>
      </div>
    </main>
  );
}
