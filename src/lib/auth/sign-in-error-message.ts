type AuthClientError = {
  status?: number;
  message?: string;
  code?: string;
};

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
    return "Confirm your email before signing in. Open the link we sent you, or tap Resend on the sign-up screen.";
  }

  return "Those details did not match an account. Check your email and password, or use Forgot password.";
}
