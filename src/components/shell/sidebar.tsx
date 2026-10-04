"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { NAV_GROUPS, activeItemKey, hrefFor, isNavItemVisible } from "@/lib/config/navigation";
import type { Role } from "@/lib/authz/roles";
import { cn } from "@/lib/utils";

type SidebarNavProps = {
  orgSlug: string;
  role: Role;
  onNavigate?: () => void;
};

export function SidebarNav({ orgSlug, role, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const active = activeItemKey(orgSlug, pathname);
  const { app: t } = useAppLocale();

  return (
    <nav className="agency-sidebar-nav px-0.5" aria-label="Main">
      {NAV_GROUPS.map((group) => (
        <div key={group.key} className={cn("agency-nav-group", `agency-nav-group--${group.key}`)}>
          <p className="agency-nav-group-label">
            {t.nav.groups[group.key] ?? group.label}
          </p>

          <ul className="agency-sidebar-nav__list">
            {group.items.map((item) => {
              if (!isNavItemVisible(item, role)) return null;
              const href = hrefFor(orgSlug, item);
              const isActive = active === item.key;
              const Icon = item.icon;

              // Planned modules are shown, never linked. A disabled row is
              // honest; a link to an empty page is not.
              if (!href) {
                return (
                  <li key={item.key}>
                    <span
                      className="agency-glass-btn agency-glass-btn--disabled"
                      title={`${t.nav.items[item.key] ?? item.label} — ${t.nav.notAvailableYet}`}
                    >
                      <Icon className="size-[18px] shrink-0 opacity-80" strokeWidth={1.65} aria-hidden />
                      <span className="truncate">{t.nav.items[item.key] ?? item.label}</span>
                      <span className="ml-auto text-[10px] font-medium tracking-wide opacity-70">
                        {t.nav.soon}
                      </span>
                    </span>
                  </li>
                );
              }

              return (
                <li key={item.key}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    className={cn("agency-glass-btn", isActive && "is-active")}
                  >
                    <Icon className="size-[18px] shrink-0 opacity-90" strokeWidth={1.65} aria-hidden />
                    <span className="truncate">{t.nav.items[item.key] ?? item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
