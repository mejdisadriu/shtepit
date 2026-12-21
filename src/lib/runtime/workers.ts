/**
 * Hosting/runtime detection for server code that must avoid Node-only networking.
 */

/** True when the app is deployed on Cloudflare Workers (NEXA_RUNTIME=cloudflare). */
export function isCloudflareWorkersRuntime(source: NodeJS.ProcessEnv = process.env): boolean {
  const value = source.NEXA_RUNTIME?.trim().toLowerCase();
  return value === "cloudflare" || value === "cloudflare-workers";
}