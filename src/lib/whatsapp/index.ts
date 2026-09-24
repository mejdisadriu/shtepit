import "server-only";

import { integrationStatus } from "@/lib/config/integrations";
import { NotConfiguredError } from "@/lib/errors";
import { createTwilioWhatsAppProvider } from "./twilio-provider";
import type { WhatsAppProvider } from "./types";

export type { WhatsAppDeliveryResult, WhatsAppProvider, WhatsAppSendInput } from "./types";
export { recordDevWhatsAppOutbox, latestDevWhatsAppOutboxFromDisk } from "./dev-outbox";

export function createWhatsAppProvider(): WhatsAppProvider {
  const status = integrationStatus("whatsapp");
  if (!status.configured) {
    throw new NotConfiguredError(status.name, status.missing);
  }
  return createTwilioWhatsAppProvider();
}
