type AuthClientError = {
  status?: number;
  message?: string;
  code?: string;
};

/** Maps Better Auth sign-up errors to safe user-facing copy. */
export function isExistingAccountSignUpError(error: AuthClientError): boolean {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toUpperCase();
  return (
    error.status === 422 ||
    code.includes("USER_ALREADY") ||
    message.includes("user_already_exists") ||
    message.includes("already exists") ||
    message.includes("already registered")
  );
}

export function signUpFailureMessage(error: AuthClientError): string {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toUpperCase();

  if (
    isExistingAccountSignUpError(error)
  ) {
    return "This email already has an account. Sign in instead — each email can only be registered once. If you never confirmed your email, sign in and use “Resend verification email”.";
  }

  if (error.status === 503) {
    return "Sign-up is temporarily unavailable. Please try again later.";
  }

  if (
    error.status === 403 ||
    code.includes("INVALID_ORIGIN") ||
    message.includes("invalid origin")
  ) {
    return "Sign-up was blocked by a site configuration issue (domain mismatch). Try again after the site is redeployed, or contact support.";
  }

  if (
    error.status === 500 ||
    message.includes("smtp") ||
    message.includes("mail") ||
    message.includes("verification email") ||
    (message.includes("email") && message.includes("send")) ||
    message.includes("testing emails") ||
    message.includes("verify your domain") ||
    message.includes("not authorized to send")
  ) {
    return "We could not send the verification email. Check spam, wait a minute and try again, or ask the site admin to verify the sending domain in Resend/SMTP (without a verified domain, many providers only deliver to one test address).";
  }

  return "The account could not be created. Please try again.";
}
