import { can } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";

export function canReadOwnPerformance(role: Role): boolean {
  return can(role, "performance:read_own");
}

export function canReadTeamPerformance(role: Role): boolean {
  return can(role, "performance:read_team");
}

export function canViewAgentPerformance(role: Role, viewerUserId: string, targetUserId: string): boolean {
  if (viewerUserId === targetUserId && canReadOwnPerformance(role)) return true;
  return canReadTeamPerformance(role);
}
