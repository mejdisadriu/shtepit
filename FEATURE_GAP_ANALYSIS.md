# Feature gap analysis — Shtepit.com vs immobiliare.it

## Phase 38 — platform administration (addressed)

- Platform admin dashboard with live metrics (`/admin`).
- Listing moderation, suspension, rejection reasons, audit events.
- User and agency administration.
- Moderator report queue (alongside public listing reports on marketplace).
- Stripe-backed promotion orders when configured (webhook activation only).

## Phase 38 — still open

- Automated moderator SLAs, refund UI, user (non-listing) fraud queue, agency promotion ROI.

---

Last updated: December 2025. Based on codebase inspection (`/agent/repos/shtepit`), live product behaviour, and comparison with [immobiliare.it](https://www.immobiliare.it/en/) capabilities.

Classification key: **Done** · **Partial** · **Missing** · **External** (needs third-party API/credentials) · **Data** (needs more live listings or editorial content).

## Summary

| # | Area | Status | Notes |
|---|------|--------|-------|
| 1 | Advanced AI property search | Partial → **Upgrading** | NL sq/en, filters, session; adding per-listing match reasons |
| 2 | Draw-on-map search | Partial → **Upgrading** | Hero polygon + URL filter; map adds polygon mode |
| 3 | Search near places / travel time | Partial | Haversine + curated Kosovo POIs; travel time if `OSRM_BASE_URL` |
| 4 | Market intelligence (public) | Partial → **New** | Agency comparables exist; public `/market` from live listings |
| 5 | Property valuation | Partial → **New** | `/valuation` wizard uses comparable engine + disclaimers |
| 6 | Exclusive marketplace | Missing → **New** | `listing_visibility` + `/exclusive` browse |
| 7 | Promotions / paid visibility | Partial → **Foundation** | Schema + sort boost; payment activation gated |
| 8 | Agency ecosystem | Done | CRM, portal, marketplace settings, performance |
| 9 | Listing management | Done | Draft→published, media, timeline, alerts |
| 10 | New developments | Partial | Developments tables + browse when populated |
| 11 | Property auctions | Partial | UI mode only; no bidding (by design until compliance) |
| 12 | Mortgage & financial tools | Missing → **New** | `/tools/*` calculators |
| 13 | Virtual tours & advanced media | Partial | floorplan/video kinds; embed UI staged |
| 14 | Price history (public) | Partial → **New** | From `property_activities` + snapshots for trends |
| 15 | Saved searches & alerts | Done | Email confirm; geo criteria in JSON |
| 16 | Content / knowledge center | Partial → **New** | `marketplace_articles` + `/guides` |
| 17 | Neighborhood / city discovery | Partial → **New** | `/locations/[city]` hubs |
| 18 | Property comparison | Missing → **New** | `/compare` up to 4 listings |
| 19 | Trust & verification | Partial | Reviews + auth; listing reports added |
| 20 | Admin analytics | Partial | Org performance; platform rollup on `/market` |
| 21 | Internationalization | Done | sq/en UI; EUR; Kosovo cities |
| 22 | Integration quality | Ongoing | ADR 0005 — no fake stats or payments |

## Detailed notes

### 1. Advanced AI property search
- **Done:** `POST /api/marketplace/ai/find`, Claude interpreter, Albanian deterministic parse, session state, clarification intents, real `searchPublicListings`, no invented listings.
- **Gap vs immobiliare:** Explaining *why* each result matches; richer refinement copy.
- **This phase:** `matchReasons` on AI cards from `rank.ts` criteria.

### 2. Draw-on-map
- **Done:** `drawArea` query, point-in-polygon, hero overlay, circle on map browse.
- **Gap:** Polygon draw/edit on map view; multiple saved geo areas in alerts.
- **This phase:** Polygon mode on `MarketplaceMapInner`; save-search prefill includes `drawArea` / radius.

### 3. POI / travel time
- **immobiliare:** Isochrones, commute from workplace.
- **Gap:** Routing provider.
- **Approach:** Curated POI coordinates per municipality; haversine filters; optional OSRM (`OSRM_BASE_URL`) for driving/walking duration — omitted when unset.

### 4. Market intelligence
- **Done (agency):** `getPriceInsight`, org market-intelligence page.
- **Gap:** Public market section, trends, comparisons.
- **Approach:** Aggregates from active marketplace listings; sample size + disclaimers; `marketplace_price_snapshots` on price changes for simple history.

### 5. Valuation
- **Gap:** Consumer wizard.
- **Approach:** Reuse comparables; show range only when `MIN_COMPARABLE_LISTINGS` met; never labelled as certified appraisal.

### 6. Exclusive listings
- **Gap:** Product flag and browse.
- **Approach:** `listing_visibility` = `public` | `exclusive` | `limited`; dedicated `/exclusive`.

### 7. Promotions
- **Gap:** immobiliare Premium/Top/In primo piano.
- **Approach:** Packages table, `promoted_until` / `promotion_kind`; sort boost; `payment_status` must be `paid` before `promoted_until` set (no fake payments).

### 8–9. Agency & listings
- **Done** — see `docs/marketplace/` phases and `(app)/[orgSlug]/*`.

### 10. New developments
- **Gap:** Project entities.
- **Approach:** `property_developments` + units; empty state until agencies publish.

### 11. Auctions
- **Partial** — browse shell only. Real-time bids deferred (ADR 0005 + legal).

### 12. Financial tools
- **New** — mortgage, yield, investment, affordability.

### 13. Media
- **Partial** — storage + kinds; Matterport-style embed hook on `property_media.caption` URL pattern later.

### 14–15. Price history & alerts
- Activity log exists; public timeline + snapshot table. Alerts already email on new matches.

### 16–17. Content & locations
- Articles table for admin seeding; city landing pages with live counts.

### 18. Compare
- Client-side compare list + shareable query.

### 19. Trust
- Reviews implemented; listing report workflow added.

### 20. Analytics
- Org funnel exists; public market dashboard shows platform-wide aggregates (no PII).

### 21. i18n
- Marketplace locale provider; content remains author language.

## Implementation roadmap

Ordered by business value, user impact, dependencies, complexity:

1. **AI match explanations** (low complexity, high UX)
2. **Map polygon + geo saved search** (builds on phase 35)
3. **Public market intelligence** (`/market`, `/locations/*`)
4. **Financial calculators** (`/tools`)
5. **Comparison tool** (`/compare`)
6. **Valuation wizard** (`/valuation`)
7. **Public price history** (listing detail)
8. **Exclusive browse + listing visibility**
9. **Listing reports**
10. **Promotion schema + search ranking** (payment-gated)
11. **Guides CMS table + pages**
12. **POI search** (static Kosovo POI + optional OSRM)
13. **Agency directory** (`/agencies`)
14. **Developments** (schema + empty browse)
15. **Auction bidding** — External/legal, not in this phase
16. **Virtual tour providers** — External integrations later
17. **Platform super-admin** — **Phase 38** (`/admin`, `platform_staff`)

## immobiliare.it reference capabilities (non-exhaustive)

- Natural language & map draw search → **partially matched**
- Market reports & quotazioni → **public market section**
- Valutazioni / estimatore → **valuation wizard**
- Aste → **shell only**
- Annunci premium → **promotion foundation**
- Agenti directory → **agencies page**
- Mutuo calculators → **tools section**
- Zone/neighborhood guides → **location pages + guides**
