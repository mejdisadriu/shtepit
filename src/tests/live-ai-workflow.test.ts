/**
 * Phase 6b workflow: client → matches → UI cards (live DB, scripting provider).
 *
 *   pnpm verify:ai-workflow
 */
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/db/client";
import { clients, memberships, organizations, propertyClientMatches, schema, users } from "@/lib/db/schema";
import { runAgentTurn } from "@/lib/ai/pipeline";
import type { AIProvider } from "@/lib/ai/provider/types";
import type { ProviderCompletionRequest, ProviderCompletionResult } from "@/lib/ai/types";
import { parseRole } from "@/lib/authz/roles";

const ORG_SLUG = process.env.VERIFY_AI_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

function workflowProvider(clientId: string | undefined): AIProvider {
  let step = 0;
  return {
    id: "workflow-script",
    async completeWithTools(
      request: ProviderCompletionRequest,
    ): Promise<ProviderCompletionResult> {
      void request;
      step += 1;
      if (step === 1) {
        return {
          stopReason: "tool_use",
          toolCalls: [
            { id: "t1", name: "search_clients", input: { query: "a", limit: 5 } },
          ],
        };
      }
      if (step === 2 && clientId) {
        return {
          stopReason: "tool_use",
          toolCalls: [
            {
              id: "t2",
              name: "find_client_matches",
              input: { client_id: clientId, limit: 5 },
            },
          ],
        };
      }
      return {
        stopReason: "end_turn",
        text: "Matches explained from tool output.",
        toolCalls: [],
      };
    },
  };
}

describe.skipIf(!live)("live AI workflow (Phase 6b)", () => {
  it("search_clients → find_client_matches produces property_match_cards in ui", async () => {
    const client = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(client, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const [member] = await db
      .select({ role: memberships.role, userId: memberships.userId })
      .from(memberships)
      .where(eq(memberships.organizationId, org!.id))
      .limit(1);
    const [user] = await db.select().from(users).where(eq(users.id, member!.userId)).limit(1);

    const [clientWithMatches] = await db
      .select({ clientId: propertyClientMatches.clientId })
      .from(propertyClientMatches)
      .where(eq(propertyClientMatches.organizationId, org!.id))
      .limit(1);

    const [anyClient] = await db
      .select({ id: clients.id })
      .from(clients)
      .where(eq(clients.organizationId, org!.id))
      .limit(1);
    expect(anyClient).toBeTruthy();

    const clientIdForMatches = clientWithMatches?.clientId ?? anyClient!.id;
    const expectMatchCards = Boolean(clientWithMatches);

    const result = await runAgentTurn(
      {
        user: {
          id: user!.id,
          name: user!.name,
          email: user!.email,
          emailVerified: user!.emailVerified,
          image: user!.image,
        },
        organization: {
          id: org!.id,
          name: org!.name,
          slug: org!.slug,
          logo: org!.logo,
        },
        role: parseRole(member!.role),
        membershipId: "workflow-test",
      },
      {
        message: "Find client matches and explain the best listing",
        provider: workflowProvider(clientIdForMatches),
      },
    );

    console.log("--- live AI workflow ---");
    console.log(
      JSON.stringify(
        {
          toolTrace: result.status === "success" ? result.toolTrace : result,
          ui: result.status === "success" ? result.ui : null,
        },
        null,
        2,
      ),
    );

    expect(result.status).toBe("success");
    if (result.status !== "success") return;

    expect(result.toolTrace.map((t) => t.name)).toContain("find_client_matches");
    const cardBlock = result.ui.blocks.find((b) => b.type === "property_match_cards");
    if (expectMatchCards) {
      expect(cardBlock).toBeTruthy();
    } else {
      expect(result.toolTrace.some((t) => t.name === "find_client_matches" && t.ok)).toBe(true);
    }
    if (cardBlock?.type === "property_match_cards" && cardBlock.cards.length > 0) {
      expect(cardBlock.cards[0]!.matchScore).toBeGreaterThanOrEqual(0);
      expect(cardBlock.cards[0]!.actions.length).toBeGreaterThan(0);
    }

    await client.end();
  });
});
