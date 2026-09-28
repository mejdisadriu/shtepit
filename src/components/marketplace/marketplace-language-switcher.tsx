"use client";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { MARKETPLACE_LOCALES, type MarketplaceLocale } from "@/lib/i18n/marketplace-locale";
import { cn } from "@/lib/utils";

const LABELS: Record<MarketplaceLocale, string> = {
  sq: "SQ",
  en: "EN",
};

export function MarketplaceLanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useMarketplaceLocale();

  return (
    <div
      className={cn("shtepit-lang-switch", className)}
      role="group"
      aria-label={t.lang.switcherAria}
    >
      {MARKETPLACE_LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            className={cn("shtepit-lang-switch__btn", active && "is-active")}
            aria-pressed={active}
            aria-label={code === "sq" ? t.lang.sq : t.lang.en}
            onClick={() => setLocale(code)}
          >
            {LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
