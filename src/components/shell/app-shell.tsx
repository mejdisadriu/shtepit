"use client";

import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { CommandPalette } from "@/components/command/command-palette";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/misc";
import { NotificationCenter } from "./notification-center";
import { OrgSwitcher } from "./org-switcher";
import { SidebarNav } from "./sidebar";
import type { ShellContext } from "./types";
import { UserMenu } from "./user-menu";

export function AppShell({
  context,
  children,
}: {
  context: ShellContext;
  children: ReactNode;
}) {
  const { user, organization, organizations, role, initialUnreadCount } = context;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Every control inside the drawer closes it explicitly, so it never lingers
  // over the page the user just asked for.
  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-14 items-center gap-2 border-b border-border px-3">
          <OrgSwitcher organization={organization} organizations={organizations} />
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav orgSlug={organization.slug} role={role} />
        </div>
        <div className="border-t border-border px-4 py-3">
          <p className="text-[10px] tracking-[0.1em] text-muted-foreground/70 uppercase">
            NEXA · Foundation
          </p>
        </div>
      </aside>

      {/* Mobile navigation drawer */}
      <Dialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DialogContent
          showClose={false}
          aria-describedby={undefined}
          className="top-0 left-0 h-dvh max-w-72 translate-x-0 translate-y-0 rounded-none rounded-r-[var(--radius-xl)] p-0"
        >
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <div className="flex h-14 items-center gap-2 border-b border-border px-3">
            <OrgSwitcher
              organization={organization}
              organizations={organizations}
              onNavigate={closeMobileNav}
            />
            <button
              type="button"
              onClick={closeMobileNav}
              className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-muted-foreground hover:bg-muted"
              aria-label="Close navigation"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="h-[calc(100dvh-3.5rem)] overflow-y-auto">
            <SidebarNav orgSlug={organization.slug} role={role} onNavigate={closeMobileNav} />
          </div>
        </DialogContent>
      </Dialog>

      {/* Top bar */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-4" />
          </button>

          <Link
            href={`/${organization.slug}`}
            className="text-[13px] font-bold tracking-[0.14em] text-brand lg:hidden"
          >
            NEXA
          </Link>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="ml-auto flex h-9 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-[13px] text-muted-foreground shadow-subtle transition-colors hover:border-border-strong hover:text-foreground lg:ml-0 lg:w-80"
          >
            <Search className="size-4 shrink-0" aria-hidden />
            <span className="hidden lg:inline">Search or jump to…</span>
            <span className="ml-auto hidden items-center gap-1 lg:flex">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <NotificationCenter orgSlug={organization.slug} initialUnreadCount={initialUnreadCount} />
            <UserMenu user={user} role={role} orgSlug={organization.slug} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        orgSlug={organization.slug}
      />
    </div>
  );
}
