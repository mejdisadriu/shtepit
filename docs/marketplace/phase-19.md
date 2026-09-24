# Phase 19 — Shtepit.com brand identity

Public marketplace visual system: **orange + black/white**, Geist Sans, color-coded spec badges, refined motion. Scoped to `.marketplace-theme` only.

## Brand

- Wordmark: **Shtepit**.com (orange + black/white)
- Subline: Homes across Kosovo
- Primary orange: `#E85D04` light / `#FF7A1A` dark
- Background: `#FFFFFF` / `#000000`

## Spec badges

See `listing-spec-badge.tsx` and `--badge-*` tokens in `marketplace-theme.css`.

## Motion

- Easing: `--ease-out-expo`, durations 180–600ms
- Scroll reveal: hero subtitle, latest listings, save-search (`MarketplaceScrollReveal`)
- Card peek: 320–420ms, `prefers-reduced-motion` respected

## CRM

Unchanged — evergreen tokens in app `globals.css`.
