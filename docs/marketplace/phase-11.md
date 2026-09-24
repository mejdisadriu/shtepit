# Phase 11 — Public marketplace redesign

Premium public browse and listing detail pages scoped to `(marketplace)` routes. CRM dashboard tokens unchanged.

## Design

- **Typography:** Fraunces (display) + Geist Sans (UI)
- **Palette:** Warm stone surfaces, umber/copper accent (`marketplace-theme.css`)
- **Browse:** Hero, sale/rent chips, filters dialog, listing cards, email alert section
- **Detail:** Gallery lightbox, spec strip, prose description, amenity tags, OSM embed, agency + inquiry

## Verify locally

```bash
pnpm dev
# http://localhost:3000/marketplace
```

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
