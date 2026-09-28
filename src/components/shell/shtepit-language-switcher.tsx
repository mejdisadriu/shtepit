"use client";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { MARKETPLACE_LOCALES, type MarketplaceLocale } from "@/lib/i18n/marketplace-locale";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  /** Full word labels (agency app) vs SQ/EN chips (marketplace). */
  variant?: "compact" | "labeled";
};

export function ShtepitLanguageSwitcher({ className, variant = "labeled" }: Props) {
  const { locale, setLocale, t, app } = useAppLocale();

  const labels: Record<MarketplaceLocale, string> =
    variant === "labeled"
      ? { sq: app.settings.languageSq, en: app.settings.languageEn }
      : { sq: "SQ", en: "EN" };

  return (
    <div
      className={cn(
        "shtepit-lang-switch",
        variant === "labeled" && "shtepit-lang-switch--agency",
        className,
      )}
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
            {labels[code]}
          </button>
        );
      })}
    </div>
  );
}
