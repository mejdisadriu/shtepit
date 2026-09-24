import "server-only";

import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import { recordDevWhatsAppOutbox } from "./dev-outbox";
import { createTwilioWhatsAppProvider } from "./twilio-provider";
import type { WhatsAppDeliveryResult, WhatsAppProvider, WhatsAppSendInput } from "./types";

export async function sendWhatsAppMessage(
  input: WhatsAppSendInput,
  providerOverride?: WhatsAppProvider,
): Promise<WhatsAppDeliveryResult> {
  const status = integrationStatus("whatsapp");

  if (!status.configured) {
    if (env().NODE_ENV === "production") {
      const { NotConfiguredError } = await import("@/lib/errors");
      throw new NotConfiguredError(status.name, status.missing);
    }

    console.warn(
      [
        "",
        "─".repeat(72),
        "WHATSAPP NOT SENT — Twilio is not configured.",
        `Missing: ${status.missing.join(", ")}`,
        "",
        `To:   ${input.to}`,
        `Text: ${input.text ?? "(template only)"}`,
        "─".repeat(72),
        "",
      ].join("\n"),
    );

    await recordDevWhatsAppOutbox(input);
    return { delivered: false, reason: "not_configured" };
  }

  const provider = providerOverride ?? createTwilioWhatsAppProvider();
  const result = await provider.sendMessage(input);
  return { delivered: true, id: result.id, status: result.status };
}
