/**
 * Typed mirror of db/migrations/*.sql.
 *
 * The SQL migrations are the source of truth for structure; this file is how
 * application code queries it. A drift test asserts the two agree, so a column
 * added in one place but not the other fails the suite rather than surfacing
 * as a runtime error.
 *
 * Property names must match the field names the authentication layer expects
 * (`emailVerified`, not `email_verified`). The SQL column names stay
 * snake_case.
 */
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/** Stored on users.notification_preferences — all channels default off until opt-in. */
export type NotificationPreferencesJson = {
  marketplace_inquiry: boolean;
  deal_status_change: boolean;
  task_reminder: boolean;
};

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  whatsappPhone: text("whatsapp_phone"),
  whatsappConsentAt: timestamp("whatsapp_consent_at", { withTimezone: true }),
  notificationPreferences: jsonb("notification_preferences")
    .notNull()
    .$type<NotificationPreferencesJson>()
    .default({
      marketplace_inquiry: false,
      deal_status_change: false,
      task_reminder: false,
    }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const organizations = pgTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activeOrganizationId: text("active_organization_id").references(
      () => organizations.id,
      { onDelete: "set null" },
    ),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export const organizationMarketplaceSettings = pgTable(
  "organization_marketplace_settings",
  {
    organizationId: text("organization_id")
      .primaryKey()
      .references(() => organizations.id, { onDelete: "cascade" }),
    enabled: boolean("enabled").notNull().default(false),
    publicContactEmail: text("public_contact_email"),
    publicContactPhone: text("public_contact_phone"),
    showAgencyName: boolean("show_agency_name").notNull().default(true),
    showLogo: boolean("show_logo").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notifications_user_unread_idx").on(
      table.organizationId,
      table.userId,
      table.createdAt,
    ),
  ],
);

export const marketplaceInquiryAttempts = pgTable(
  "marketplace_inquiry_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ipHash: text("ip_hash").notNull(),
    propertyId: uuid("property_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("marketplace_inquiry_attempts_rate_idx").on(
      table.ipHash,
      table.propertyId,
      table.createdAt,
    ),
  ],
);

export const marketplaceSavedSearches = pgTable(
  "marketplace_saved_searches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    criteria: jsonb("criteria").notNull(),
    status: text("status").notNull().default("pending"),
    confirmTokenHash: text("confirm_token_hash"),
    confirmExpiresAt: timestamp("confirm_expires_at", { withTimezone: true }),
    manageTokenHash: text("manage_token_hash").notNull(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("marketplace_saved_searches_email_idx").on(table.email),
    index("marketplace_saved_searches_active_idx").on(table.status),
  ],
);

export const marketplaceSavedSearchAlerts = pgTable(
  "marketplace_saved_search_alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    savedSearchId: uuid("saved_search_id")
      .notNull()
      .references(() => marketplaceSavedSearches.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    score: numeric("score", { precision: 5, scale: 2 }).notNull(),
    explanation: jsonb("explanation").notNull(),
    emailedAt: timestamp("emailed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("marketplace_saved_search_alerts_unique").on(table.savedSearchId, table.propertyId),
    index("marketplace_saved_search_alerts_property_idx").on(
      table.propertyId,
      table.organizationId,
    ),
  ],
);

export const marketplaceSavedSearchAttempts = pgTable(
  "marketplace_saved_search_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ipHash: text("ip_hash").notNull(),
    emailHash: text("email_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("marketplace_saved_search_attempts_rate_idx").on(
      table.ipHash,
      table.emailHash,
      table.createdAt,
    ),
  ],
);

export const memberships = pgTable(
  "memberships",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("memberships_unique_user_per_org").on(table.organizationId, table.userId),
    index("memberships_organization_id_idx").on(table.organizationId),
    index("memberships_user_id_idx").on(table.userId),
  ],
);

export const invitations = pgTable(
  "invitations",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role"),
    status: text("status").notNull().default("pending"),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("invitations_organization_id_idx").on(table.organizationId),
    index("invitations_email_idx").on(table.email),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").notNull().default({}),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("audit_logs_org_created_idx").on(table.organizationId, table.createdAt)],
);

