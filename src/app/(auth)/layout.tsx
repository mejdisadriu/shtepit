import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,28rem)]">
      {/* Quiet brand panel. No stock imagery, no gradients — the product's
          calm comes from restraint, and this is the first thing people see. */}
      <aside className="relative hidden flex-col justify-between border-r border-border bg-surface p-12 lg:flex">
        <Link
          href="/"
          className="text-[11px] font-bold tracking-[0.22em] text-brand"
        >
          Shtëpit Business
        </Link>

        <div className="max-w-md">
          <h2 className="text-[28px] leading-[1.25] font-semibold tracking-[-0.02em] text-foreground">
            The operating system for a modern agency.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Clients, properties, and conversations in one place — with the
            repetitive work handled for you.
          </p>
        </div>

        <p className="text-[11px] tracking-[0.08em] text-muted-foreground/70 uppercase">
          Business release
        </p>
      </aside>

      <main className="flex flex-col justify-center px-6 py-14 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <Link
            href="/"
            className="mb-10 inline-block text-[11px] font-bold tracking-[0.22em] text-brand lg:hidden"
          >
            Shtëpit Business
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
