import { integrationStatus } from "@/lib/config/integrations";
import { searchPublicListingsForMap } from "@/lib/marketplace/queries";
import {
  marketplaceListQuerySchema,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";

function parseMapQuery(searchParams: URLSearchParams): MarketplaceListQuery {
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = marketplaceListQuerySchema.safeParse(raw);
  return parsed.success ? parsed.data : marketplaceListQuerySchema.parse({});
}

export async function GET(request: Request): Promise<Response> {
  if (!integrationStatus("database").configured) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  try {
    const url = new URL(request.url);
    const query = parseMapQuery(url.searchParams);
    const result = await searchPublicListingsForMap(query);
    return Response.json(result);
  } catch (error) {
    console.error("[marketplace/map-listings]", error);
    return Response.json({ error: "map_listings_failed" }, { status: 500 });
  }
}
