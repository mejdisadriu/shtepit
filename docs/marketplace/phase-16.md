# Phase 16 — Property detail (Immobiliare layout)

NEXA marketplace listing page at `/marketplace/[propertyId]`: gallery-first layout, spec row, sticky contact sidebar on desktop, mobile contact before main content.

## Layout order

1. Breadcrumb `← All listings`
2. **Gallery section** — 70/30 grid when ≥2 photos; single hero or placeholder otherwise; pill row (Photos, Floorplans, Virtual Tour)
3. Title + Fraunces price; location subline with pin (links to `#listing-location` when map exists)
4. Spec row — rooms, m², baths, floor; amenity highlights (lift, balcony, terrace)
5. **Mobile:** contact card + report
6. **Main column:** dividers, updated date, description, features, amenities, map
7. **Desktop:** sticky contact card + report in sidebar

## Interactions

- Gallery tiles open lightbox at the clicked index
- Floorplans, Virtual Tour, Request visit, Price alert, Report listing → Sonner toast **Coming soon**
- Photos pill opens lightbox at first image (disabled when 0 photos)

## Components

- `listing-gallery-section.tsx` — gallery + pills + lightbox
- `listing-coming-soon-control.tsx` — disabled controls + toast
- `listing-section-divider.tsx`
- Updated `listing-detail-header`, `listing-detail-spec-row`, `listing-contact-card`, page

## Data

Unchanged: `getPublicListingById`, inquiry server action, `generateMetadata`.
