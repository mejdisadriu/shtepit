/**
 * Authentication instance.
 *
 * Constructed lazily so the application still boots when the database or
 * signing secret is absent. Callers that can degrade gracefully should check
 * isAuthConfigured() first; everything else gets a NotConfiguredError that
 * carries the exact list of missing variables.
 */
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins/organization";

import { ROLE_LABELS, parseRole } from "@/lib/authz/roles";
import { env, resolvePublicAppUrl } from "@/lib/config/env";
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
import { claimGuestListingsForUser } from "@/lib/properties/guest-listings";
import { ensureGuestListingsMembership } from "@/lib/properties/guest-listings-org";
import { ensurePrivateSellerRouting } from "@/lib/auth/private-seller-routing";
import { resolveAuthTrustedOrigins } from "./auth-trusted-origins";
import {
  normalizeResetPasswordLink,
  normalizeVerificationLink,
} from "./normalize-auth-links";
import { accessControl, roles } from "./access";

const DAY = 60 * 60 * 24;

function verificationUrl(token: string, callbackPath = "/") {
  const base = resolvePublicAppUrl().replace(/\/$/, "");
  const callbackURL = encodeURIComponent(callbackPath);
  return `${base}/verify-email?token=${token}&callbackURL=${callbackURL}`;
}

async function deliverVerificationEmail(email: string, url: string) {
  const link = normalizeVerificationLink(url);
  console.info("[nexa/auth] verification email: sendMail start", { to: email });
  try {
    const result = await sendMail({ to: email, ...verificationEmail(link) });
    console.info("[nexa/auth] verification email: sendMail finished", {
      to: email,
      ...result,
    });
    return result;
  } catch (error) {
    console.error("[nexa/auth] verification email: sendMail failed", { to: email, error });
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`verification email send failed: ${detail}`);
  }
}

function build() {
  const config = env();
  const googleOAuth =
    config.GOOGLE_CLIENT_ID?.trim() && config.GOOGLE_CLIENT_SECRET?.trim()
      ? {
          clientId: config.GOOGLE_CLIENT_ID.trim(),
          clientSecret: config.GOOGLE_CLIENT_SECRET.trim(),
        }
      : undefined;

  return betterAuth({
    appName: "Shtëpit",
    baseURL: resolvePublicAppUrl(),
    trustedOrigins: async (request) => resolveAuthTrustedOrigins(config, request),
    secret: config.AUTH_SECRET,

    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: authSchema,
    }),

    ...(googleOAuth
      ? {
          socialProviders: {
            google: googleOAuth,
          },
          account: {
            accountLinking: {
              enabled: true,
              trustedProviders: ["google"],
            },
          },
        }
      : {}),

    emailAndPassword: {
      enabled: true,
      // Nobody gets an active account from an address they cannot receive at.
      requireEmailVerification: true,
      minPasswordLength: 6,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        const link = normalizeResetPasswordLink(url);
        try {
          await sendMail({ to: user.email, ...passwordResetEmail(link) });
        } catch (error) {
          console.error("[nexa/auth] sendResetPassword failed", { email: user.email, error });
          const detail = error instanceof Error ? error.message : String(error);
          throw new Error(`password reset email send failed: ${detail}`);
        }
      },
      onPasswordReset: async ({ user }) => {
        if (user.emailVerified) return;
        await getDb()
          .update(authSchema.user)
          .set({ emailVerified: true, updatedAt: new Date() })
          .where(eq(authSchema.user.id, user.id));
        console.info("[nexa/auth] email marked verified after password reset", {
          email: user.email,
        });
      },
      /**
       * One email → one account. Better Auth still returns HTTP 200 for duplicates
       * when requireEmailVerification is on (and swallows throws from this hook).
       * Sign-up also checks the database in checkEmailAvailableForSignUp first.
       */
      onExistingUserSignUp: async ({ user }) => {
        console.info("[nexa/auth] sign-up: email already registered", {
          email: user.email,
          emailVerified: user.emailVerified,
        });
        throw new APIError("UNPROCESSABLE_ENTITY", {
          message: "USER_ALREADY_EXISTS",
        });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        console.info("[nexa/auth] sendVerificationEmail hook invoked", {
          email: user.email,
        });
        try {
          await deliverVerificationEmail(user.email, url);
        } catch (error) {
          console.error("[nexa/auth] sendVerificationEmail failed", {
            email: user.email,
            error,
          });
          throw error;
        }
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

    databaseHooks: {
      user: {
        update: {
          after: async (user) => {
            if (!user.emailVerified || !user.email) return;
            try {
              await claimGuestListingsForUser({ userId: user.id, email: user.email });
            } catch (error) {
              console.error("[nexa/auth] guest listing claim after user update failed", error);
            }
          },
        },
      },
      session: {
        create: {
          after: async (session) => {
            const userId = session.userId;
            if (!userId) return;
            try {
              await ensurePrivateSellerRouting(userId);
              const [user] = await getDb()
                .select({ email: authSchema.user.email, emailVerified: authSchema.user.emailVerified })
                .from(authSchema.user)
                .where(eq(authSchema.user.id, userId))
                .limit(1);
              if (!user?.emailVerified || !user.email) return;
              await ensureGuestListingsMembership(userId);
              await claimGuestListingsForUser({ userId, email: user.email });
            } catch (error) {
              console.error("[nexa/auth] guest listing claim after sign-in failed", error);
            }
          },
        },
      },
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
