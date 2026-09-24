# Phase 14 — Marketplace list view

Grid/list toggle for search results with Immobiliare-inspired row layout (NEXA styling).

## Behavior

- **`view=grid|list`** URL param (default grid), mirrored in **`sessionStorage`** (`nexa-marketplace-results-view`)
- Same **`searchPublicListings`** filters, sort, pagination
- Results toolbar: count, sort, order, Grid/List toggle

## List row

- Thumbnail + optional mini strip (up to 4 photos), `1/N` badge when multiple
- Price, title, location, icon specs (only set fields), description excerpt, agency per org settings
- **View listing** → detail page (no favorites / messaging)

## Components

- `listing-list-row.tsx`
- `results-toolbar.tsx`
- `results-view-session-sync.tsx`
