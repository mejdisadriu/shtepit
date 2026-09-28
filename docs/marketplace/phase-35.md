# Phase 35 — Hero “Draw on map” → map search

Connects the hero **Draw on map** control to the Phase 34 Leaflet map (replacing the placeholder polygon dialog).

## Behavior

- Hero button reads current hero filter fields (`q`, price, property type) and active browse filters from the page query (e.g. `transactionType`).
- Navigates to `/marketplace?…&view=map&mapDraw=1#listings`.
- Map view opens with **draw circle** mode enabled; `mapDraw` is removed from the URL after mount.
- Geo radius params from a prior search are cleared when entering from the hero.

## Code

- `lib/marketplace/map-browse-nav.ts` — merge hero form + href builder
- `interactive-search-hero.tsx` — client navigation (no dialog)
- `marketplace-map-inner.tsx` — consumes `mapDraw=1`
