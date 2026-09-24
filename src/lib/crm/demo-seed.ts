import "server-only";

import { count } from "drizzle-orm";

import type { OrgContext } from "@/lib/authz/guards";
import { env } from "@/lib/config/env";
import { createClient } from "@/lib/crm/mutations/clients";
import { clients } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError } from "@/lib/errors";

/** Demo seed runs only when NEXA_DEMO_MODE is enabled in the environment. */
export function isDemoModeEnabled(): boolean {
  return env().NEXA_DEMO_MODE === true;
}

export async function seedDemoClients(context: OrgContext): Promise<{ created: number }> {
  if (!isDemoModeEnabled()) {
    throw new ForbiddenError(
      "Demo data is disabled. Set NEXA_DEMO_MODE=true in .env.local to enable it locally.",
    );
  }

  const existing = await withOrgContext(context.organization.id, async (tx) => {
    const [row] = await tx.select({ value: count() }).from(clients);
    return row?.value ?? 0;
  });

  if (existing > 0) {
    throw new ForbiddenError(
      "This organization already has clients. Demo seed refuses to run on non-empty data.",
    );
  }

  const samples = [
    {
      name: "Elira Krasniqi",
      email: "elira.demo@example.com",
      phone: "+383 44 100 200",
      preferredLanguage: "sq" as const,
      budgetMin: "180000",
      budgetMax: "260000",
      preferredLocations: ["Pristina", "Fushë Kosovë"],
      propertyTypes: ["apartment" as const, "house" as const],
      bedroomsMin: 2,
      bedroomsMax: 3,
      requirements: "Quiet street, parking required, move within 4 months.",
      urgency: "high" as const,
      stage: "new" as const,
      source: "portal" as const,
      assignedAgentId: context.user.id,
    },
    {
      name: "Jon Berisha",
      email: "jon.demo@example.com",
      phone: "+383 45 555 121",
      preferredLanguage: "en" as const,
      budgetMin: "120000",
      budgetMax: "150000",
      preferredLocations: ["Peja"],
      propertyTypes: ["apartment" as const],
      bedroomsMin: 2,
      bedroomsMax: 2,
      requirements: "Ground floor or elevator.",
      urgency: "medium" as const,
      stage: "contacted" as const,
      source: "referral" as const,
      assignedAgentId: context.user.id,
    },
    {
      name: "Mira Gashi",
      email: "mira.demo@example.com",
      preferredLanguage: "sq" as const,
      budgetMin: "300000",
      budgetMax: "450000",
      preferredLocations: ["Pristina"],
      propertyTypes: ["villa" as const],
      bedroomsMin: 4,
      bedroomsMax: 5,
      requirements: "Garden and garage.",
      urgency: "low" as const,
      stage: "qualified" as const,
      source: "website" as const,
      assignedAgentId: null,
    },
    {
      name: "Arben Hoxha",
      email: "arben.demo@example.com",
      preferredLanguage: "en" as const,
      budgetMin: "90000",
      budgetMax: "110000",
      preferredLocations: ["Gjakova"],
      propertyTypes: ["apartment" as const],
      bedroomsMin: 1,
      bedroomsMax: 2,
      requirements: "Investment rental.",
      urgency: "medium" as const,
      stage: "active" as const,
      source: "walk_in" as const,
      assignedAgentId: context.user.id,
    },
  ];

  for (const sample of samples) {
    await createClient(context, {
      ...sample,
      budgetCurrency: "EUR",
      propertyTypes: sample.propertyTypes,
      phone: sample.phone ?? null,
      requirements: sample.requirements,
      source: sample.source,
      desiredTransactionType: "sale",
      whatsappPhone: null,
      whatsappConsent: false,
    });
  }

  return { created: samples.length };
}
