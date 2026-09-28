import { getAuth } from "@/lib/auth/auth";
import { unmetAuthRequirements } from "@/lib/config/integrations";

function isSignUpRequest(request: Request): boolean {
  try {
    const path = new URL(request.url).pathname;
    return path.includes("/sign-up");
  } catch {
    return false;
  }
}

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

  try {
    const response = await getAuth().handler(request);

    if (isSignUpRequest(request) && !response.ok) {
      const body = await response.clone().text();
      console.error("[nexa/auth] sign-up HTTP error", {
        status: response.status,
        body,
      });
    }

    return response;
  } catch (error) {
    if (isSignUpRequest(request)) {
      console.error("[nexa/auth] sign-up handler threw", { error });
    }
    throw error;
  }
}

export { handler as GET, handler as POST };
