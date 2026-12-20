import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/lib/db/client";
import { marketplaceValuationRequests } from "@/lib/db/schema";
import { getPriceInsight } from "@/lib/market-intelligence/comparables";
import { MIN_COMPARABLE_LISTINGS } from "@/lib/market-intelligence/domain";

const valuationSchema = z.object({
  city: z.string().trim().min(1).max(80),
  neighborhood: z.string().trim().max(80).optional(),
  propertyType: z.string().trim().min(1).max(40),
  transactionType: z.enum(["sale", "rent"]).default("sale"),
  sizeSqm: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  floor: z.coerce.number().int().optional(),
  yearBuilt: z.coerce.number().int().optional(),
  condition: z.string().trim().max(80).optional(),
  price: z.coerce.number().positive().optional(),
  email: z.string().email().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = valuationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const data = parsed.data;
  const insight = await getPriceInsight({
    city: data.city,
    neighborhood: data.neighborhood ?? null,
    propertyType: data.propertyType,
    transactionType: data.transactionType,
    currency: "EUR",
    price: data.price != null ? String(data.price) : null,
  });

  const citySegment = insight.city;
  const sampleSize =
    citySegment && "sampleSize" in citySegment ? citySegment.sampleSize : 0;
  const sufficient = insight.ready && sampleSize >= MIN_COMPARABLE_LISTINGS;

  const db = getDb();
  await db.insert(marketplaceValuationRequests).values({
    email: data.email?.trim() || null,
    city: data.city,
    neighborhood: data.neighborhood ?? null,
    propertyType: data.propertyType,
    transactionType: data.transactionType,
    sizeSqm: data.sizeSqm != null ? String(data.sizeSqm) : null,
    bedrooms: data.bedrooms ?? null,
    bathrooms: data.bathrooms != null ? String(data.bathrooms) : null,
    floor: data.floor ?? null,
    yearBuilt: data.yearBuilt ?? null,
    condition: data.condition ?? null,
    resultJson: sufficient ? insight : { insufficientData: true, insight },
    sampleSize,
  });

  return NextResponse.json({
    sufficient,
    sampleSize,
    insight,
    disclaimer:
      "Indicative estimate from active asking prices on Shtëpit. Not a certified appraisal or bank valuation.",
  });
}