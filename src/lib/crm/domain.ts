/**
 * CRM vocabulary.
 *
 * The single place where a stage, source, urgency, or property type is
 * defined. The UI renders from these lists and the database CHECK constraints
 * mirror them, so adding a value means editing here and writing a migration —
 * deliberately more friction than a free-text column, because a pipeline whose
 * stages drift is a pipeline nobody trusts.
 *
 * Client-safe: no environment access, no database, no secrets.
 */

/* -------------------------------------------------------------------------
 * Pipeline stages
 * ---------------------------------------------------------------------- */

export const STAGES = [
  "new",
  "contacted",
  "qualified",
  "active",
  "viewing",
  "offer",
  "won",
  "lost",
] as const;

export type Stage = (typeof STAGES)[number];

/**
 * Which stages belong to the Leads screen and which to the Clients screen.
 * There is no `lead` table — see docs/adr/0006 — so this constant *is* the
 * boundary between the two, and moving a stage across is a one-line change.
 */
export const LEAD_STAGES = ["new", "contacted", "qualified"] as const;
export const CLIENT_STAGES = ["active", "viewing", "offer", "won"] as const;

/** Stages that mean the pipeline has finished with this person. */
export const CLOSED_STAGES = ["won", "lost"] as const;

export const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  active: "Active",
  viewing: "Viewing",
  offer: "Offer",
  won: "Won",
  lost: "Lost",
};

export const STAGE_DESCRIPTIONS: Record<Stage, string> = {
  new: "Just arrived. Nobody has spoken to them yet.",
  contacted: "Reached out. Waiting to hear back or to learn what they need.",
  qualified: "Budget and requirements understood, and they are serious.",
  active: "Actively working with them to find the right property.",
  viewing: "Visiting properties.",
  offer: "An offer is on the table.",
  won: "Completed. The deal went through.",
  lost: "Not proceeding, for now or for good.",
};

/** Drives badge and column colour. Kept abstract so the palette can change. */
export type StageTone = "neutral" | "info" | "brand" | "warning" | "success" | "muted";

export const STAGE_TONES: Record<Stage, StageTone> = {
  new: "neutral",
  contacted: "info",
  qualified: "info",
  active: "brand",
  viewing: "brand",
  offer: "warning",
  won: "success",
  lost: "muted",
};

const STAGE_ORDER = new Map<Stage, number>(STAGES.map((stage, index) => [stage, index]));

export function stageOrder(stage: Stage): number {
  return STAGE_ORDER.get(stage) ?? 0;
}

export function isStage(value: unknown): value is Stage {
  return typeof value === "string" && (STAGES as readonly string[]).includes(value);
}

export function parseStage(value: unknown): Stage {
  return isStage(value) ? value : "new";
}

export function isLeadStage(stage: Stage): boolean {
  return (LEAD_STAGES as readonly string[]).includes(stage);
}

export function isClosedStage(stage: Stage): boolean {
  return (CLOSED_STAGES as readonly string[]).includes(stage);
}

/**
 * The stage a person naturally moves to next, or null at the end of the
 * pipeline. Used for the one-click advance action; every stage remains
 * reachable through the full picker, because real pipelines skip steps.
 */
export function nextStage(stage: Stage): Stage | null {
  switch (stage) {
    case "new":
      return "contacted";
    case "contacted":
      return "qualified";
    case "qualified":
      return "active";
    case "active":
      return "viewing";
    case "viewing":
      return "offer";
    case "offer":
      return "won";
    default:
      return null;
  }
}

/* -------------------------------------------------------------------------
 * Where the enquiry came from
 * ---------------------------------------------------------------------- */

export const SOURCES = [
  "website",
  "portal",
  "referral",
  "walk_in",
  "phone",
  "social",
  "campaign",
  "marketplace",
  "other",
] as const;

export type Source = (typeof SOURCES)[number];

export const SOURCE_LABELS: Record<Source, string> = {
  website: "Website",
  portal: "Property portal",
  marketplace: "Marketplace",
  referral: "Referral",
  walk_in: "Walk-in",
  phone: "Phone",
  social: "Social media",
  campaign: "Campaign",
  other: "Other",
};

export function isSource(value: unknown): value is Source {
  return typeof value === "string" && (SOURCES as readonly string[]).includes(value);
}

/* -------------------------------------------------------------------------
 * Urgency
 * ---------------------------------------------------------------------- */