/* -------------------------------------------------------------------------
 * CRM — see docs/adr/0006-crm-data-model.md
 *
 * Leads and clients are one table separated by `stage`. The composite foreign
 * keys that stop a note or task pointing at another organization's client live
 * in the migration; Drizzle has no way to express them, which is part of why
 * the SQL stays the source of truth.
 * ---------------------------------------------------------------------- */

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),

    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    whatsappPhone: text("whatsapp_phone"),
    whatsappConsentAt: timestamp("whatsapp_consent_at", { withTimezone: true }),
    preferredLanguage: text("preferred_language"),

    // numeric arrives as a string: money must not pass through a float.
    budgetMin: numeric("budget_min", { precision: 14, scale: 2 }),
    budgetMax: numeric("budget_max", { precision: 14, scale: 2 }),
    budgetCurrency: text("budget_currency").notNull().default("EUR"),
    preferredLocations: text("preferred_locations").array().notNull().default([]),
    propertyTypes: text("property_types").array().notNull().default([]),
    bedroomsMin: integer("bedrooms_min"),
    bedroomsMax: integer("bedrooms_max"),
    requirements: text("requirements"),
    urgency: text("urgency").notNull().default("medium"),
    desiredTransactionType: text("desired_transaction_type"),
    matchSearchText: text("match_search_text"),

    stage: text("stage").notNull().default("new"),
    source: text("source"),
    sourcePropertyId: uuid("source_property_id"),
    assignedAgentId: text("assigned_agent_id"),

    stageChangedAt: timestamp("stage_changed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("clients_org_id_unique").on(table.organizationId, table.id),
    index("clients_org_stage_idx").on(table.organizationId, table.stage),
    index("clients_org_agent_idx").on(table.organizationId, table.assignedAgentId),
    index("clients_org_updated_idx").on(table.organizationId, table.updatedAt),
  ],
);

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    type: text("type").notNull(),
    summary: text("summary").notNull(),
    detail: text("detail"),
    metadata: jsonb("metadata").notNull().default({}),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activities_client_time_idx").on(
      table.organizationId,
      table.clientId,
      table.occurredAt,
    ),
  ],
);

export const notes = pgTable(
  "notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    body: text("body").notNull(),
    pinned: boolean("pinned").notNull().default(false),
    authorUserId: text("author_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("notes_client_idx").on(table.organizationId, table.clientId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id"),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").notNull().default("open"),
    priority: text("priority").notNull().default("normal"),
    dueAt: timestamp("due_at", { withTimezone: true }),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    assignedToId: text("assigned_to_id"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    completedById: text("completed_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("tasks_org_status_due_idx").on(table.organizationId, table.status, table.dueAt),
    index("tasks_org_assignee_idx").on(table.organizationId, table.assignedToId),
  ],
);

/* -------------------------------------------------------------------------
 * Object storage metadata — see docs/adr/0007-property-media-storage.md
 * ---------------------------------------------------------------------- */

export const storageObjects = pgTable(
  "storage_objects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("local"),
    storageKey: text("storage_key").notNull(),
    bucket: text("bucket"),
    originalFilename: text("original_filename"),
    mimeType: text("mime_type").notNull(),
    byteSize: bigint("byte_size", { mode: "number" }).notNull(),
    checksumSha256: text("checksum_sha256"),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("storage_objects_org_id_unique").on(table.organizationId, table.id),
    index("storage_objects_org_idx").on(table.organizationId, table.createdAt),
  ],
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),

    title: text("title").notNull(),
    status: text("status").notNull().default("draft"),
    transactionType: text("transaction_type").notNull().default("sale"),

    price: numeric("price", { precision: 14, scale: 2 }),
    currency: text("currency").notNull().default("EUR"),

    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    neighborhood: text("neighborhood"),
    country: text("country").notNull().default(""),
    latitude: numeric("latitude", { precision: 10, scale: 7 }),
    longitude: numeric("longitude", { precision: 10, scale: 7 }),

    propertyType: text("property_type"),
    bedrooms: integer("bedrooms"),
    bathrooms: numeric("bathrooms", { precision: 4, scale: 1 }),
    sizeSqm: numeric("size_sqm", { precision: 12, scale: 2 }),
    floor: integer("floor"),
    yearBuilt: integer("year_built"),
    parking: text("parking"),
    furnished: boolean("furnished").notNull().default(false),
    amenities: text("amenities").array().notNull().default([]),
    description: text("description"),
    matchSearchText: text("match_search_text"),

    listingAgentId: text("listing_agent_id"),
    internalRef: text("internal_ref"),
    marketplaceVisible: boolean("marketplace_visible").notNull().default(true),

    publishedAt: timestamp("published_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("properties_org_id_unique").on(table.organizationId, table.id),
    index("properties_org_status_idx").on(table.organizationId, table.status),
    index("properties_org_city_idx").on(table.organizationId, table.city),
    index("properties_org_updated_idx").on(table.organizationId, table.updatedAt),
  ],
);

