/**
 * Authentication instance.
 *
 * Constructed lazily so the application still boots when the database or
 * signing secret is absent. Callers that can degrade gracefully should check
 * isAuthConfigured() first; everything else gets a NotConfiguredError that
 * carries the exact list of missing variables.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins/organization";

import { ROLE_LABELS, parseRole } from "@/lib/authz/roles";
import { env } from "@/lib/config/env";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { getDb } from "@/lib/db/client";
import { authSchema } from "@/lib/db/schema";
import { sendMail } from "@/lib/email/mailer";
import {
  invitationEmail,
  passwordResetEmail,
  verificationEmail,
} from "@/lib/email/templates";
import { NotConfiguredError } from "@/lib/errors";
import { accessControl, roles } from "./access";

const DAY = 60 * 60 * 24;

function build() {
  const config = env();

  return betterAuth({
    appName: "NEXA",
    baseURL: config.AUTH_URL ?? config.APP_URL,
    secret: config.AUTH_SECRET,

    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: authSchema,
    }),

    emailAndPassword: {
      enabled: true,
      // Nobody gets an active account from an address they cannot receive at.
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        await sendMail({ to: user.email, ...passwordResetEmail(url) });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        await sendMail({ to: user.email, ...verificationEmail(url) });
      },
    },

    session: {
      expiresIn: 30 * DAY,
      updateAge: DAY,
    },

    advanced: {
      cookiePrefix: "nexa",
      useSecureCookies: config.NODE_ENV === "production",
    },

    plugins: [
      organization({
        ac: accessControl,
        roles,
        creatorRole: "owner",
        allowUserToCreateOrganization: true,
        invitationExpiresIn: 7 * DAY,
        sendInvitationEmail: async (data) => {
          const url = `${config.APP_URL}/invitations/${data.id}`;
          await sendMail({
            to: data.email,
            ...invitationEmail({
              organizationName: data.organization.name,
              inviterName: data.inviter.user.name || data.inviter.user.email,
              roleLabel: ROLE_LABELS[parseRole(data.role)],
              url,
            }),
          });
        },
      }),
      // Must stay last: it writes Set-Cookie headers for server actions.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof build>;

const globalForAuth = globalThis as unknown as { nexaAuth?: Auth };

export function getAuth(): Auth {
  const unmet = unmetAuthRequirements();
  if (unmet.length > 0) {
    throw new NotConfiguredError(
      "Authentication",
      unmet.flatMap((status) => status.missing),
    );
  }

  globalForAuth.nexaAuth ??= build();
  return globalForAuth.nexaAuth;
}
