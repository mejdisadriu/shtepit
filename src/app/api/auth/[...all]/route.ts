import { getAuth } from "@/lib/auth/auth";
import { unmetAuthRequirements } from "@/lib/config/integrations";

/**
 * Authentication endpoints.
 *
 * When the instance is unconfigured this returns an explicit 503 naming the
 * missing variables, rather than a generic 500 from a failed database
 * connection.
 */
async function handler(request: Request): Promise<Response> {
  const unmet = unmetAuthRequirements();

  if (unmet.length > 0) {
    return Response.json(
      {
        error: "not_configured",
        message: "Authentication is not configured on this instance.",
        missing: unmet.flatMap((status) => status.missing),
      },
      { status: 503 },
    );
  }

  return getAuth().handler(request);
}

export { handler as GET, handler as POST };
