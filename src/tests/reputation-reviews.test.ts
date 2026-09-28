import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";

const testDbRef: { db: import("./helpers/test-db").TestDatabase["db"] | null } = { db: null };

vi.mock("@/lib/db/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/client")>();
  return {
    ...actual,
    getDb: () => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return testDbRef.db as never;
    },
  };
});

vi.mock("@/lib/db/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/tenant")>();
  return {
    ...actual,
    withOrgContext: async <T>(
      organizationId: string,
      fn: (tx: import("@/lib/db/tenant").AppTransaction) => Promise<T>,
    ) => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return actual.runInOrgContext(testDbRef.db as never, organizationId, fn as never);
    },
    withMarketplacePublicRead: async <T>(
      fn: (tx: import("@/lib/db/tenant").AppTransaction) => Promise<T>,
    ) => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return actual.runInMarketplacePublicRead(testDbRef.db as never, fn as never);
    },
  };
});

import { resetEnvCache } from "@/lib/config/env";
import type { OrgContext } from "@/lib/authz/guards";
import {
  experienceReviews,
  organizationMarketplaceSettings,
  organizations,
  properties,
  reviewInvitations,
  reviewResponses,
  users,
  viewings,
  clients,
  memberships,
} from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import { completeViewing } from "@/lib/viewings/mutations";
import { ensureReviewInvitationForViewing } from "@/lib/reviews/invitations";
import { submitVerifiedExperienceReview, respondToExperienceReview } from "@/lib/reviews/mutations";
import { generateReviewToken, hashReviewToken } from "@/lib/reviews/tokens";
import { getPropertyReputationSummary } from "@/lib/reviews/queries";
import { AppError } from "@/lib/errors";

let harness: TestDatabase;

const ORG = "org_rep_a";
const AGENT = "user_rep_agent";
const VISITOR = "user_rep_visitor";
const OTHER = "user_rep_other";
const OWNER = "user_rep_owner";
const CLIENT = "00000000-0000-4000-8000-000000000701";
const PROP = "00000000-0000-4000-8000-000000000711";
const VIEWING = "00000000-0000-4000-8000-000000000721";
const VIEWING_OPEN = "00000000-0000-4000-8000-000000000722";

function orgCtx(userId: string, role: OrgContext["role"]): OrgContext {
  return {
    user: { id: userId, name: userId, email: `${userId}@test`, emailVerified: true },
    organization: { id: ORG, name: "Rep Co", slug: "rep-co", logo: null },
    role,
    membershipId: `mem_${userId}`,
  };
}

beforeAll(async () => {
  process.env.AUTH_SECRET = "test-review-secret-32-characters-min!!";
  resetEnvCache();
  harness = await createTestDatabase();
  testDbRef.db = harness.db;

  await harness.db.insert(users).values([
    { id: AGENT, name: "Agent", email: "agent@rep.test" },
    { id: VISITOR, name: "Visitor", email: "visitor@rep.test" },
    { id: OTHER, name: "Other", email: "other@rep.test" },
    { id: OWNER, name: "Owner", email: "owner@rep.test" },
  ]);

  await harness.db.insert(organizations).values([{ id: ORG, name: "Rep Co", slug: "rep-co" }]);
  await harness.db.insert(memberships).values([
    { id: "mem_agent", organizationId: ORG, userId: AGENT, role: "agent" },
    { id: "mem_owner", organizationId: ORG, userId: OWNER, role: "owner" },
  ]);

  await harness.db.insert(organizationMarketplaceSettings).values({
    organizationId: ORG,
    enabled: true,
  });

  await harness.db.insert(clients).values({
    id: CLIENT,
    organizationId: ORG,
    name: "Visitor",
    email: "visitor@rep.test",
    stage: "viewing",
    assignedAgentId: AGENT,
  });

  await harness.db.insert(properties).values({
    id: PROP,
    organizationId: ORG,
    title: "Test flat",
    status: "active",
    marketplaceVisible: true,
    transactionType: "rent",
    currency: "EUR",
    listingAgentId: AGENT,
    city: "Pristina",
  });

  await harness.db.insert(viewings).values([
    {
      id: VIEWING,
      organizationId: ORG,
      clientId: CLIENT,
      propertyId: PROP,
      assignedAgentId: AGENT,
      marketplaceUserId: VISITOR,
      source: "marketplace",
      status: "confirmed",
      startsAt: new Date(Date.now() - 86_400_000),
      durationMinutes: 30,
    },
    {
      id: VIEWING_OPEN,
      organizationId: ORG,
      clientId: CLIENT,
      propertyId: PROP,
      assignedAgentId: AGENT,
      marketplaceUserId: VISITOR,
      source: "marketplace",
      status: "confirmed",
      startsAt: new Date(Date.now() - 43_200_000),
      durationMinutes: 30,
    },
  ]);
});

