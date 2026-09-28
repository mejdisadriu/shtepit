import "server-only";

/**
 * Transactional email.
 *
 * When SMTP is unconfigured this does not silently succeed. In production it
 * refuses outright; in development it writes the message — including any
 * action link — to the server log, marked clearly as undelivered, and reports
 * `delivered: false` so callers can tell the user the truth.
 */
import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import { NotConfiguredError } from "@/lib/errors";
import { recordDevOutbox } from "./dev-outbox";

export type Mail = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type DeliveryResult =
  | { delivered: true }
  | { delivered: false; reason: "not_configured" };

const globalForMail = globalThis as unknown as { nexaMailer?: Transporter };

function transporter(): Transporter {
  const config = env();
  globalForMail.nexaMailer ??= nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_SECURE,
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
  });
  return globalForMail.nexaMailer;
}

export async function sendMail(mail: Mail): Promise<DeliveryResult> {
  const status = integrationStatus("email");

  if (!status.configured) {
    if (env().NODE_ENV === "production") {
      throw new NotConfiguredError(status.name, status.missing);
    }

    console.info("[nexa/mail] sendMail skipped (SMTP not configured)", {
      to: mail.to,
      subject: mail.subject,
      missing: status.missing,
    });

    console.warn(
      [
        "",
        "─".repeat(72),
        "EMAIL NOT SENT — SMTP is not configured.",
        `Missing: ${status.missing.join(", ")}`,
        "",
        `To:      ${mail.to}`,
        `Subject: ${mail.subject}`,
        "",
        mail.text,
        "─".repeat(72),
        "",
      ].join("\n"),
    );

    const entry = await recordDevOutbox(mail);
    if (entry.url) {
      console.warn(`DEV VERIFICATION LINK (${mail.to}):\n${entry.url}\n`);
    }

    return { delivered: false, reason: "not_configured" };
  }

  console.info("[nexa/mail] sendMail SMTP transmit start", {
    to: mail.to,
    subject: mail.subject,
    from: env().MAIL_FROM,
  });

  try {
    await transporter().sendMail({
      from: env().MAIL_FROM,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
  } catch (error) {
    console.error("[nexa/mail] sendMail SMTP transmit failed", {
      to: mail.to,
      subject: mail.subject,
      error,
    });
    throw error;
  }

  console.info("[nexa/mail] sendMail SMTP transmit ok", {
    to: mail.to,
    subject: mail.subject,
  });

  return { delivered: true };
}
