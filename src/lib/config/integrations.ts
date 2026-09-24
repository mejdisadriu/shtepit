/**
 * Integration registry.
 *
 * Every external dependency declares the environment variables it needs. The
 * UI derives its state from whether those are actually present, so an
 * unconfigured integration renders an explicit "needs configuration" panel
 * instead of a control that looks functional.
 *
 * This registry contains only integrations Phase 1 actually uses. Billing,
 * LLM providers, object storage, and maps are absent on purpose — listing them
 * as "not configured" would imply the surrounding feature exists.
 */
import { env } from "./env";
import type { IntegrationId, IntegrationStatus } from "./integration-types";

export type { IntegrationId, IntegrationStatus } from "./integration-types";

type IntegrationDefinition = {
  id: IntegrationId;
  name: string;
  purpose: string;
  variables: string[];
  docsHint: string;
};

const DEFINITIONS: IntegrationDefinition[] = [
  {
    id: "database",
    name: "PostgreSQL",
    purpose:
      "Stores every account, organization, and audit record. Nothing persists without it.",
    variables: ["DATABASE_URL"],
    docsHint:
      "Point DATABASE_URL at any PostgreSQL 16+ instance with the pgvector extension available.",
  },
  {
    id: "auth",
    name: "Session signing",
    purpose:
      "Signs and verifies session cookies. Without it nobody can sign in safely.",
    variables: ["AUTH_SECRET"],
    docsHint: "Generate a secret with: openssl rand -hex 32",
  },
  {
    id: "email",
    name: "Transactional email",
    purpose:
      "Delivers signup verification, password resets, and team invitations.",
    variables: ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"],
    docsHint:
      "Any SMTP provider works. Transactional services such as Resend, Postmark, or SES deliver far more reliably than a personal mailbox.",
  },
  {
    id: "object_storage",
    name: "Object storage",
    purpose:
      "Stores property photos and documents. Listings work without uploads; media requires storage.",
    variables: ["STORAGE_DRIVER"],
    docsHint:
      "Use STORAGE_DRIVER=local for development (writes to LOCAL_STORAGE_PATH). S3, R2, and Supabase drivers are planned; the abstraction is in lib/storage/.",
  },
  {
    id: "ai",
    name: "AI assistant (Claude)",
    purpose:
      "Powers the agentic workspace assistant with tool access to your CRM and listings data.",
    variables: ["ANTHROPIC_API_KEY"],
    docsHint:
      "Create an API key at console.anthropic.com and set ANTHROPIC_API_KEY. Optional: AI_MODEL, AI_MAX_OUTPUT_TOKENS, AI_MAX_CALLS_PER_USER_PER_MINUTE.",
  },
  {
    id: "whatsapp",
    name: "WhatsApp (Twilio)",
    purpose:
      "Sends outbound WhatsApp alerts to agents who opt in (marketplace inquiries, deal updates, task reminders).",
    variables: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM"],
    docsHint:
      "Use Twilio’s WhatsApp sandbox for development (whatsapp:+14155238886). Set TWILIO_WHATSAPP_FROM to your sandbox or approved sender.",
  },
];

function missingVariables(definition: IntegrationDefinition): string[] {
  const values = env() as unknown as Record<string, unknown>;
  return definition.variables.filter((key) => {
    const value = values[key];
    return value === undefined || value === null || value === "";
  });
}

export function integrationStatus(id: IntegrationId): IntegrationStatus {
  const definition = DEFINITIONS.find((d) => d.id === id);
  if (!definition) throw new Error(`Unknown integration: ${id}`);
  const missing = missingVariables(definition);
  return {
    id: definition.id,
    name: definition.name,
    purpose: definition.purpose,
    configured: missing.length === 0,
    missing,
    docsHint: definition.docsHint,
  };
}

export function allIntegrationStatuses(): IntegrationStatus[] {
  return DEFINITIONS.map((d) => integrationStatus(d.id));
}

export function isDatabaseConfigured(): boolean {
  return integrationStatus("database").configured;
}

export function isEmailConfigured(): boolean {
  return integrationStatus("email").configured;
}

export function isObjectStorageConfigured(): boolean {
  const status = integrationStatus("object_storage");
  const driver = env().STORAGE_DRIVER;
  if (driver === "local") {
    return status.configured;
  }
  // Cloud drivers need provider-specific variables in a later phase.
  return false;
}

/** Authentication needs both a database to persist sessions and a signing secret. */
export function isAuthConfigured(): boolean {
  return integrationStatus("database").configured && integrationStatus("auth").configured;
}

/** The integrations authentication depends on that are not yet configured. */
export function unmetAuthRequirements(): IntegrationStatus[] {
  return [integrationStatus("database"), integrationStatus("auth")].filter(
    (status) => !status.configured,
  );
}

export function isAiConfigured(): boolean {
  return integrationStatus("ai").configured;
}

export function isWhatsAppConfigured(): boolean {
  return integrationStatus("whatsapp").configured;
}