export const propertyMedia = pgTable(
  "property_media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    storageObjectId: uuid("storage_object_id").notNull(),
    kind: text("kind").notNull().default("image"),
    caption: text("caption"),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: boolean("is_cover").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("property_media_property_idx").on(
      table.organizationId,
      table.propertyId,
      table.sortOrder,
    ),
  ],
);

export const propertyDocuments = pgTable(
  "property_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    storageObjectId: uuid("storage_object_id").notNull(),
    label: text("label").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("property_documents_property_idx").on(table.organizationId, table.propertyId),
  ],
);

export const deals = pgTable(
  "deals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    propertyId: uuid("property_id").notNull(),
    status: text("status").notNull().default("draft"),
    transactionType: text("transaction_type").notNull().default("sale"),
    agreedPrice: numeric("agreed_price", { precision: 14, scale: 2 }),
    currency: text("currency").notNull().default("EUR"),
    commissionType: text("commission_type").notNull().default("percentage"),
    commissionValue: numeric("commission_value", { precision: 14, scale: 4 }),
    commissionAmount: numeric("commission_amount", { precision: 14, scale: 2 }),
    expectedCloseDate: date("expected_close_date"),
    actualCloseDate: date("actual_close_date"),
    assignedAgentId: text("assigned_agent_id"),
    coAgentId: text("co_agent_id"),
    referralAgentId: text("referral_agent_id"),
    notes: text("notes"),
    cancellationReason: text("cancellation_reason"),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("deals_org_id_unique").on(table.organizationId, table.id),
    index("deals_org_status_idx").on(table.organizationId, table.status),
    index("deals_org_agent_idx").on(table.organizationId, table.assignedAgentId),
    index("deals_org_updated_idx").on(table.organizationId, table.updatedAt),
    index("deals_org_expected_close_idx").on(table.organizationId, table.expectedCloseDate),
    index("deals_org_actual_close_idx").on(table.organizationId, table.actualCloseDate),
  ],
);

export const dealDocuments = pgTable(
  "deal_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").notNull(),
    storageObjectId: uuid("storage_object_id").notNull(),
    label: text("label").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("deal_documents_deal_idx").on(table.organizationId, table.dealId)],
);

export const dealActivities = pgTable(
  "deal_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").notNull(),
    type: text("type").notNull(),
    summary: text("summary").notNull(),
    detail: text("detail"),
    metadata: jsonb("metadata").notNull().default({}),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("deal_activities_deal_time_idx").on(
      table.organizationId,
      table.dealId,
      table.occurredAt,
    ),
  ],
);

export const viewings = pgTable(
  "viewings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    propertyId: uuid("property_id").notNull(),
    assignedAgentId: text("assigned_agent_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    status: text("status").notNull().default("scheduled"),
    notes: text("notes"),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("viewings_org_starts_at_idx").on(table.organizationId, table.startsAt),
    index("viewings_org_agent_starts_idx").on(
      table.organizationId,
      table.assignedAgentId,
      table.startsAt,
    ),
  ],
);

export const notaryAppointments = pgTable(
  "notary_appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").notNull(),
    notaryName: text("notary_name").notNull(),
    notaryAddress: text("notary_address").notNull(),
    appointmentAt: timestamp("appointment_at", { withTimezone: true }).notNull(),
    status: text("status").notNull().default("scheduled"),
    notes: text("notes"),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("notary_appointments_deal_unique").on(table.organizationId, table.dealId),
    index("notary_appointments_org_appointment_idx").on(
      table.organizationId,
      table.appointmentAt,
    ),
  ],
);

