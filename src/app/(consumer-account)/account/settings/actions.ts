"use server";

import { randomInt } from "node:crypto";
import { addMinutes } from "@/lib/dates/add-minutes";
import { eq, and } from "drizzle-orm";

import { getSellerProfile } from "@/lib/account/seller-profile";
import { normalizeAuthEmail, isEmailRegistered } from "@/lib/auth/email-registration";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { users, verifications } from "@/lib/db/schema";
import { sendMail } from "@/lib/email/mailer";
import { env } from "@/lib/config/env";
import { resolvePublicAppUrl } from "@/lib/config/env";

import type { SettingsActionState } from "./action-state";

const PHONE_E164 = /^\+[1-9]\d{6,14}$/;

function ok(message: string, devOtp?: string): SettingsActionState {
  return { status: "success", message, devOtp };
}

function err(message: string): SettingsActionState {
  return { status: "error", message };
}

export async function updateSellerNameAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const session = await requireUser("/account/settings");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) {
    return err("Emri duhet të jetë 2–80 karaktere.");
  }

  const profile = await getSellerProfile(session.id);
  if (!profile) return err("Llogaria nuk u gjet.");
  if (!profile.canChangeName && profile.nameChangeAvailableAt) {
    const days = Math.ceil(
      (profile.nameChangeAvailableAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000),
    );
    return err(`Emri ndryshohet vetëm çdo 30 ditë. Provo përsëri pas ${days} ditësh.`);
  }

  await getDb()
    .update(users)
    .set({ name, nameChangedAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, session.id));

  return ok("Emri u përditësua.");
}

export async function requestPhoneOtpAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const session = await requireUser("/account/settings");
  const phone = String(formData.get("phone") ?? "").trim();
  if (!PHONE_E164.test(phone)) {
    return err("Përdor format ndërkombëtar, p.sh. +38344123456");
  }

  const code = String(randomInt(100_000, 999_999));
  const expiresAt = addMinutes(new Date(), 10);
  const id = `phone_otp_${session.id}`;

  await getDb()
    .delete(verifications)
    .where(eq(verifications.identifier, `seller-phone:${session.id}`));

  await getDb().insert(verifications).values({
    id,
    identifier: `seller-phone:${session.id}`,
    value: `${phone}:${code}`,
    expiresAt,
    updatedAt: new Date(),
  });

  const isDev = env().NODE_ENV !== "production";
  if (isDev) {
    console.info("[nexa/account] phone OTP", { userId: session.id, phone, code });
    return ok("Kodi u dërgua (dev: shiko kodin më poshtë).", code);
  }

  // Production SMS can plug in here; until then OTP is logged server-side.
  console.info("[nexa/account] phone OTP (SMS not configured)", { phone });
  return ok("Nëse SMS është aktiv, kodi u dërgua te telefoni.");
}

export async function verifyPhoneOtpAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const session = await requireUser("/account/settings");
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{6}$/.test(code)) return err("Shkruaj kodin 6-shifror.");

  const [row] = await getDb()
    .select()
    .from(verifications)
    .where(eq(verifications.identifier, `seller-phone:${session.id}`))
    .limit(1);

  if (!row || row.expiresAt < new Date()) {
    return err("Kodi skadoi. Kërko një kod të ri.");
  }

  const [phone, storedCode] = row.value.split(":");
  if (!phone || storedCode !== code) return err("Kodi është i gabuar.");

  await getDb()
    .update(users)
    .set({
      whatsappPhone: phone,
      phoneVerified: true,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.id));

  await getDb().delete(verifications).where(eq(verifications.id, row.id));

  return ok("Telefoni u verifikua.");
}

export async function requestEmailChangeAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const session = await requireUser("/account/settings");
  const newEmail = normalizeAuthEmail(String(formData.get("email") ?? ""));
  if (!newEmail || !zodEmail(newEmail)) return err("Shkruaj një email të vlefshëm.");

  if (newEmail === session.email.toLowerCase()) {
    return err("Ky është emaili yt aktual.");
  }

  if (await isEmailRegistered(newEmail)) {
    return err("Ky email përdoret nga një llogari tjetër.");
  }

  const token = randomInt(0, 2 ** 48).toString(36) + randomInt(0, 2 ** 48).toString(36);
  const expiresAt = addMinutes(new Date(), 60 * 24);
  const id = `email_chg_${session.id}`;

  await getDb().delete(verifications).where(eq(verifications.identifier, `email-change:${session.id}`));

  await getDb().insert(verifications).values({
    id,
    identifier: `email-change:${session.id}`,
    value: `${newEmail}:${token}`,
    expiresAt,
    updatedAt: new Date(),
  });

  const link = `${resolvePublicAppUrl().replace(/\/$/, "")}/account/settings?emailToken=${encodeURIComponent(token)}`;
  await sendMail({
    to: newEmail,
    subject: "Konfirmo emailin e ri — Shtepit",
    text: `Kliko për të lidhur këtë email me llogarinë tënde:\n${link}\n\nNëse nuk e ke kërkuar ti, injoroje.`,
    html: `<p>Kliko për të lidhur këtë email me llogarinë tënde:</p><p><a href="${link}">Konfirmo emailin</a></p>`,
  });

  return ok(`Dërguam një link te ${newEmail}. Hape atje për të përfunduar ndryshimin.`);
}

export async function confirmEmailChangeToken(token: string): Promise<SettingsActionState> {
  const session = await requireUser("/account/settings");
  if (!token.trim()) return err("Link i pavlefshëm.");

  const [row] = await getDb()
    .select()
    .from(verifications)
    .where(
      and(
        eq(verifications.identifier, `email-change:${session.id}`),
      ),
    )
    .limit(1);

  if (!row || row.expiresAt < new Date()) {
    return err("Linku skadoi. Kërko ndryshim emaili përsëri.");
  }

  const [newEmail, storedToken] = row.value.split(":");
  if (!newEmail || storedToken !== token) return err("Link i pavlefshëm.");

  await getDb()
    .update(users)
    .set({
      email: newEmail,
      emailVerified: true,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.id));

  await getDb().delete(verifications).where(eq(verifications.id, row.id));

  return ok("Emaili u përditësua.");
}

function zodEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
