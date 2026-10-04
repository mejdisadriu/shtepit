"use client";

import { LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth/client";
import type { Role } from "@/lib/authz/roles";
import { formatAppMessage } from "@/lib/i18n/app-messages";
import { cn } from "@/lib/utils";
import type { ShellUser } from "./types";

export function UserMenu({
  user,
  role,
  orgSlug,
  variant = "default",
}: {
  user: ShellUser;
  role: Role;
  orgSlug: string;
  variant?: "default" | "agency";
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { app: t } = useAppLocale();
  const [signingOut, setSigningOut] = useState(false);

  const themes = [
    { value: "light" as const, label: t.shell.themeLight, icon: Sun },
    { value: "dark" as const, label: t.shell.themeDark, icon: Moon },
    { value: "system" as const, label: t.shell.themeSystem, icon: Monitor },
  ];

  async function signOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/sign-in");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          variant === "agency"
            ? "agency-profile-orb transition-transform hover:scale-[1.03] disabled:opacity-50"
            : "rounded-full transition-opacity hover:opacity-85 disabled:opacity-50",
        )}
        aria-label={t.shell.accountMenu}
        disabled={signingOut}
      >
        <Avatar
          name={user.name || user.email}
          src={user.image}
          className={cn(variant === "agency" && "agency-profile-avatar size-11 text-[13px]")}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2.5 py-2">
          <p className="truncate text-[13px] font-semibold text-foreground">
            {user.name || "Unnamed"}
          </p>
          <p className="truncate text-[12px] text-muted-foreground">{user.email}</p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {formatAppMessage(t.shell.roleInOrg, { role: t.roles[role] })}
          </p>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href={`/${orgSlug}/settings`}>
            <Settings aria-hidden strokeWidth={1.65} />
            {t.shell.orgSettings}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuLabel>{t.shell.appearance}</DropdownMenuLabel>
        {themes.map((option) => {
          const Icon = option.icon;
          return (
            <DropdownMenuItem
              key={option.value}
              onSelect={(event) => {
                event.preventDefault();
                setTheme(option.value);
              }}
            >
              <Icon aria-hidden strokeWidth={1.65} />
              {option.label}
              {theme === option.value ? (
                <span className="ml-auto text-[11px] font-semibold text-brand">
                  {t.shell.themeActive}
                </span>
              ) : null}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuItem destructive onSelect={() => void signOut()}>
          <LogOut aria-hidden strokeWidth={1.65} />
          {signingOut ? t.shell.signingOut : t.shell.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