export const crmClientMatchAlerts = pgTable(
  "crm_client_match_alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    propertyId: uuid("property_id").notNull(),
    score: numeric("score", { precision: 5, scale: 2 }).notNull(),
    clientNotified: boolean("client_notified").notNull().default(false),
    agentNotified: boolean("agent_notified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("crm_client_match_alerts_unique").on(
      table.organizationId,
      table.clientId,
      table.propertyId,
    ),
    index("crm_client_match_alerts_property_idx").on(table.organizationId, table.propertyId),
  ],
);

export const propertyClientMatches = pgTable(
  "property_client_matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    clientId: uuid("client_id").notNull(),

    score: numeric("score", { precision: 5, scale: 2 }).notNull(),
    hardPass: boolean("hard_pass").notNull(),
    algorithmVersion: text("algorithm_version").notNull(),
    explanation: jsonb("explanation").notNull(),

    semanticScore: numeric("semantic_score", { precision: 5, scale: 2 }),
    semanticStatus: text("semantic_status").notNull().default("not_configured"),

    computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("property_client_matches_unique").on(
      table.organizationId,
      table.propertyId,
      table.clientId,
    ),
    index("property_client_matches_org_score_idx").on(
      table.organizationId,
      table.score,
      table.computedAt,
    ),
    index("property_client_matches_property_idx").on(
      table.organizationId,
      table.propertyId,
      table.score,
    ),
    index("property_client_matches_client_idx").on(
      table.organizationId,
      table.clientId,
      table.score,
    ),
  ],
);

export const propertyActivities = pgTable(
  "property_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    type: text("type").notNull(),
    summary: text("summary").notNull(),
    detail: text("detail"),
    metadata: jsonb("metadata").notNull().default({}),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("property_activities_property_time_idx").on(
      table.organizationId,
      table.propertyId,
      table.occurredAt,
    ),
  ],
);

/**
 * Model-name mapping for the authentication layer's Drizzle adapter, which
 * looks tables up by singular model name rather than by SQL table name.
 */
export const authSchema = {
  user: users,
  session: sessions,
  account: accounts,
  verification: verifications,
  organization: organizations,
  member: memberships,
  invitation: invitations,
};

export const schema = {
  users,
  organizations,
  organizationMarketplaceSettings,
  notifications,
  marketplaceInquiryAttempts,
  marketplaceSavedSearches,
  marketplaceSavedSearchAlerts,
  marketplaceSavedSearchAttempts,
  sessions,
  accounts,
  verifications,
  memberships,
  invitations,
  auditLogs,
  clients,
  activities,
  notes,
  tasks,
  storageObjects,
  properties,
  propertyMedia,
  propertyDocuments,
  propertyActivities,
  deals,
  dealDocuments,
  dealActivities,
  notaryAppointments,
  viewings,
  crmClientMatchAlerts,
  propertyClientMatches,
};

export type OrganizationMarketplaceSettingsRow =
  typeof organizationMarketplaceSettings.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
export type ActivityRow = typeof activities.$inferSelect;
export type NoteRow = typeof notes.$inferSelect;
export type TaskRow = typeof tasks.$inferSelect;
export type PropertyRow = typeof properties.$inferSelect;
export type StorageObjectRow = typeof storageObjects.$inferSelect;
export type PropertyMediaRow = typeof propertyMedia.$inferSelect;
export type PropertyDocumentRow = typeof propertyDocuments.$inferSelect;
export type PropertyActivityRow = typeof propertyActivities.$inferSelect;
export type DealRow = typeof deals.$inferSelect;
export type DealDocumentRow = typeof dealDocuments.$inferSelect;
export type DealActivityRow = typeof dealActivities.$inferSelect;
export type NotaryAppointmentRow = typeof notaryAppointments.$inferSelect;
export type ViewingRow = typeof viewings.$inferSelect;
export type PropertyClientMatchRow = typeof propertyClientMatches.$inferSelect;
