import type { ServerEnv } from "@/lib/config/env";

function addUrlOrigin(origins: Set<string>, raw?: string | null) {
  const value = raw?.trim();
  if (!value) return;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    origins.add(url.origin);
    addWwwApexPair(origins, url.hostname, url.protocol);
  } catch {
    /* ignore malformed URLs */
  }
}

function addWwwApexPair(origins: Set<string>, hostname: string, protocol: string) {
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return;
  if (hostname.startsWith("www.")) {
    origins.add(`${protocol}//${hostname.slice(4)}`);
    return;
  }
  const parts = hostname.split(".");
  if (parts.length >= 2) {
    origins.add(`${protocol}//www.${hostname}`);
  }
}

function addHostHeaderOrigin(origins: Set<string>, host: string, proto = "https") {
  const hostname = host.split(":")[0]?.trim();
  if (!hostname || hostname === "localhost") return;
  origins.add(`${proto}://${hostname}`);
  addWwwApexPair(origins, hostname, `${proto}:`);
}

/** Static trusted origins from env (used at init and as a base for per-request checks). */
export function staticAuthTrustedOrigins(config: ServerEnv): string[] {
  const origins = new Set<string>();

  addUrlOrigin(origins, config.AUTH_URL);
  addUrlOrigin(origins, config.APP_URL);

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    addUrlOrigin(origins, `https://${vercel.replace(/^https?:\/\//, "")}`);
  }

  if (config.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
  }

  const extra = process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  for (const origin of extra ?? []) {
    origins.add(origin);
  }

  return [...origins];
}

/**
 * Better Auth validates the browser `Origin` header. On Vercel, `baseURL` often
 * resolves to *.vercel.app while users open shtepit.com — trust the request host too.
 */
export function resolveAuthTrustedOrigins(
  config: ServerEnv,
  request?: Request,
): string[] {
  const origins = new Set(staticAuthTrustedOrigins(config));

  if (request) {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || request.headers.get("host")?.split(",")[0]?.trim();
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    if (host) addHostHeaderOrigin(origins, host, proto);
  }

  return [...origins];
}
