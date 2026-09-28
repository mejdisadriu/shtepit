"use client";

import Link from "next/link";

import { useSession } from "@/lib/auth/client";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";

export function MarketplaceHeaderAuth() {
  const { t } = useMarketplaceLocale();
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <span className="shtepit-header-signin inline-flex shrink-0 opacity-60" aria-hidden>
        …
      </span>
    );
  }

  if (!session?.user) {
    return (
      <Link href="/sign-in" className="shtepit-header-signin inline-flex shrink-0">
        {t.header.signIn}
      </Link>
    );
  }

  const label = session.user.name?.trim() || session.user.email;

  return (
    <Link href="/agency" className="shtepit-header-signin inline-flex max-w-[9rem] shrink-0 truncate">
      {label}
    </Link>
  );
}
