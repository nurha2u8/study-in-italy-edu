# T2 — Global Navigation: Research & Decision

**Date:** 2026-12-13 · **Scope:** `src/components/Navigation.tsx` and its shared shell only.
**Sources:** existing `design-redesign/brandmotion-analysis/*` (read first, not repeated here) plus one live check of the store page on 2026-12-13.

Evidence labels follow the existing index: `OBSERVED`, `ADVERTISED`, `INFERRED`, `UNKNOWN`.

---

## 1. What the four references agree on (from existing research + key frames)

| | RIVA | TERRACE | QUIETUDE | SPIRE |
|---|---|---|---|---|
| Frame | `07_5p0s` | `07_5p0s` | `06_4p0s` | `16_14p0s` |
| At `y=0` | Flat, transparent, full width | Transparent over photo | Transparent | Transparent |
| On scroll | Inset frosted **white pill**, ~88% width, `top≈12px`, soft shadow | **Solid white bar**, 1px hairline | Dark frosted pill | Dark pill, ~60% width + top progress hairline |
| Centre links | 4 plain text | 4 plain text | 4 plain text | 4 plain text |
| Right side | 1 solid terracotta pill | Ghost pill + solid pill | 1 glowing pill | Text "Log in" + solid pill |
| Badges / icons in links | None | None | None | None |

All `OBSERVED` in the frames. Shared grammar: **logo · four quiet text links · one solid action (plus at most one quiet secondary)**. No reference uses coloured badges, icon-per-link, gradients or a dark open state on a light page.

## 2. Details that were missing, now checked

| Question | Finding | Label |
|---|---|---|
| Template mobile navigation | Not in the public preview (desktop 1152×720 only); store copy mentions only "navigation" as included. Not purchased or bypassed. | `UNKNOWN` |
| Brandmotion's own mobile header (375px, live) | 64px sticky `<header>`; only logo + one CTA pill + a 40×40 "Open menu" button stay visible; nine desktop links collapse into the menu. | `OBSERVED` |
| Scroll threshold / timing | RIVA morph ≈24px, ≈220–300ms, `cubic-bezier(0.22,1,0.36,1)` | `INFERRED` (existing doc) |

## 3. Problems in the current Study in Italy header

1. Dark `bg-slate-900` announcement bar and dark "More Tools" open state break the daylight-first rule.
2. Five badge colours (emerald, rose, blue, amber, indigo…) plus rainbow icons in the mega menu: decorative, not informative.
3. Gradient orange CTA; white text on `--primary` (#D96B27) is ~3.6:1, below AA for 12px text.
4. Universities — the homepage's primary action (`.impeccable/surfaces/home.md`) — is missing from the mobile tab bar.
5. Mega menu links to `/blog`, which `AGENTS.md` says stays out of navigation.
6. Mega menu uses `role="menu"` without menu keyboard behaviour; drawer has no focus management; no skip link.
7. Decorative gradient line animates under the header on every mount, duplicating `GlobalRouteLoader`.

## 4. Decision for Study in Italy

**Adopt RIVA's daylight morph, TERRACE's surfaces and dual-action, the store's mobile pattern. Reject dark pills (QUIETUDE/SPIRE) and SPIRE's second progress bar (the app already has `GlobalRouteLoader`).**

- **Desktop (≥1024px):** flat ivory bar at the top. After 24px of scroll it becomes an inset white pill (`max-w-80rem`, 10px top gap, hairline + `--shadow-soft`, light blur). Only background, border, shadow, radius and padding change. Under reduced motion it swaps instantly.
- **Links:** four plain text links in journey order: Universities → Course finder → Deadlines → CEnT-S. The set is unchanged from the existing IA, only reordered. A small emerald dot marks the two live-data pages. The active page gets ink text and a 2px terracotta underline that slides between links. Then an **Explore** disclosure.
- **Explore panel:** white, three titled columns with one-tone icons and one-line descriptions, no badges. Footer row: WhatsApp help + Student portal. It works as a disclosure (`aria-expanded`/`aria-controls`) rather than an ARIA menu. It opens on hover only for fine pointers. Escape closes it and returns focus to the button.
- **Actions:** text "Sign in" + one solid pill "Free consultation" on `--primary-text` (#AD4E17, AA with white).
- **Mobile (<1024px):** 60px bar showing the logo, a WhatsApp button (the main contact channel) and a 44×44 menu button. The tab bar gains **Universities** (5 tabs: Universities, Deadlines, CEnT-S, Finder, More) and respects the safe area. The bottom sheet becomes calm grouped rows with focus trap, focus restore and scroll lock.
- **Announcement bar:** warm sand surface with ink text and a terracotta link. It stays CMS-driven.
- **Accessibility:** skip link to `#main-content`, visible focus rings, `aria-current="page"`, and 44px touch targets on mobile.
