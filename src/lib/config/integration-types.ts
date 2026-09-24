/** Client-safe integration types (no env access). */
export type IntegrationId = "database" | "auth" | "email" | "object_storage" | "ai" | "whatsapp";

export type IntegrationStatus = {
  id: IntegrationId;
  name: string;
  purpose: string;
  configured: boolean;
  missing: string[];
  docsHint: string;
};
