"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

  return (
    <nav className="flex flex-col gap-6 px-3 py-4" aria-label="Main">
      {NAV_GROUPS.map((group) => (
        <div key={group.key}>
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.1em] text-muted-foreground/80 uppercase">
            {group.label}
          </p>

          <ul className="space-y-0.5">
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
                      className="flex cursor-default items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-[7px] text-[13px] text-muted-foreground/55"
                      title={`${item.description} — not available yet`}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span className="truncate">{item.label}</span>
                      <span className="ml-auto text-[10px] font-medium tracking-wide text-muted-foreground/50">
                        Soon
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
                    className={cn(
                      "flex items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-[7px] text-[13px] transition-colors",
                      isActive
                        ? "bg-brand-subtle font-medium text-brand"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="truncate">{item.label}</span>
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
