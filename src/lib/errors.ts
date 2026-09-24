/**
 * Typed application errors.
 *
 * Every error carries a stable `code` so the UI can respond to the kind of
 * failure rather than to a message string, and a `userMessage` that is safe to
 * render. Anything not in `userMessage` stays server-side.
 */
export type AppErrorCode =
  | "not_configured"
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "invalid_input"
  | "internal"
  | "rate_limited"
  | "timeout";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly userMessage: string;
  readonly status: number;

  constructor(
    code: AppErrorCode,
    userMessage: string,
    options: { status?: number; cause?: unknown; message?: string } = {},
  ) {
    super(options.message ?? userMessage, { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.userMessage = userMessage;
    this.status = options.status ?? defaultStatus(code);
  }
}

function defaultStatus(code: AppErrorCode): number {
  switch (code) {
    case "not_configured":
      return 503;
    case "unauthenticated":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "conflict":
      return 409;
    case "invalid_input":
      return 422;
    case "internal":
      return 500;
    case "rate_limited":
      return 429;
    case "timeout":
      return 504;
  }
}

export class NotConfiguredError extends AppError {
  readonly integration: string;
  readonly missing: string[];

  constructor(integration: string, missing: string[]) {
    super(
      "not_configured",
      `${integration} is not configured.`,
      {
        message: `${integration} is not configured. Missing: ${missing.join(", ") || "unknown"}.`,
      },
    );
    this.name = "NotConfiguredError";
    this.integration = integration;
    this.missing = missing;
  }
}

export class UnauthenticatedError extends AppError {
  constructor() {
    super("unauthenticated", "You need to sign in to continue.");
    this.name = "UnauthenticatedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(userMessage = "You do not have permission to do that.") {
    super("forbidden", userMessage);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends AppError {
  constructor(userMessage = "That could not be found.") {
    super("not_found", userMessage);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(userMessage: string) {
    super("conflict", userMessage);
    this.name = "ConflictError";
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/** Message safe to show a user, for any thrown value. */
export function toUserMessage(error: unknown): string {
  if (isAppError(error)) return error.userMessage;
  return "Something went wrong. Please try again.";
}
