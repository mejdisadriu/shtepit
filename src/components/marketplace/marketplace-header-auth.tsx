"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, LogOut } from "lucide-react";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { authClient } from "@/lib/auth/client";
import type { MarketplaceSessionContext } from "@/lib/marketplace/marketplace-session-context";
import { cn } from "@/lib/utils";

export function MarketplaceHeaderAuth({
  session,
}: {
  session: MarketplaceSessionContext | null;
}) {
  const { t } = useMarketplaceLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (!session) {
    return (
      <Link href="/sign-in" className="shtepit-header-signin inline-flex shrink-0">
        {t.header.signIn}
      </Link>
    );
  }

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div ref={rootRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="shtepit-header-signin inline-flex max-w-[10rem] items-center gap-1 truncate"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="truncate">{session.user.name}</span>
        <ChevronDown className={cn("size-3.5 shrink-0 transition", open && "rotate-180")} />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+6px)] z-50 min-w-[11rem] rounded-[var(--radius-lg)] border border-border bg-surface py-1 shadow-lg"
        >
          {session.showAccount ? (
            <>
              <Link
                role="menuitem"
                href={session.accountHref}
                className="block px-3 py-2 text-[13px] font-medium hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                {t.header.myDashboard}
              </Link>
              <Link
                role="menuitem"
                href="/account/properties"
                className="block px-3 py-2 text-[13px] font-medium hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                {t.header.myListings}
              </Link>
            </>
          ) : null}
          {session.showAgency && session.agencyHref ? (
            <Link
              role="menuitem"
              href={session.agencyHref}
              className="block px-3 py-2 text-[13px] font-medium hover:bg-muted"
              onClick={() => setOpen(false)}
            >
              {t.header.agencyWorkspace}
            </Link>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => void signOut()}
          >
            <LogOut className="size-3.5" aria-hidden />
            {t.header.signOut}
          </button>
        </div>
      ) : null}
    </div>
  );
}
