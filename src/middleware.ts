import { type NextRequest, NextResponse } from "next/server";

import {
  hasAuthSessionCookie,
  isProtectedAgencyPath,
  isPublicPath,
} from "@/lib/routing/public-paths";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (isProtectedAgencyPath(pathname)) {
    const cookieHeader = request.headers.get("cookie");
    if (!hasAuthSessionCookie(cookieHeader)) {
      const signIn = new URL("/sign-in", request.url);
      signIn.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(signIn);
    }
  }

  if (pathname === "/account" || pathname.startsWith("/account/")) {
    const cookieHeader = request.headers.get("cookie");
    if (!hasAuthSessionCookie(cookieHeader)) {
      const signIn = new URL("/sign-in", request.url);
      signIn.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(signIn);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Run on app routes; skip static assets and images.
     */
    "/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
