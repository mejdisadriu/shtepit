# Phase 18 — Immobiliare-style marketplace visual system

Replaces Phase 11/12 copper/stone/Fraunces with Immobiliare-inspired **blue / red / cool gray**, scoped to `.marketplace-theme` only.

## Colors (light / dark)

| Token | Light | Dark |
|-------|-------|------|
| Brand blue | `#0074E0` | `#4DA3FF` |
| Brand hover | `#0066CC` | `#73B7FF` |
| Accent red (save / notify) | `#E30613` | `#FF4D5A` |
| Page bg | `#F5F6F8` | `#0D1117` |
| Surface | `#FFFFFF` | `#161B22` |

## Typography

Geist Sans only — `--font-display` aliases to `--font-geist-sans` inside the marketplace theme. Fraunces removed from marketplace layout.

## Red CTAs

- Save search submit (`save-search-form`)
- Empty results notify banner (`empty-notify-cta`)

All other primary actions remain **brand blue** via existing `text-brand` / `bg-brand` utilities.

## CRM

Internal app routes do not use `.marketplace-theme`; evergreen tokens unchanged in `globals.css` `:root`.