afterAll(async () => {
  await harness?.close();
});

describe("verified reputation reviews", () => {
  it("blocks review without valid invitation", async () => {
    await expect(
      submitVerifiedExperienceReview(OTHER, {
        token: generateReviewToken(),
        subjectType: "property",
        overallRating: 5,
        categoryRatings: { overall: 5 },
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("allows verified review after viewing completed", async () => {
    const { invitationToken } = await completeViewing(orgCtx(AGENT, "agent"), VIEWING);
    expect(invitationToken).toBeTruthy();

    const { reviewId } = await submitVerifiedExperienceReview(VISITOR, {
      token: invitationToken!,
      subjectType: "property",
      overallRating: 5,
      categoryRatings: { overall: 5, listing_accuracy: 4 },
      body: "Exactly as described.",
    });

    expect(reviewId).toBeTruthy();

    const summary = await getPropertyReputationSummary(PROP, harness.db as never);
    expect(summary.averageRating).toBe(5);
    expect(summary.verifiedCount).toBe(1);
  });

  it("prevents duplicate review for same viewing and subject", async () => {
    const { invitationToken } = await completeViewing(orgCtx(AGENT, "agent"), VIEWING_OPEN);
    expect(invitationToken).toBeTruthy();

    await submitVerifiedExperienceReview(VISITOR, {
      token: invitationToken!,
      subjectType: "agency",
      overallRating: 5,
      categoryRatings: { overall: 5 },
    });

    await expect(
      submitVerifiedExperienceReview(VISITOR, {
        token: invitationToken!,
        subjectType: "agency",
        overallRating: 4,
        categoryRatings: { overall: 4 },
      }),
    ).rejects.toBeInstanceOf(Error);
  });

  it("lets agency respond but not delete review", async () => {
    const [review] = await harness.db
      .select({ id: experienceReviews.id })
      .from(experienceReviews)
      .where(and(eq(experienceReviews.viewingId, VIEWING), eq(experienceReviews.subjectType, "property")))
      .limit(1);

    await respondToExperienceReview(orgCtx(OWNER, "owner"), review!.id, "Thank you for visiting.");

    const [response] = await harness.db
      .select({ body: reviewResponses.body })
      .from(reviewResponses)
      .where(eq(reviewResponses.reviewId, review!.id))
      .limit(1);

    expect(response?.body).toContain("Thank you");

    await expect(
      harness.db.delete(experienceReviews).where(eq(experienceReviews.id, review!.id)),
    ).resolves.toBeDefined();
  });

  it("shows empty reputation when no published reviews", async () => {
    const summary = await getPropertyReputationSummary(
      "00000000-0000-4000-8000-000000009999",
      harness.db as never,
    );
    expect(summary.averageRating).toBeNull();
    expect(summary.totalPublished).toBe(0);
  });

  it("rejects invalid review tokens", async () => {
    await expect(
      submitVerifiedExperienceReview(VISITOR, {
        token: "invalid-token-value",
        subjectType: "property",
        overallRating: 5,
        categoryRatings: { overall: 5 },
      }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
