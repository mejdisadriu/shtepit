import type { ViewingStatus } from "@/lib/viewings/domain";

/** Extended marketplace viewing lifecycle — valid transitions. */
const TRANSITIONS: Record<ViewingStatus, readonly ViewingStatus[]> = {
  requested: ["confirmed", "scheduled", "cancelled_by_user", "cancelled_by_agency", "rescheduled"],
  scheduled: ["confirmed", "completed", "cancelled", "cancelled_by_agency", "rescheduled", "no_show"],
  confirmed: ["completed", "cancelled", "cancelled_by_user", "cancelled_by_agency", "rescheduled", "no_show", "disputed"],
  rescheduled: ["confirmed", "scheduled", "cancelled_by_user", "cancelled_by_agency"],
  completed: [],
  cancelled: [],
  cancelled_by_user: [],
  cancelled_by_agency: [],
  no_show: ["disputed"],
  disputed: ["completed", "cancelled_by_agency"],
};

export function canTransitionViewingStatus(from: ViewingStatus, to: ViewingStatus): boolean {
  if (from === to) return true;
  return (TRANSITIONS[from] as readonly string[]).includes(to);
}

export function viewingStatusAllowsVerifiedReview(status: ViewingStatus): boolean {
  return status === "completed";
}

export function viewingStatusBlocksReviewInvitation(status: ViewingStatus): boolean {
  return (
    status === "cancelled" ||
    status === "cancelled_by_user" ||
    status === "cancelled_by_agency" ||
    status === "no_show" ||
    status === "requested"
  );
}
