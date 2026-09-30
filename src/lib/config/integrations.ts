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
import { env, resolveBlobReadWriteToken } from "./env";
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
      "Any SMTP provider works (Resend: smtp.resend.com, user `resend`, password = API key). Set SMTP_PASS or SMTP_PASSWORD.",
  },
  {
    id: "object_storage",
    name: "Object storage",
    purpose:
      "Stores property photos and documents. Listings work without uploads; media requires storage.",
    variables: ["STORAGE_DRIVER"],
    docsHint:
      "Development: STORAGE_DRIVER=local (writes to LOCAL_STORAGE_PATH). Vercel production: create a Blob store in the Vercel project, set STORAGE_DRIVER=vercel_blob (BLOB_READ_WRITE_TOKEN is injected when the store is linked), then redeploy.",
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

/** Env keys still needed before property photo/document uploads can run. */
export function objectStorageMissingEnv(): string[] {
  const driver = env().STORAGE_DRIVER;
  const onVercel = process.env.VERCEL === "1";
  const hasBlobToken = Boolean(resolveBlobReadWriteToken());

  if (onVercel) {
    if (driver !== "vercel_blob") {
      return ["STORAGE_DRIVER=vercel_blob", "BLOB_READ_WRITE_TOKEN"];
    }
    if (!hasBlobToken) {
      return ["BLOB_READ_WRITE_TOKEN (enable read-write token when linking Blob store)"];
    }
    return [];
  }

  if (driver === "vercel_blob") {
    if (!hasBlobToken) {
      return ["BLOB_READ_WRITE_TOKEN"];
    }
    return [];
  }

  if (driver === "local") {
    return [];
  }

  return [`STORAGE_DRIVER=${driver} (driver not implemented yet)`];
}

export function integrationStatus(id: IntegrationId): IntegrationStatus {
  const definition = DEFINITIONS.find((d) => d.id === id);
  if (!definition) throw new Error(`Unknown integration: ${id}`);
  const missing =
    id === "object_storage" ? objectStorageMissingEnv() : missingVariables(definition);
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
  return objectStorageMissingEnv().length === 0;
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
