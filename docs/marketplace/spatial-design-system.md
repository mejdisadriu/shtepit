# Spatial design system (liquid glass)

Futuristic marketplace UI layered on Shtepit.com tokens — scoped to `.marketplace-theme`.

## Primitives (`src/components/marketplace/spatial/`)

| Component | Role |
|-----------|------|
| `LiquidGlassSurface` | Translucent glass panels with sheen |
| `ReactiveField` | Cursor-reactive accent glow on fields |
| `MagneticButton` | Subtle 3D tilt + magnetic shift |
| `PropertyCard3D` | Listing card with parallax + glass layers |
| `InteractiveSearchHero` | Hero search module |
| `GlassMapFrame` | Map chrome + floating marker preview |

## Hooks

- `SpatialLightRoot` (in theme provider) — viewport `--spatial-x/y` + `--spatial-accent` on `.spatial-root`
- `useSpatialAccentField(accent)` — registers active field accent for global light tint
- `usePointerGlow(ref, accent)` — local edge glow + ties into global accent vars
- `useProximityStrength(ref, pad?)` — pre-hover strength for magnetic controls and fields
- `useMagneticTilt(ref, strength?)` — distance-weighted tilt, shine, shadow displacement
- `useCursorLightField` / `CursorLightField` — sky-blue proximity + inertial cursor light (`cursor-light.css`)
- `useReducedMotion` — respects `prefers-reduced-motion`

Cursor light: one shared `pointermove` + rAF loop (`cursor-light-controller.ts`); CSS vars `--cl-x/y`, `--cl-proximity`, `--cl-hover`.

## Field accents (`spatial.css`)

| Field | Color |
|-------|--------|
| Location | `#3B82F6` |
| Property type | `#06B6D4` |
| Price | `#10B981` |
| Surface | `#E85D04` |
| Bedrooms | `#A855F7` |
| Date | `#EC4899` |

Styles: `src/app/(marketplace)/spatial.css`
