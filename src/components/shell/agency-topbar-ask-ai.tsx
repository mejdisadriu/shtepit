"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";

export function AgencyTopbarAskAi({ orgSlug }: { orgSlug: string }) {
  const { app: t } = useAppLocale();

  return (
    <Link href={`/${orgSlug}/assistant`} className="agency-topbar-ask-ai">
      <span className="agency-topbar-ask-ai__icon-ring" aria-hidden>
        <span className="agency-topbar-ask-ai__icon">
          <Sparkles className="size-[18px]" />
        </span>
      </span>
      <span className="agency-topbar-ask-ai__copy min-w-0">
        <span className="agency-topbar-ask-ai__label">{t.shell.askAiLabel}</span>
        <span className="agency-topbar-ask-ai__hint truncate">{t.shell.askAiPlaceholder}</span>
      </span>
    </Link>
  );
}
