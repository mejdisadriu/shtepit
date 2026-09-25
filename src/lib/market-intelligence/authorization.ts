import { can } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";

export function canReadMarketIntelligence(role: Role): boolean {
  return can(role, "market_intelligence:read");
}
