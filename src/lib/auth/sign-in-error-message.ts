type AuthClientError = {
  status?: number;
  message?: string;
  code?: string;
};

export function isEmailVerificationRequired(error: AuthClientError): boolean {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toUpperCase();
  if (code.includes("INVALID_ORIGIN") || message.includes("invalid origin")) return false;
  if (code.includes("EMAIL_NOT_VERIFIED")) return true;
  if (message.includes("verify") || message.includes("verification")) return true;
  return error.status === 403;
}

export function signInFailureMessage(error: AuthClientError): string {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toUpperCase();

  if (
    code.includes("INVALID_ORIGIN") ||
    (error.status === 403 && message.includes("invalid origin"))
  ) {
    return "Sign-in was blocked by a site configuration issue. Refresh the page and try again.";
  }

  if (
    error.status === 403 ||
    message.includes("verify") ||
    message.includes("verification") ||
    code.includes("EMAIL_NOT_VERIFIED")
  ) {
    return "Confirm your email before signing in. Use Resend verification below, or open the link in your inbox.";
  }

  return "Those details did not match an account. Check your email and password, or use Forgot password.";
}
