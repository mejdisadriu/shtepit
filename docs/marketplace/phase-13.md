# Phase 13 — Marketplace browse structure

Immobiliare-inspired browse layout with NEXA Phase 11/12 styling.

## Sections

1. **Full-width hero** — unified search (q + property type) + live trust stats
2. **Quick actions** — Smart alerts (save-search), For agencies, List with NEXA
3. **Popular searches** — only when ≥3 distinct cities with listings
4. **Latest listings** — 6 newest cards
5. **Search results / all listings** — existing filters + grid

## Data queries

- `getPublicMarketplaceStats()`
- `getPopularMarketplaceLocations({ minCities: 3 })`
- `getLatestPublicListings(6)`
