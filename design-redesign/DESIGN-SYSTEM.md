# Euro-Bangla Design System - Phase 01

## 1. Design Direction
A premium, editorial Study-in-Italy platform. Combines **Riva's** cinematic storytelling, **Quietude's** spacious calm, **Terrace's** photography-led layouts, and **Spire's** structured information design.

## 2. Color Tokens (Verified & Proposed)
| Token | Hex | Name | Use Case |
|-------|-----|------|----------|
| `--bg-ivory` | `#FAF9F6` | Ivory | Primary canvas background (Daylight-oriented). |
| `--surface-white` | `#FFFFFF` | White | Card surfaces, modals, popovers. |
| `--accent-terracotta`| `#D96B27` | Terracotta | Primary action color, editorial accents, brand primary. |
| `--accent-emerald` | `#10B981` | Emerald | Success status, "Open" indicators, secondary brand. |
| `--accent-gold` | `#C89B3C` | Gold | Premium highlights, scholarships, badges. |
| `--text-slate` | `#111827` | Dark Slate | Primary headings and body text (High contrast). |
| `--text-muted` | `#4B5563` | Muted Slate | Secondary information, captions, labels. |
| `--border-light` | `rgba(17, 24, 39, 0.08)` | Border | Subtle separation between surfaces. |

## 3. Typography Scale
- **Display (Headings)**: Plus Jakarta Sans
  - `h1`: 4.75rem (76px) on lg+, 2.65rem (42px) on mobile. Tracking -0.045em.
  - `h2`: 3rem (48px) on lg+, 2rem (32px) on mobile.
  - `h3`: 1.5rem (24px).
- **Sans (Body/UI)**: Inter
  - `body-large`: 1.125rem (18px), Leading 1.6.
  - `body`: 1rem (16px), Leading 1.5.
  - `label/small`: 0.75rem (12px), Tracking 0.05em.

## 4. Layout & Spacing
- **Base Unit**: 4px.
- **Section Gaps**: 64px, 80px, 96px, 120px (Generous whitespace from Quietude).
- **Gutter**: 12px, 16px, 24px, 32px.
- **Corner Radius**: `0.9rem` (14.4px) for cards and major UI surfaces. `9999px` for pills/buttons.
- **Container Max-Width**: 1280px (`max-w-7xl`).

## 5. Visual Components

### Buttons
- **Primary**: Terracotta gradient (`#e07430` to `#D96B27`), White text, subtle inner glow.
- **Secondary**: White surface, subtle border, radial accent glow (`#D96B27` at 8% opacity).
- **States**: 1px translateY + brightness(1.04) on hover.

### Cards (Terrace/Spire Hybrid)
- **Luxury Card**: White/Ivory gradient BG, subtle 1px border, shadow-soft.
- **Photo Card**: Full-bleed image top, content bottom with generous padding.
- **Status Badge**: Pill shape, color background (10-20% opacity) + color text + icon.

### Form Controls
- **Input**: 48px height, 16px radius, light border, focus ring terracotta (20% opacity).
- **Select**: Custom chevron, consistent with inputs.

## 6. Image Treatment
- **Aspect Ratios**: 16:9 (Hero), 4:3 (Cards), 1:1 (Avatars/Icons).
- **Gradients**: Riva-style linear gradient (Left-to-right, 95% opacity to transparent) for text overlays.
- **Filters**: Subaly subtle grain or desaturation for background imagery to ensure text contrast.

## 7. Responsiveness
- **360-430px**: Single column, full-width actions, bottom tab bar navigation.
- **768px**: 2-column grids, sidebar filters become hidden/collapsible.
- **1024px+**: 3-4 column grids, mega menu active, sticky section headers.