export const URGENCIES = ["low", "medium", "high"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const URGENCY_LABELS: Record<Urgency, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const URGENCY_DESCRIPTIONS: Record<Urgency, string> = {
  low: "Browsing. No deadline.",
  medium: "Looking properly, but not under pressure.",
  high: "Needs to move soon.",
};

export function parseUrgency(value: unknown): Urgency {
  return typeof value === "string" && (URGENCIES as readonly string[]).includes(value)
    ? (value as Urgency)
    : "medium";
}

/* -------------------------------------------------------------------------
 * Property types the client is looking for
 * ---------------------------------------------------------------------- */

export const PROPERTY_TYPES = [
  "apartment",
  "house",
  "villa",
  "townhouse",
  "studio",
  "penthouse",
  "land",
  "office",
  "retail",
  "warehouse",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: "Apartment",
  house: "House",
  villa: "Villa",
  townhouse: "Townhouse",
  studio: "Studio",
  penthouse: "Penthouse",
  land: "Land",
  office: "Office",
  retail: "Retail",
  warehouse: "Warehouse",
};

export function isPropertyType(value: unknown): value is PropertyType {
  return (
    typeof value === "string" && (PROPERTY_TYPES as readonly string[]).includes(value)
  );
}

/* -------------------------------------------------------------------------
 * Language the client prefers to be contacted in
 * ---------------------------------------------------------------------- */

export const LANGUAGES = [
  "en",
  "sq",
  "de",
  "fr",
  "it",
  "es",
  "tr",
  "ar",
  "ru",
  "nl",
  "pt",
  "el",
] as const;

export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  sq: "Albanian",
  de: "German",
  fr: "French",
  it: "Italian",
  es: "Spanish",
  tr: "Turkish",
  ar: "Arabic",
  ru: "Russian",
  nl: "Dutch",
  pt: "Portuguese",
  el: "Greek",
};

export function languageLabel(code: string | null): string | null {
  if (!code) return null;
  return LANGUAGE_LABELS[code as Language] ?? code.toUpperCase();
}

/* -------------------------------------------------------------------------
 * Task vocabulary
 * ---------------------------------------------------------------------- */

export const TASK_STATUSES = ["open", "done", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  open: "Open",
  done: "Done",
  cancelled: "Cancelled",
};

export const TASK_PRIORITIES = ["low", "normal", "high"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
};

/* -------------------------------------------------------------------------
 * Timeline entries
 * ---------------------------------------------------------------------- */

export const ACTIVITY_TYPES = [
  "client_created",
  "stage_changed",
  "assigned",
  "unassigned",
  "details_updated",
  "note_added",
  "task_created",
  "task_completed",
  "call",
  "email",
  "meeting",
  "viewing",
  "marketplace_inquiry",
  "deal_created",
  "deal_status_changed",
  "deal_closed",
  "deal_cancelled",
  "inbox_message",
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/** Activity types a person can log by hand, as opposed to system-generated. */
export const LOGGABLE_ACTIVITY_TYPES = ["call", "email", "meeting", "viewing"] as const;
export type LoggableActivityType = (typeof LOGGABLE_ACTIVITY_TYPES)[number];

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  client_created: "Created",
  stage_changed: "Stage changed",
  assigned: "Assigned",
  unassigned: "Unassigned",
  details_updated: "Details updated",
  note_added: "Note added",
  task_created: "Task created",
  task_completed: "Task completed",
  call: "Call",
  email: "Email",
  meeting: "Meeting",
  viewing: "Viewing",
  marketplace_inquiry: "Marketplace inquiry",
  deal_created: "Deal created",
  deal_status_changed: "Deal status changed",
  deal_closed: "Deal closed",
  deal_cancelled: "Deal cancelled",
  inbox_message: "Inbox message",
};

/* -------------------------------------------------------------------------
 * Formatting
 * ---------------------------------------------------------------------- */

/**
 * Budgets as an agent would say them: "€250k – €400k", "up to €300k",
 * "from €250k". Returns null when no budget is recorded, so callers can show
 * their own placeholder rather than a misleading "€0".
 */
export function formatBudget(
  min: string | number | null,
  max: string | number | null,
  currency = "EUR",
): string | null {
  const lo = min === null || min === "" ? null : Number(min);
  const hi = max === null || max === "" ? null : Number(max);
  if (lo === null && hi === null) return null;

  const money = (value: number) => {
    const formatted =
      value >= 1_000_000
        ? `${trimZeros(value / 1_000_000)}m`
        : value >= 1_000
          ? `${trimZeros(value / 1_000)}k`
          : String(Math.round(value));
    return `${symbol(currency)}${formatted}`;
  };

  if (lo !== null && hi !== null) {
    return lo === hi ? money(lo) : `${money(lo)} – ${money(hi)}`;
  }
  if (lo !== null) return `from ${money(lo)}`;
  return `up to ${money(hi!)}`;
}

function trimZeros(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

function symbol(currency: string): string {
  switch (currency) {
    case "EUR":
      return "€";
    case "USD":
      return "$";
    case "GBP":
      return "£";
    default:
      return `${currency} `;
  }
}

/** "2 – 3 bedrooms", "3+ bedrooms", "up to 2 bedrooms". */
export function formatBedrooms(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null;
  if (min !== null && max !== null) {
    return min === max
      ? `${min} ${min === 1 ? "bedroom" : "bedrooms"}`
      : `${min} – ${max} bedrooms`;
  }
  if (min !== null) return `${min}+ bedrooms`;
  return `up to ${max} bedrooms`;
}
