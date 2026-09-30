import { type NextRequest, NextResponse } from "next/server";

/**
 * Better Auth verifies via GET /api/auth/verify-email, but emails link to
 * /verify-email for a cleaner URL. Forward query params to the auth handler.
 */
export function GET(request: NextRequest) {
  const target = new URL("/api/auth/verify-email", request.url);
  target.search = request.nextUrl.search;
  return NextResponse.redirect(target);
}
