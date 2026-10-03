"use server";

import { isEmailRegistered } from "@/lib/auth/email-registration";
import { setAccountKindByEmail, type AccountKind } from "@/lib/auth/account-kind";

export type SignUpEmailCheckResult =
  | { ok: true }
  | { ok: false; code: "USER_ALREADY_EXISTS"; message: string };

/**
 * Better Auth returns HTTP 200 for duplicate sign-up when email verification
 * is required, and swallows errors from onExistingUserSignUp — so we block here.
 */
export async function checkEmailAvailableForSignUp(
  email: string,
): Promise<SignUpEmailCheckResult> {
  if (await isEmailRegistered(email)) {
    return {
      ok: false,
      code: "USER_ALREADY_EXISTS",
      message:
        "This email already has an account. Sign in instead — each email can only be registered once. If you never confirmed your email, sign in and use “Resend verification email”.",
    };
  }
  return { ok: true };
}

export async function registerAccountKindAction(
  email: string,
  kind: AccountKind,
): Promise<void> {
  await setAccountKindByEmail(email, kind);
}
