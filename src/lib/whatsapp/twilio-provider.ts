import "server-only";

import { env } from "@/lib/config/env";
import type { WhatsAppProvider, WhatsAppSendInput, WhatsAppSendResult } from "./types";

function normalizeWhatsAppAddress(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("whatsapp:")) return trimmed;
  if (trimmed.startsWith("+")) return `whatsapp:${trimmed}`;
  return `whatsapp:+${trimmed.replace(/^\+/, "")}`;
}

export class TwilioWhatsAppProvider implements WhatsAppProvider {
  async sendMessage(input: WhatsAppSendInput): Promise<WhatsAppSendResult> {
    const config = env();
    const accountSid = config.TWILIO_ACCOUNT_SID!;
    const authToken = config.TWILIO_AUTH_TOKEN!;
    const from = normalizeWhatsAppAddress(config.TWILIO_WHATSAPP_FROM!);
    const to = normalizeWhatsAppAddress(input.to);

    const body =
      input.text ??
      (input.template
        ? `[template:${input.template}] ${JSON.stringify(input.variables ?? {})}`
        : "");

    const params = new URLSearchParams();
    params.set("From", from);
    params.set("To", to);
    params.set("Body", body);

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      },
    );

    const payload = (await response.json()) as {
      sid?: string;
      status?: string;
      message?: string;
    };

    if (!response.ok) {
      throw new Error(payload.message ?? `Twilio WhatsApp send failed (${response.status})`);
    }

    return {
      id: payload.sid ?? "unknown",
      status: payload.status ?? "queued",
    };
  }
}

export function createTwilioWhatsAppProvider(): WhatsAppProvider {
  return new TwilioWhatsAppProvider();
}
