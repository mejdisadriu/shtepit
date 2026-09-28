/** Shared Albanian / English locale for Shtëpit (marketplace + agency app). */

export const SHTEPIT_LOCALES = ["sq", "en"] as const;
export type ShtepitLocale = (typeof SHTEPIT_LOCALES)[number];

export const SHTEPIT_LOCALE_COOKIE = "shtepit-locale";
export const SHTEPIT_LOCALE_STORAGE_KEY = "shtepit-locale";

/** @deprecated Use SHTEPIT_LOCALE_STORAGE_KEY — read for migration only */
export const LEGACY_MARKETPLACE_LOCALE_STORAGE_KEY = "nexa-marketplace-locale";
export const LEGACY_MARKETPLACE_LOCALE_COOKIE = "nexa-marketplace-locale";

export const DEFAULT_SHTEPIT_LOCALE: ShtepitLocale = "sq";

export function isShtepitLocale(value: string | null | undefined): value is ShtepitLocale {
  return value === "sq" || value === "en";
}

export function normalizeShtepitLocale(value: string | null | undefined): ShtepitLocale {
  return isShtepitLocale(value) ? value : DEFAULT_SHTEPIT_LOCALE;
}
