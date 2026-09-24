# Phase 17 — Marketplace list view rows

Immobiliare-style **list** rows on `/marketplace?view=list` (grid unchanged).

## Row layout

- Divider-separated rows (`divide-y`), not card stacks
- **~30% photo block:** 4:3 hero, 1/N badge when multiple photos, up to 3 thumb strip (real URLs only), client thumb selection updates hero + badge
- **~70% content:** copper Fraunces price, optional agency; bold title + location subline; two spec rows (core + parking/furnished/amenities); optional description excerpt; outlined pill actions

## Actions

- **View listing** → property detail
- **Ask a question** → dialog with existing `MarketplaceInquiryForm`

## Data

`PublicListingSummary` extended with `furnished`, `parking`, `amenities` for list row spec row 2.

Helpers: `buildListRowPrimarySpecs`, `buildListRowSecondarySpecs` in `src/lib/marketplace/list-row-specs.ts`.
