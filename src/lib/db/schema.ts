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
  uniqueIndex,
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
  phoneVerified: boolean("phone_verified").notNull().default(false),
  nameChangedAt: timestamp("name_changed_at", { withTimezone: true }),
  whatsappConsentAt: timestamp("whatsapp_consent_at", { withTimezone: true }),
  notificationPreferences: jsonb("notification_preferences")
    .notNull()
    .$type<NotificationPreferencesJson>()
    .default({
      marketplace_inquiry: false,
      deal_status_change: false,
      task_reminder: false,
    }),
  /** Set at sign-up: drives default home (/account vs /agency). */
  accountKind: text("account_kind").$type<"private" | "agency" | null>(),
  suspendedAt: timestamp("suspended_at", { withTimezone: true }),
  suspensionReason: text("suspension_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const organizations = pgTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"),
  metadata: text("metadata"),
  nameChangedAt: timestamp("name_changed_at", { withTimezone: true }),
  agencyStatus: text("agency_status").notNull().default("active"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  agencySuspensionReason: text("agency_suspension_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const platformStaff = pgTable("platform_staff", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("moderator"),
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

export const guestListingAttempts = pgTable(
  "guest_listing_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("guest_listing_attempts_ip_created_idx").on(table.ipHash, table.createdAt)],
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

export const marketplacePriceSnapshots = pgTable(
  "marketplace_price_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    price: numeric("price", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("EUR"),
    city: text("city"),
    neighborhood: text("neighborhood"),
    propertyType: text("property_type"),
    transactionType: text("transaction_type").notNull(),
    sizeSqm: numeric("size_sqm", { precision: 12, scale: 2 }),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("marketplace_price_snapshots_geo_idx").on(
      table.city,
      table.transactionType,
      table.capturedAt,
    ),
    index("marketplace_price_snapshots_property_idx").on(table.propertyId, table.capturedAt),
  ],
);

export const marketplaceArticles = pgTable(
  "marketplace_articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary"),
    bodyMd: text("body_md").notNull(),
    category: text("category").notNull().default("guide"),
    tags: text("tags").array().notNull().default([]),
    locale: text("locale").notNull().default("sq"),
    published: boolean("published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("marketplace_articles_published_idx").on(table.published, table.publishedAt)],
);

export const marketplacePromotionPackages = pgTable("marketplace_promotion_packages", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  promotionKind: text("promotion_kind").notNull(),
  durationDays: integer("duration_days").notNull(),
  priceCents: integer("price_cents").notNull(),
  currency: text("currency").notNull().default("EUR"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const marketplaceListingPromotions = pgTable(
  "marketplace_listing_promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    packageId: uuid("package_id")
      .notNull()
      .references(() => marketplacePromotionPackages.id),
    paymentStatus: text("payment_status").notNull().default("pending"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    externalRef: text("external_ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("marketplace_listing_promotions_property_idx").on(
      table.organizationId,
      table.propertyId,
      table.createdAt,
    ),
  ],
);

export const marketplaceListingReports = pgTable(
  "marketplace_listing_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    details: text("details"),
    reporterEmail: text("reporter_email"),
    ipHash: text("ip_hash"),
    status: text("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("marketplace_listing_reports_property_idx").on(table.propertyId, table.createdAt),
  ],
);

export const marketplaceValuationRequests = pgTable("marketplace_valuation_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email"),
  city: text("city").notNull(),
  neighborhood: text("neighborhood"),
  propertyType: text("property_type").notNull(),
  transactionType: text("transaction_type").notNull().default("sale"),
  sizeSqm: numeric("size_sqm", { precision: 12, scale: 2 }),
  bedrooms: integer("bedrooms"),
  bathrooms: numeric("bathrooms", { precision: 4, scale: 1 }),
  floor: integer("floor"),
  yearBuilt: integer("year_built"),
  condition: text("condition"),
  resultJson: jsonb("result_json"),
  sampleSize: integer("sample_size"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const propertyDevelopments = pgTable(
  "property_developments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    developerName: text("developer_name"),
    city: text("city").notNull(),
    neighborhood: text("neighborhood"),
    description: text("description"),
    status: text("status").notNull().default("draft"),
    completionEta: text("completion_eta"),
    totalUnits: integer("total_units"),
    marketplaceVisible: boolean("marketplace_visible").notNull().default(false),
    latitude: numeric("latitude", { precision: 10, scale: 7 }),
    longitude: numeric("longitude", { precision: 10, scale: 7 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("property_developments_org_slug_unique").on(table.organizationId, table.slug),
    index("property_developments_public_idx").on(table.city, table.marketplaceVisible),
  ],
);

export const propertyDevelopmentUnits = pgTable("property_development_units", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  developmentId: uuid("development_id")
    .notNull()
    .references(() => propertyDevelopments.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  sizeSqm: numeric("size_sqm", { precision: 12, scale: 2 }),
  bedrooms: integer("bedrooms"),
  bathrooms: numeric("bathrooms", { precision: 4, scale: 1 }),
  floor: integer("floor"),
  price: numeric("price", { precision: 14, scale: 2 }),
  currency: text("currency").notNull().default("EUR"),
  availability: text("availability").notNull().default("available"),
  propertyId: uuid("property_id"),
});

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
    marketplaceWhatsappPhone: text("marketplace_whatsapp_phone"),
    listingVisibility: text("listing_visibility").notNull().default("public"),
    isLuxury: boolean("is_luxury").notNull().default(false),
    promotedUntil: timestamp("promoted_until", { withTimezone: true }),
    promotionKind: text("promotion_kind"),

    guestContactEmail: text("guest_contact_email"),
    guestContactPhone: text("guest_contact_phone"),
    guestClaimedAt: timestamp("guest_claimed_at", { withTimezone: true }),

    listingModerationStatus: text("listing_moderation_status").notNull().default("draft"),
    moderationRejectedReason: text("moderation_rejected_reason"),
    moderatedAt: timestamp("moderated_at", { withTimezone: true }),
    moderatedById: text("moderated_by_id").references(() => users.id, { onDelete: "set null" }),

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
    index("properties_listing_moderation_idx").on(
      table.listingModerationStatus,
      table.updatedAt,
    ),
  ],
);

export const propertyModerationEvents = pgTable(
  "property_moderation_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("property_moderation_events_property_idx").on(table.propertyId, table.createdAt)],
);

export const platformListingReports = pgTable(
  "platform_listing_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    reporterUserId: text("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
    reporterEmail: text("reporter_email"),
    category: text("category").notNull(),
    details: text("details"),
    status: text("status").notNull().default("open"),
    resolutionNote: text("resolution_note"),
    resolvedById: text("resolved_by_id").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("platform_listing_reports_status_idx").on(table.status, table.createdAt)],
);

export const platformAuditEvents = pgTable(
  "platform_audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").notNull().default({}),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("platform_audit_events_created_idx").on(table.createdAt)],
);

export const promotionPackages = pgTable("promotion_packages", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  priceCents: integer("price_cents").notNull(),
  currency: text("currency").notNull().default("EUR"),
  durationDays: integer("duration_days").notNull(),
  tier: text("tier").notNull(),
  features: jsonb("features").notNull().default([]),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const promotionOrders = pgTable(
  "promotion_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    packageId: uuid("package_id")
      .notNull()
      .references(() => promotionPackages.id),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    purchaserUserId: text("purchaser_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending_payment"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("EUR"),
    paymentProvider: text("payment_provider"),
    providerCheckoutId: text("provider_checkout_id"),
    providerPaymentIntent: text("provider_payment_intent"),
    providerReference: text("provider_reference"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    refundStatus: text("refund_status"),
    refundReference: text("refund_reference"),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("promotion_orders_status_idx").on(table.status, table.createdAt),
    index("promotion_orders_property_idx").on(table.propertyId, table.createdAt),
  ],
);

export const propertyPromotions = pgTable(
  "property_promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => promotionOrders.id, { onDelete: "cascade" }),
    tier: text("tier").notNull(),
    city: text("city"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("property_promotions_active_idx").on(table.active, table.expiresAt),
    index("property_promotions_property_idx").on(table.propertyId, table.active),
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
    marketplaceUserId: text("marketplace_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    source: text("source").notNull().default("crm"),
    requestedAt: timestamp("requested_at", { withTimezone: true }),
    requestMessage: text("request_message"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    status: text("status").notNull().default("scheduled"),
    notes: text("notes"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledByParty: text("cancelled_by_party"),
    cancellationReason: text("cancellation_reason"),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("viewings_org_id_unique").on(table.organizationId, table.id),
    index("viewings_org_starts_at_idx").on(table.organizationId, table.startsAt),
    index("viewings_org_agent_starts_idx").on(
      table.organizationId,
      table.assignedAgentId,
      table.startsAt,
    ),
    index("viewings_marketplace_user_idx").on(table.marketplaceUserId, table.status),
    index("viewings_org_property_status_idx").on(
      table.organizationId,
      table.propertyId,
      table.status,
    ),
  ],
);

export const visitVerificationClaims = pgTable(
  "visit_verification_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    claimantUserId: text("claimant_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"),
    message: text("message"),
    viewingId: uuid("viewing_id"),
    reviewedById: text("reviewed_by_id").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("visit_claims_org_status_idx").on(table.organizationId, table.status, table.createdAt),
  ],
);

export const reviewInvitations = pgTable(
  "review_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    viewingId: uuid("viewing_id").notNull(),
    reviewerUserId: text("reviewer_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("review_invitations_viewing_unique").on(table.viewingId),
    index("review_invitations_reviewer_idx").on(table.reviewerUserId, table.createdAt),
  ],
);

export const experienceReviews = pgTable(
  "experience_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    viewingId: uuid("viewing_id").notNull(),
    reviewerUserId: text("reviewer_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectType: text("subject_type").notNull(),
    agentId: text("agent_id").references(() => users.id, { onDelete: "set null" }),
    verificationStatus: text("verification_status").notNull(),
    moderationStatus: text("moderation_status").notNull().default("published"),
    overallRating: integer("overall_rating").notNull(),
    categoryRatings: jsonb("category_ratings").notNull().default({}),
    body: text("body"),
    reviewerDisplayName: text("reviewer_display_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("experience_reviews_one_per_viewing_subject").on(table.viewingId, table.subjectType),
    index("experience_reviews_property_public_idx").on(
      table.propertyId,
      table.moderationStatus,
      table.verificationStatus,
      table.createdAt,
    ),
    index("experience_reviews_org_public_idx").on(
      table.organizationId,
      table.subjectType,
      table.moderationStatus,
      table.createdAt,
    ),
    index("experience_reviews_reviewer_idx").on(table.reviewerUserId, table.createdAt),
  ],
);

export const reviewResponses = pgTable(
  "review_responses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => experienceReviews.id, { onDelete: "cascade" }),
    responderUserId: text("responder_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("review_responses_review_unique").on(table.reviewId)],
);

export const reviewReports = pgTable(
  "review_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => experienceReviews.id, { onDelete: "cascade" }),
    reporterUserId: text("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status").notNull().default("pending"),
    resolvedById: text("resolved_by_id").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolutionNote: text("resolution_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("review_reports_org_status_idx").on(table.organizationId, table.status, table.createdAt),
  ],
);

export const reviewModerationEvents = pgTable(
  "review_moderation_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => experienceReviews.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("review_moderation_events_review_idx").on(table.reviewId, table.createdAt),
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

export const leadRoutingRules = pgTable("lead_routing_rules", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organizations.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(true),
  strategy: text("strategy").notNull().default("listing_agent"),
  fallbackAgentId: text("fallback_agent_id"),
  roundRobinCursor: text("round_robin_cursor"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const crmConversations = pgTable(
  "crm_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    channel: text("channel").notNull().default("manual"),
    subject: text("subject"),
    assignedAgentId: text("assigned_agent_id"),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    lastMessagePreview: text("last_message_preview"),
    unreadCount: integer("unread_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("crm_conversations_org_inbox_idx").on(table.organizationId, table.lastMessageAt),
    index("crm_conversations_org_client_idx").on(table.organizationId, table.clientId),
    unique("crm_conversations_org_id_unique").on(table.organizationId, table.id),
  ],
);

export const crmMessages = pgTable(
  "crm_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id").notNull(),
    direction: text("direction").notNull(),
    body: text("body").notNull(),
    authorUserId: text("author_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("crm_messages_conversation_time_idx").on(
      table.organizationId,
      table.conversationId,
      table.createdAt,
    ),
  ],
);

export const ownerPortalLinks = pgTable(
  "owner_portal_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull(),
    tokenHash: text("token_hash").notNull(),
    label: text("label"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("owner_portal_token_hash_idx").on(table.tokenHash),
    index("owner_portal_org_property_idx").on(table.organizationId, table.propertyId),
  ],
);

export const buyerShortlists = pgTable(
  "buyer_shortlists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    title: text("title").notNull().default("Shortlist"),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("buyer_shortlists_token_hash_idx").on(table.tokenHash),
    unique("buyer_shortlists_org_id_unique").on(table.organizationId, table.id),
  ],
);

export const buyerShortlistItems = pgTable(
  "buyer_shortlist_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    shortlistId: uuid("shortlist_id").notNull(),
    propertyId: uuid("property_id").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    buyerFeedback: text("buyer_feedback"),
    interest: text("interest").notNull().default("unknown"),
  },
  (table) => [
    unique("buyer_shortlist_items_unique").on(
      table.organizationId,
      table.shortlistId,
      table.propertyId,
    ),
  ],
);

export const dealCommissionSplits = pgTable(
  "deal_commission_splits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    roleLabel: text("role_label").notNull().default("agent"),
    splitPercent: numeric("split_percent", { precision: 6, scale: 3 }).notNull(),
    splitAmount: numeric("split_amount", { precision: 14, scale: 2 }),
    payoutStatus: text("payout_status").notNull().default("pending"),
  },
  (table) => [
    index("deal_commission_splits_deal_idx").on(table.organizationId, table.dealId),
  ],
);

export const documentTemplates = pgTable(
  "document_templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    category: text("category").notNull().default("general"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("document_templates_slug_org_unique").on(table.organizationId, table.slug)],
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
  guestListingAttempts,
  marketplaceSavedSearches,
  marketplaceSavedSearchAlerts,
  marketplacePriceSnapshots,
  marketplaceArticles,
  marketplacePromotionPackages,
  marketplaceListingPromotions,
  marketplaceListingReports,
  marketplaceValuationRequests,
  propertyDevelopments,
  propertyDevelopmentUnits,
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
  visitVerificationClaims,
  reviewInvitations,
  experienceReviews,
  reviewResponses,
  reviewReports,
  reviewModerationEvents,
  crmClientMatchAlerts,
  propertyClientMatches,
  leadRoutingRules,
  crmConversations,
  crmMessages,
  ownerPortalLinks,
  buyerShortlists,
  buyerShortlistItems,
  dealCommissionSplits,
  documentTemplates,
  platformStaff,
  propertyModerationEvents,
  platformListingReports,
  platformAuditEvents,
  promotionPackages,
  promotionOrders,
  propertyPromotions,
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
export type ExperienceReviewRow = typeof experienceReviews.$inferSelect;
export type ReviewInvitationRow = typeof reviewInvitations.$inferSelect;
export type PropertyClientMatchRow = typeof propertyClientMatches.$inferSelect;
