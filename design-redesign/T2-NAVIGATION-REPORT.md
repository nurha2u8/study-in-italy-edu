# T2 — Global Navigation & Shared Interface: Implementation Report

**Date:** 2026-12-13 · **Branch:** `recovery/local-sync-2026-12-12` (base `f8d01d6`) · **Not pushed or deployed.**
**Research and decision:** [T2-NAVIGATION-RESEARCH.md](./T2-NAVIGATION-RESEARCH.md)

## Workspace check

Session attached to the main project (`C:\Users\Asus\Music\study-in-italy-edu`, not a worktree), branch `recovery/local-sync-2026-12-12`, HEAD `f8d01d6`. Commits `ff5d174` and `f8d01d6` and the uncommitted T1 change in `src/styles.css` are untouched. So are the WACRM spec edits and the untracked `.impeccable/`, `PRODUCT.md` and `supabase/.temp/`. Nothing was staged, reset or cleaned.

## Files changed

| File | Change |
|---|---|
| `src/components/Navigation.tsx` | Rewritten: header, Explore panel, mobile sheet, mobile tab bar, announcement bar, skip link |
| `src/lib/navigation.ts` | **New.** Shared link config + `isActivePath()` (single source for desktop, sheet and tabs) |
| `src/lib/navigation.test.ts` | **New.** 8 tests: every link resolves to a route file or guide slug, no `/blog`, no duplicates, active-path matching |
| `src/routes/__root.tsx` | `id="main-content" tabIndex={-1}` on both `<main>` elements (skip-link target). No other change |
| `design-redesign/T2-NAVIGATION-RESEARCH.md` | **New.** Research gaps + decision |

No backend, data, schema, server function, Supabase or WACRM file was touched. `NavigationConfig` props and the CMS announcement/WhatsApp contracts are unchanged.

## What changed for users

- **Desktop:** a flat ivory bar at the top that settles into a floating white pill after 24px of scroll (RIVA). There are four plain links (Universities, Course finder, Deadlines, CEnT-S seats), with a small emerald dot on the two live-data pages, plus **Explore**. The active page gets a terracotta underline that slides between links. On the right: "Sign in" + one solid "Free consultation" pill.
- **1024–1279px:** the old header hid every navigation link at this width (links were `xl:` only, menu button `lg:hidden`). All links are now visible and fit with no overflow.
- **Explore panel:** daylight white, 3 titled groups (Plan & apply / Fund your studies / Explore Italy), one-tone icons, no badges. Footer row: WhatsApp helpline + Student portal. The old dark open state, pulse dot and coloured badges are gone.
- **Mobile:** 60px bar with logo, a WhatsApp button and a 44px menu button. The tab bar now starts with **Universities**, the homepage's primary action, which was missing before. The bottom sheet uses calm grouped rows, with Free consultation and WhatsApp CTAs.
- **Announcement bar:** warm sand instead of slate-900. Still CMS-driven.
- Removed: the decorative gradient line under the header (the route loader already shows progress) and the `/blog` link (`AGENTS.md`: blog stays out of navigation).

## Accessibility

- A skip link goes to `#main-content`. All controls show focus rings using `--focus-ring`, and `aria-current="page"` is set on active links.
- **Explore** is a disclosure (`aria-expanded`, `aria-controls` while open), not a misused `role="menu"`. It opens on hover only for fine pointers. Escape closes it and returns focus to the button, and moving focus outside also closes it.
- **Mobile sheet:** `role="dialog"` with `aria-modal`. Focus moves to Close on open and Tab is trapped inside. Escape closes it and focus returns to the opener. Page scroll is locked while open.
- **Contrast:** CTA fill uses `--primary-text` (#AD4E17, AA with white); the old fill was #D96B27, about 3.6:1. The WhatsApp CTA in the sheet uses #047857 rather than the light brand green.
- **Motion:** only colour, shadow, radius, padding and transform transitions. CSS uses `motion-reduce:transition-none`, and Motion animations follow the existing `MotionConfig reducedMotion="user"`.

## Verification

| Check | Result |
|---|---|
| `src/lib/navigation.test.ts` | 8/8 pass |
| Full suite (`npm test`) | 52 files passed, 1 skipped · 505 tests passed, 2 skipped |
| `tsc --noEmit` (changed files) | No errors |
| ESLint (changed files) | Clean |
| `vite build` | Succeeds (client + SSR) |
| Browser 1440×900 | Flat → pill: header 65px in both states (no layout shift), pill 1280px wide, 10px inset, `--shadow-soft`. Explore keyboard: Enter opens, Tab enters the panel, Escape closes and refocuses the trigger |
| Browser 1024×768 | All links visible, active underline on `/deadlines`, no horizontal overflow |
| Browser 768×1024 | Mobile pattern, no overflow |
| Browser 390×844 / 360×780 | Tab bar 59px, 5×78px targets; header buttons 44×44. Sheet: dialog, focus to Close, Tab trap, Escape restores focus to "More", scroll unlocked. Sheet CTAs fit without wrapping. No overlap with the cookie banner or bot launcher |
| Console | No errors from Navigation. Errors seen before this change and unrelated to it: hydration mismatches in `deadlines.tsx`/`CallCard` countdown text, and 503s from local API calls |

## Limitations and notes

- Template mobile navigation from Brandmotion is still `UNKNOWN` (it is gated). The mobile design follows Brandmotion's own observed store header and the existing bottom-sheet pattern instead.
- Reduced motion was checked in the code only; the browser pane cannot emulate `prefers-reduced-motion`.
- `src/components/MobileMoreMenu.tsx` is not imported anywhere (dead before T2). It was left untouched because it is outside T2 scope.
- `src/components/Footer.tsx` still links to `/blog` (lines 130 and 145), which conflicts with the same `AGENTS.md` rule. The footer was left unchanged because it belongs to T02H.
- The changes are uncommitted, as requested.
