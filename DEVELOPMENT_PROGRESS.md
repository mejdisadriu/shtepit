# Development progress — advanced marketplace expansion

## Phase 1 (current branch `cursor/advanced-marketplace-gap-5373`)

- Added `FEATURE_GAP_ANALYSIS.md` (immobiliare.it gap + roadmap).
- Database migration `0020_marketplace_expansion.sql`: listing visibility, promotions, price snapshots, articles, developments, reports, valuations.
- **AI search:** per-listing `matchReasons` on finder cards.
- **Map:** polygon draw mode on browse map; geo fields in saved-search prefill.
- **Public market:** `/market`, `/locations/[city]` with live aggregates and disclaimers.
- **Tools:** `/tools` mortgage, rental yield, investment, affordability calculators.
- **Compare:** `/compare` for up to 4 listings.
- **Valuation:** `/valuation` multi-step wizard (indicative only).
- **Exclusive:** `/exclusive` browse.
- **Agencies:** `/agencies` directory.
- **Guides:** `/guides` from `marketplace_articles`.
- **Trust:** listing report form + API.
- **Listing detail:** public price history timeline when data exists.
- **POI:** `/near` search using curated Kosovo POIs + optional OSRM travel time.

## Next phases (planned)

- Payment provider for promotion packages (Stripe/etc.).
- Agency workspace: promotion purchase UI.
- Auction module with legal review.
- Virtual tour provider embeds.
- Platform admin role + `/admin/analytics`.
- Rich neighborhood CMS pages.
- Instant alert webhooks (today: email on match).