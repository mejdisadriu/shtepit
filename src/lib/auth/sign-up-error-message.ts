type AuthClientError = {
  status?: number;
  message?: string;
  code?: string;
};

/** Maps Better Auth sign-up errors to safe user-facing copy. */
export function signUpFailureMessage(error: AuthClientError): string {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toUpperCase();

  if (
    error.status === 422 ||
    code.includes("USER_ALREADY") ||
    message.includes("already exists") ||
    message.includes("already registered")
  ) {
    return "An account already exists for that email address.";
  }

  if (error.status === 503) {
    return "Sign-up is temporarily unavailable. Please try again later.";
  }

  if (
    error.status === 500 ||
    message.includes("smtp") ||
    message.includes("mail") ||
    message.includes("email") && message.includes("send")
  ) {
    return "We could not send the verification email. If you already tried once, check your inbox (and spam) or wait a minute and try again.";
  }

  return "The account could not be created. Please try again.";
}
