"use client";

import Link from "next/link";
import { Bell, Building2, Sparkles } from "lucide-react";

import { openMarketplaceSaveSearch } from "@/components/marketplace/open-save-search";

const ACTIONS: {
  key: string;
  icon: typeof Bell;
  title: string;
  body: string;
  href?: string;
  onClick?: () => void;
}[] = [
  {
    key: "alerts",
    icon: Bell,
    title: "Save a search",
    body: "Get notified when something matches.",
    onClick: openMarketplaceSaveSearch,
  },
  {
    key: "list",
    icon: Building2,
    title: "List your property",
    body: "Reach people actively looking.",
    href: "/organizations/new",
  },
  {
    key: "match",
    icon: Sparkles,
    title: "Find my match",
    body: "Tell us what you're looking for.",
    onClick: openMarketplaceSaveSearch,
  },
];

export function MarketplaceBrowseQuickActions() {
  return (
    <div className="shtepit-quick-rail" aria-label="Quick actions">
      {ACTIONS.map((action) => {
        const Icon = action.icon;
        const inner = (
          <>
            <span className="shtepit-quick-rail__icon">
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <span className="shtepit-quick-rail__copy">
              <span className="shtepit-quick-rail__title">{action.title}</span>
              <span className="shtepit-quick-rail__body">{action.body}</span>
            </span>
          </>
        );
        if (action.href) {
          return (
            <Link key={action.key} href={action.href} className="shtepit-quick-rail__item">
              {inner}
            </Link>
          );
        }
        return (
          <button
            key={action.key}
            type="button"
            className="shtepit-quick-rail__item"
            onClick={action.onClick}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
