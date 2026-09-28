import { requireUser } from "@/lib/auth/session";
import { submitVerifiedExperienceReview } from "@/lib/reviews/mutations";
import { submitExperienceReviewSchema } from "@/lib/validation/reviews";
import { AppError, ForbiddenError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = submitExperienceReviewSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Invalid review." }, { status: 400 });
  }

  try {
    const user = await requireUser();
    const result = await submitVerifiedExperienceReview(user.id, parsed.data);
    return Response.json({ ok: true, reviewId: result.reviewId });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return Response.json({ error: error.userMessage }, { status: 403 });
    }
    if (error instanceof AppError) {
      return Response.json({ error: error.userMessage }, { status: 400 });
    }
    throw error;
  }
}
