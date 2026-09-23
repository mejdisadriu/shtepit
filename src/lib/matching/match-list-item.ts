import type { MatchExplanation } from "@/lib/matching/engine";

/** Shared shape for match lists — safe to import from client components. */
export type MatchListItem = {
  id: string;
  score: number;
  hardPass: boolean;
  algorithmVersion: string;
  explanation: MatchExplanation;
  semanticStatus: string;
  computedAt: Date;
  client: {
    id: string;
    name: string;
    stage: string;
    assignedAgentName: string | null;
  };
  property: {
    id: string;
    title: string;
    status: string;
    city: string | null;
    price: string | null;
    currency: string;
  };
};
