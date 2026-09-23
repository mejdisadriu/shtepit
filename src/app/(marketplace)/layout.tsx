import Link from "next/link";
import type { ReactNode } from "react";

export default function MarketplaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/marketplace" className="text-[13px] font-bold tracking-[0.14em] text-brand">
            NEXA Marketplace
          </Link>
          <Link
            href="/sign-in"
            className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Agency sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
