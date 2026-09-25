/**
 * Live DB verification for Phase 6a AI tools (uses .env.local DATABASE_URL).
 *
 *   pnpm verify:ai-turn
 */
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/lib/db/client";
import { memberships, organizations, properties, propertyClientMatches, schema, users } from "@/lib/db/schema";
import { runAgentTurn } from "@/lib/ai/pipeline";
import type { AIProvider } from "@/lib/ai/provider/types";
import type { ProviderCompletionRequest, ProviderCompletionResult } from "@/lib/ai/types";
import { parseRole } from "@/lib/authz/roles";

const ORG_SLUG = process.env.VERIFY_AI_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

class ScriptingProvider implements AIProvider {
  readonly id = "scripting";
  private step = 0;

  constructor(private readonly propertyId: string) {}

  async completeWithTools(
    request: ProviderCompletionRequest,
  ): Promise<ProviderCompletionResult> {
    void request;
    this.step += 1;
    if (this.step === 1) {
      return {
        stopReason: "tool_use",
        toolCalls: [
          {
            id: "call_search_clients",
            name: "search_clients",
            input: { query: "sdfsd@hotmail.com", limit: 5 },
          },
        ],
      };
    }
    if (this.step === 2) {
      return {
        stopReason: "tool_use",
        toolCalls: [
          {
            id: "call_search_properties",
            name: "search_properties",
            input: { query: "banes", limit: 5 },
          },
        ],
      };
    }
    if (this.step === 3) {
      return {
        stopReason: "tool_use",
        toolCalls: [
          {
            id: "call_find_property_matches",
            name: "find_property_matches",
            input: { property_id: this.propertyId, limit: 5 },
          },
        ],
      };
    }
    return {
      stopReason: "end_turn",
      text: "Summarized workspace matches from tool output.",
      toolCalls: [],
    };
  }
}

describe.skipIf(!live)("live AI turn (real tools, scoped org data)", () => {
  it("runs search_clients and search_properties against real data", async () => {
    const client = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(client, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const [matchTarget] = await db
      .select({ propertyId: propertyClientMatches.propertyId })
      .from(propertyClientMatches)
      .where(eq(propertyClientMatches.organizationId, org!.id))
      .limit(1);

    let propertyIdForMatches: string;
    if (matchTarget) {
      propertyIdForMatches = matchTarget.propertyId;
    } else {
      const [fallbackProperty] = await db
        .select({ id: properties.id })
        .from(properties)
        .where(eq(properties.organizationId, org!.id))
        .limit(1);
      expect(fallbackProperty).toBeTruthy();
      propertyIdForMatches = fallbackProperty!.id;
    }

    const [member] = await db
      .select({ role: memberships.role, userId: memberships.userId })
      .from(memberships)
      .where(eq(memberships.organizationId, org!.id))
      .limit(1);
    expect(member).toBeTruthy();

    const [user] = await db.select().from(users).where(eq(users.id, member!.userId)).limit(1);
    expect(user).toBeTruthy();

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
        membershipId: "live-test",
      },
      {
        message: "Find properties for saved search client sdfsd@hotmail.com",
        provider: new ScriptingProvider(propertyIdForMatches),
      },
    );

    console.log("--- live AI turn ---");
    console.log(JSON.stringify(result, null, 2));

    expect(result.status).toBe("success");
    if (result.status !== "success") return;

    expect(result.toolTrace.map((t) => t.name)).toEqual([
      "search_clients",
      "search_properties",
      "find_property_matches",
    ]);
    expect(result.toolTrace.every((t) => t.ok)).toBe(true);
    expect(result.evidence.some((e) => e.kind === "confirmed")).toBe(true);

    const matchBlock = result.ui.blocks.find((b) => b.type === "property_match_cards");
    if (matchTarget) {
      expect(matchBlock).toBeTruthy();
    } else {
      expect(result.toolTrace.some((t) => t.name === "find_property_matches" && t.ok)).toBe(true);
    }

    await client.end();
    vi.unstubAllEnvs();
  });
});
