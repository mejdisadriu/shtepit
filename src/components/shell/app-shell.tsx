"use client";

import { useState, type ReactNode } from "react";

import { AgencyThemeToggle } from "@/components/shell/agency-theme-toggle";
import { AgencyTopbarAskAi } from "@/components/shell/agency-topbar-ask-ai";
import { AgencyTopbarWordmark } from "@/components/shell/agency-topbar-wordmark";
import { ShtepitLanguageSwitcher } from "@/components/shell/shtepit-language-switcher";
import { CommandPalette } from "@/components/command/command-palette";
import "./agency-shell.css";
import "./glass-inner-ui.css";
import { NotificationCenter } from "./notification-center";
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
  const { user, organization, role, initialUnreadCount } = context;
  const [commandOpen, setCommandOpen] = useState(false);

  return (
    <div className="agency-shell flex min-h-dvh">
      <aside className="agency-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col px-3 py-4 lg:flex">
        <SidebarNav orgSlug={organization.slug} role={role} />
      </aside>

      <div className="agency-main lg:pl-[var(--agency-sidebar-w)]">
        <header className="agency-topbar agency-topbar--accent">
          <div className="agency-topbar-start">
            <AgencyTopbarWordmark />
          </div>

          <div className="agency-topbar-center">
            <AgencyTopbarAskAi orgSlug={organization.slug} />
          </div>

          <div className="agency-topbar-end">
            <div className="hidden sm:flex">
              <ShtepitLanguageSwitcher variant="labeled" />
            </div>
            <div className="sm:hidden">
              <ShtepitLanguageSwitcher variant="compact" />
            </div>
            <AgencyThemeToggle />
            <NotificationCenter
              orgSlug={organization.slug}
              initialUnreadCount={initialUnreadCount}
              triggerClassName="agency-topbar-notify"
            />
            <UserMenu user={user} role={role} orgSlug={organization.slug} variant="agency" />
          </div>
        </header>

        <main className="agency-content">
          <div data-agency-ui className="agency-inner-root">
            {children}
          </div>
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
