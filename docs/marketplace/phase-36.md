# Phase 36 — Marketplace ecosystem expansion

## Homepage (browse home mode)

When no advanced filters/geo are active, `/` shows:

- Quick actions rail
- Popular destination grid (≥3 cities)
- Featured homes (highest priced with photos)
- Recently published (6)
- Participating agencies
- Buying tools (mortgage + €/m² calculators — indicative only)

Full results grid remains in `#listings`.

## Search

URL-backed filters now include: `minSizeSqm`, `maxSizeSqm`, `furnished`, `amenities`, `agencySlug`, sort `pricePerSqm`.

## Agencies

- `/agencies` — directory
- `/agencies/[slug]` — public storefront + listings

## Listing detail

- Similar properties (city, type, ±30% price)
- Recently viewed tracker (`localStorage`)