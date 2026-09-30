import { type NextRequest } from "next/server";

import { getAuth } from "@/lib/auth/auth";

/**
 * Public /verify-email links proxy to Better Auth so Set-Cookie and redirects
 * are returned in one hop (no extra redirect that can drop verification).
 */
export async function GET(request: NextRequest) {
  const target = new URL("/api/auth/verify-email", request.url);
  target.search = request.nextUrl.search;

  const proxied = new Request(target, {
    method: "GET",
    headers: request.headers,
  });

  return getAuth().handler(proxied);
}
