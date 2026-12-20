"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  LayoutGrid,
  MessageCircle,
  Bell,
  Settings,
  Plus,
  LogOut,
  Store,
} from "lucide-react";
import type { ReactNode } from "react";

import { ShtepitHeroLogo } from "@/components/marketplace/shtepit-hero-logo";
import {
  MarketplaceLocaleProvider,
  useMarketplaceLocale,
} from "@/components/marketplace/marketplace-locale-provider";
import {
  MarketplaceThemeProvider,
  useMarketplaceTheme,
} from "@/components/marketplace/marketplace-theme-provider";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

import "@/app/(marketplace)/marketplace-theme.css";
import "@/app/(marketplace)/shtepit-home.css";
import "@/components/account/account-shell.css";
import "@/components/shell/glass-inner-ui.css";

const NAV = [
  { href: "/account", labelKey: "overview" as const, exact: true, icon: Home },
  { href: "/account/properties", labelKey: "properties" as const, icon: LayoutGrid },
  { href: "/account/inquiries", labelKey: "inquiries" as const, icon: MessageCircle },
  { href: "/account/saved-searches", labelKey: "savedSearches" as const, icon: Bell },
  { href: "/account/settings", labelKey: "settings" as const, icon: Settings },
] as const;

function ShellBody({
  children,
  emailVerified,
}: {
  children: ReactNode;
  emailVerified: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useMarketplaceLocale();
  const { isDark } = useMarketplaceTheme();

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  function isActive(item: (typeof NAV)[number]) {
    return "exact" in item && item.exact ? pathname === item.href : pathname.startsWith(item.href);
  }

  return (
    <div className="private-account-shell flex min-h-dvh">
      <aside className="private-account-sidebar hidden shrink-0 flex-col px-3 py-5 md:flex">
        <div className="private-account-brand mb-5 px-1">
          <ShtepitHeroLogo
            asLink
            className="private-account-hero-logo"
            surface={isDark ? "dark" : "light"}
          />
          <p className="private-account-brand__subtitle">Paneli i shitësit privat</p>
          <div className="private-account-theme-row">
            <MarketplaceThemeToggle />
          </div>
        </div>

        <nav className="flex flex-col gap-2" aria-label="Account">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("private-account-glass-btn", active && "is-active")}
              >
                <Icon className="size-[18px] shrink-0 opacity-90" aria-hidden />
                {t.account[item.labelKey]}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-2 pt-6">
          <Link href="/account/properties/new" className="private-account-glass-btn private-account-glass-btn--accent">
            <Plus className="size-[18px]" aria-hidden />
            {t.account.addProperty}
          </Link>
          <Link href="/" className="private-account-glass-btn">
            <Store className="size-[18px]" aria-hidden />
            {t.account.browse}
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="private-account-glass-btn w-full text-left"
          >
            <LogOut className="size-[18px]" aria-hidden />
            {t.account.signOut}
          </button>
        </div>
      </aside>

      <div className="private-account-main flex min-h-dvh flex-col pb-[5rem] md:pb-0">
        <div className="private-account-theme-row md:hidden pt-3">
          <MarketplaceThemeToggle />
        </div>
        {!emailVerified ? (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-[13px] text-amber-950 dark:text-amber-100">
            Konfirmo email-in për të mbajtur listimet e lidhura.{" "}
            <Link href="/verify-email" className="font-semibold underline">
              Dërgo përsëri
            </Link>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div data-account-ui className="account-inner-root">
            {children}
          </div>
        </main>
      </div>

      <nav className="private-account-mobile-nav md:hidden" aria-label="Account mobile">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn("private-account-mobile-glass-btn", active && "is-active")}
            >
              <Icon className="size-5" aria-hidden />
              <span>{t.account[item.labelKey]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function ConsumerAccountShell({
  children,
  emailVerified,
}: {
  children: ReactNode;
  emailVerified: boolean;
}) {
  return (
    <MarketplaceThemeProvider>
      <MarketplaceLocaleProvider>
        <ShellBody emailVerified={emailVerified}>{children}</ShellBody>
      </MarketplaceLocaleProvider>
    </MarketplaceThemeProvider>
  );
}
