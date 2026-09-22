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

export type IntegrationId = "database" | "auth" | "email";

export type IntegrationStatus = {
  id: IntegrationId;
  name: string;
  /** What breaks while this is unconfigured. */
  purpose: string;
  configured: boolean;
  missing: string[];
  docsHint: string;
};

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
