/**
 * Deal vocabulary — statuses, commission math, labels.
 * Client-safe.
 */
import { TRANSACTION_LABELS, type TransactionType } from "@/lib/properties/domain";

export const DEAL_STATUSES = [
  "draft",
  "negotiating",
  "under_contract",
  "closed",
  "cancelled",
] as const;

export type DealStatus = (typeof DEAL_STATUSES)[number];

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  draft: "Draft",
  negotiating: "Negotiating",
  under_contract: "Under contract",
  closed: "Closed",
  cancelled: "Cancelled",
};

export type DealStatusTone = "neutral" | "brand" | "warning" | "success" | "muted";

export const DEAL_STATUS_TONES: Record<DealStatus, DealStatusTone> = {
  draft: "neutral",
  negotiating: "brand",
  under_contract: "warning",
  closed: "success",
  cancelled: "muted",
};

export const COMMISSION_TYPES = ["percentage", "fixed"] as const;
export type CommissionType = (typeof COMMISSION_TYPES)[number];

export const COMMISSION_TYPE_LABELS: Record<CommissionType, string> = {
  percentage: "Percentage",
  fixed: "Fixed amount",
};

export function isDealStatus(value: unknown): value is DealStatus {
  return typeof value === "string" && (DEAL_STATUSES as readonly string[]).includes(value);
}

export function parseDealStatus(value: unknown): DealStatus {
  return isDealStatus(value) ? value : "draft";
}

/** Property terminal status when a deal closes. */
export function propertyStatusForClosedDeal(transactionType: TransactionType): "sold" | "rented" {
  return transactionType === "rent" ? "rented" : "sold";
}

export function computeCommissionAmount(
  agreedPrice: string | null | undefined,
  commissionType: CommissionType,
  commissionValue: string | null | undefined,
): string | null {
  if (commissionValue === null || commissionValue === undefined || commissionValue === "") {
    return null;
  }
  const value = Number(commissionValue);
  if (!Number.isFinite(value) || value < 0) return null;

  if (commissionType === "fixed") {
    return value.toFixed(2);
  }

  const price = agreedPrice ? Number(agreedPrice) : NaN;
  if (!Number.isFinite(price) || price < 0) return null;
  return ((price * value) / 100).toFixed(2);
}

export function formatCommissionSummary(input: {
  agreedPrice: string | null;
  currency: string;
  commissionType: CommissionType;
  commissionValue: string | null;
  commissionAmount: string | null;
  transactionType: TransactionType;
}): string {
  const tx = TRANSACTION_LABELS[input.transactionType];
  if (!input.agreedPrice) {
    return `Agreed price not set · ${tx}`;
  }
  const price = `${input.currency} ${input.agreedPrice}`;
  if (input.commissionType === "fixed") {
    const amt = input.commissionAmount ?? input.commissionValue ?? "—";
    return `${price} · Fixed commission ${input.currency} ${amt}`;
  }
  const pct = input.commissionValue ?? "—";
  const amt = input.commissionAmount ?? "—";
  return `${price} · ${pct}% = ${input.currency} ${amt} commission (${tx})`;
}

export const TERMINAL_DEAL_STATUSES: readonly DealStatus[] = ["closed", "cancelled"];

export function isTerminalDealStatus(status: DealStatus): boolean {
  return (TERMINAL_DEAL_STATUSES as readonly string[]).includes(status);
}

/** Status changes agents may apply without deal:close. */
export const AGENT_ADVANCE_STATUSES: readonly DealStatus[] = [
  "draft",
  "negotiating",
  "under_contract",
];

export function requiresClosePermission(toStatus: DealStatus): boolean {
  return toStatus === "closed" || toStatus === "cancelled";
}

export const DEAL_ACTIVITY_TYPES = [
  "deal_created",
  "status_changed",
  "details_updated",
  "document_added",
  "document_removed",
  "notary_scheduled",
  "notary_confirmed",
  "notary_completed",
  "notary_cancelled",
  "notary_rescheduled",
] as const;

export type DealActivityType = (typeof DEAL_ACTIVITY_TYPES)[number];

export const DEAL_ACTIVITY_LABELS: Record<DealActivityType, string> = {
  deal_created: "Deal created",
  status_changed: "Status changed",
  details_updated: "Details updated",
  document_added: "Document added",
  document_removed: "Document removed",
  notary_scheduled: "Notary scheduled",
  notary_confirmed: "Notary confirmed",
  notary_completed: "Notary completed",
  notary_cancelled: "Notary cancelled",
  notary_rescheduled: "Notary rescheduled",
};
