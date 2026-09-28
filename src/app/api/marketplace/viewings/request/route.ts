import { requireUser } from "@/lib/auth/session";
import { requestMarketplaceViewing } from "@/lib/marketplace/viewing-requests";
import { marketplaceViewingRequestSchema } from "@/lib/validation/reviews";
import { AppError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = marketplaceViewingRequestSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Check your viewing request details." }, { status: 400 });
  }

  try {
    const user = await requireUser();
    const result = await requestMarketplaceViewing(user, parsed.data);
    return Response.json({ ok: true, viewingId: result.viewingId });
  } catch (error) {
    if (error instanceof AppError) {
      return Response.json({ error: error.userMessage }, { status: 400 });
    }
    throw error;
  }
}
