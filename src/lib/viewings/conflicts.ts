/**
 * Double-booking detection for viewings.
 *
 * Client-safe: pure functions only.
 */
import { isActiveViewingStatus, type ViewingStatus } from "@/lib/viewings/domain";

export type ViewingInterval = {
  id: string;
  startsAt: Date;
  durationMinutes: number;
  status: ViewingStatus;
  assignedAgentId: string;
  propertyId: string;
  clientName?: string;
  propertyTitle?: string;
};

export type ViewingConflict = {
  kind: "agent" | "property";
  viewingId: string;
  startsAt: Date;
  durationMinutes: number;
  label: string;
};

export function intervalsOverlap(
  startA: Date,
  durationMinutesA: number,
  startB: Date,
  durationMinutesB: number,
): boolean {
  const endA = startA.getTime() + durationMinutesA * 60_000;
  const endB = startB.getTime() + durationMinutesB * 60_000;
  return startA.getTime() < endB && startB.getTime() < endA;
}

export function findViewingConflicts(
  candidate: {
    startsAt: Date;
    durationMinutes: number;
    assignedAgentId: string;
    propertyId: string;
    excludeViewingId?: string;
  },
  existing: ViewingInterval[],
): ViewingConflict[] {
  const conflicts: ViewingConflict[] = [];

  for (const row of existing) {
    if (candidate.excludeViewingId && row.id === candidate.excludeViewingId) continue;
    if (!isActiveViewingStatus(row.status)) continue;
    if (
      !intervalsOverlap(
        candidate.startsAt,
        candidate.durationMinutes,
        row.startsAt,
        row.durationMinutes,
      )
    ) {
      continue;
    }

    if (row.assignedAgentId === candidate.assignedAgentId) {
      conflicts.push({
        kind: "agent",
        viewingId: row.id,
        startsAt: row.startsAt,
        durationMinutes: row.durationMinutes,
        label:
          row.clientName && row.propertyTitle
            ? `Agent overlap with ${row.clientName} at ${row.propertyTitle}`
            : `Agent overlap (viewing ${row.id.slice(0, 8)})`,
      });
    }

    if (row.propertyId === candidate.propertyId) {
      conflicts.push({
        kind: "property",
        viewingId: row.id,
        startsAt: row.startsAt,
        durationMinutes: row.durationMinutes,
        label:
          row.clientName
            ? `Property overlap with ${row.clientName}`
            : `Property overlap (viewing ${row.id.slice(0, 8)})`,
      });
    }
  }

  return conflicts;
}
