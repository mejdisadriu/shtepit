/**
 * Application navigation.
 *
 * The full product shape is declared here from the start, but every item
 * carries a status. Only `available` items are links; `planned` items render
 * as visibly inert, labelled rows.
 *
 * This is deliberate. Hiding unbuilt modules would make the product look
 * smaller than it is; linking them to empty pages would make it look more
 * finished than it is. Neither is honest. See docs/adr/0005.
 *
 * Client-safe: no environment access, no secrets.
 */
import {
  BarChart3,
  Bell,
  Brain,
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  Gauge,
  Globe,
  Handshake,
  type LucideIcon,
  MessagesSquare,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Users,
  Workflow,
} from "lucide-react";

import { can } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";

export type NavStatus = "available" | "planned";

export type NavItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  status: NavStatus;
  /** Path relative to the organization root, e.g. "settings/members". */
  path?: string;
  /** Shown in the command palette and as a tooltip. */
  description: string;
  /** When set, the item is shown only if the viewer's role has the matching permission. */
  audience?: "performance_own" | "performance_team" | "market_intelligence";
};

export type NavGroup = {
  key: string;
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    key: "workspace",
    label: "Workspace",
    items: [
      {
        key: "overview",
        label: "Overview",
        icon: Gauge,
        status: "available",
        path: "",
        description: "Your organization at a glance",
      },
      {
        key: "command",
        label: "AI command center",
        icon: Sparkles,
        status: "available",
        path: "assistant",
        description: "Ask for work to be done across the whole workspace",
      },
    ],
  },
  {
    key: "pipeline",
    label: "Pipeline",
    items: [
      {
        key: "leads",
        label: "Leads",
        icon: Target,
        status: "available",
        path: "leads",
        description: "Inbound enquiries and their qualification",
      },
      {
        key: "clients",
        label: "Clients",
        icon: UserRound,
        status: "available",
        path: "clients",
        description: "Buyers, sellers, landlords, and tenants",
      },
      {
        key: "properties",
        label: "Properties",
        icon: Building2,
        status: "available",
        path: "properties",
        description: "Listings and their full history",
      },
      {
        key: "matching",
        label: "Matching",
        icon: Handshake,
        status: "available",
        path: "matching",
        description: "Pair clients with the properties that fit them",
      },
      {
        key: "deals",
        label: "Deals",
        icon: Receipt,
        status: "available",
        path: "deals",
        description: "Offers and transactions through to completion",
      },
    ],
  },
  {
    key: "engagement",
    label: "Engagement",
    items: [
      {
        key: "conversations",
        label: "Conversations",
        icon: MessagesSquare,
        status: "available",
        path: "conversations",
        description: "Every message with a client, in one thread",
      },
      {
        key: "calendar",
        label: "Calendar & viewings",
        icon: CalendarDays,
        status: "available",
        path: "calendar",
        description: "Appointments, viewings, and follow-ups",
      },
      {
        key: "automations",
        label: "Automations",
        icon: Workflow,
        status: "planned",
        description: "Rules that do the repetitive work for you",
      },
    ],
  },
  {
    key: "intelligence",
    label: "Intelligence",
    items: [
      {
        key: "market",
        label: "Market intelligence",
        icon: TrendingUp,
        status: "available",
        path: "market-intelligence",
        description: "Pricing and demand signals for your area",
        audience: "market_intelligence",
      },
      {
        key: "my-performance",
        label: "My performance",
        icon: BarChart3,
        status: "available",
        path: "performance",
        description: "Your listings, clients, and closed deals",
        audience: "performance_own",
      },
      {
        key: "team-performance",
        label: "Team performance",
        icon: BarChart3,
        status: "available",
        path: "performance/team",
        description: "Compare agents side by side",
        audience: "performance_team",
      },
      {
        key: "analytics",
        label: "Analytics",
        icon: BarChart3,
        status: "planned",
        description: "How the agency and each agent are performing",
      },
      {
        key: "memory",
        label: "AI memory",
        icon: Brain,
        status: "planned",
        description: "What the assistant has learned about your business",
      },
    ],
  },
  {
    key: "presence",
    label: "Presence",
    items: [
      {
        key: "documents",
        label: "Documents",
        icon: FileText,
        status: "available",
        path: "documents",
        description: "Contracts, brochures, and signed paperwork",
      },
      {
        key: "websites",
        label: "Agency website",
        icon: Globe,
        status: "planned",
        description: "Your public site and its AI assistant",
      },
    ],
  },
  {
    key: "organization",
    label: "Organization",
    items: [
      {
        key: "members",
        label: "Members",
        icon: Users,
        status: "available",
        path: "settings/members",
        description: "People in this organization and what they may do",
      },
      {
        key: "marketplace-settings",
        label: "Marketplace",
        icon: Globe,
        status: "available",
        path: "settings/marketplace",
        description: "Public storefront opt-in and buyer contact details",
      },
      {
        key: "audit",
        label: "Audit log",
        icon: ScrollText,
        status: "available",
        path: "settings/audit",
        description: "A record of who changed what",
      },
      {
        key: "settings",
        label: "Settings",
        icon: Settings,
        status: "available",
        path: "settings",
        description: "Organization name, address, and configuration",
      },
      {
        key: "notifications",
        label: "Notifications",
        icon: Bell,
        status: "available",
        path: "settings/notifications",
        description: "WhatsApp alerts and personal notification preferences",
      },
      {
        key: "billing",
        label: "Billing",
        icon: CreditCard,
        status: "planned",
        description: "Subscription, invoices, and payment method",
      },
      {
        key: "integrations",
        label: "Integrations",
        icon: Plug,
        status: "planned",
        description: "Portals, calendars, and other connected systems",
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function hrefFor(orgSlug: string, item: NavItem): string | null {
  if (item.status !== "available" || item.path === undefined) return null;
  return item.path ? `/${orgSlug}/${item.path}` : `/${orgSlug}`;
}

export function isNavItemVisible(item: NavItem, role: Role): boolean {
  if (item.audience === "performance_own") return can(role, "performance:read_own");
  if (item.audience === "performance_team") return can(role, "performance:read_team");
  if (item.audience === "market_intelligence") return can(role, "market_intelligence:read");
  return true;
}

/** Longest-prefix match, so /settings/members does not also light up /settings. */
export function activeItemKey(orgSlug: string, pathname: string): string | null {
  let best: { key: string; length: number } | null = null;

  for (const item of ALL_NAV_ITEMS) {
    const href = hrefFor(orgSlug, item);
    if (!href) continue;
    const matches = pathname === href || pathname.startsWith(`${href}/`);
    if (matches && (!best || href.length > best.length)) {
      best = { key: item.key, length: href.length };
    }
  }

  return best?.key ?? null;
}
