"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import "./platform-admin-shell.css";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/agencies", label: "Agencies" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/packages", label: "Packages" },
] as const;

export function PlatformAdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="platform-admin-shell">
      <aside className="platform-admin-sidebar">
        <div className="platform-admin-brand">Shtëpit · Platform</div>
        <nav className="platform-admin-nav" aria-label="Admin">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-active={
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href)
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="platform-admin-muted mt-8 truncate" title={adminEmail}>
          {adminEmail}
        </p>
        <Link href="/" className="platform-admin-muted mt-3 inline-block text-sm underline">
          ← Marketplace
        </Link>
      </aside>
      <main className="platform-admin-main">{children}</main>
    </div>
  );
}