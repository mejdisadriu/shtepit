export type WhatsAppSendInput = {
  to: string;
  template?: string;
  text?: string;
  variables?: Record<string, string>;
};

export type WhatsAppSendResult = {
  id: string;
  status: string;
};

export interface WhatsAppProvider {
  sendMessage(input: WhatsAppSendInput): Promise<WhatsAppSendResult>;
}

export type WhatsAppDeliveryResult =
  | { delivered: true; id: string; status: string }
  | { delivered: false; reason: "not_configured" | "skipped" };
