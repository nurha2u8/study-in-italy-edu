# T4 — Deadlines page: research and decisions

Date: 2026-12-13. Builds on `REFERENCE-ANALYSIS.md`, `brandmotion-analysis/*` and `T3-PAGE-HEADER-RESEARCH.md`; only findings those documents do not already record are listed here.

## New reference findings

Sources: captured frames `TERRACE/10_8p0s`, `RIVA/16_14p0s`, `SPIRE/07_5p0s` re-inspected for card and filter anatomy, plus the live Spire store page (2026-12-13).

| Finding | Use on `/deadlines` | Status |
|---|---|---|
| TERRACE listing card: title left and the one decisive figure (price) right-aligned on the same baseline, a muted location line, a hairline, then a small spec row. Status pills are tiny tracked caps, never colour blocks. | Card puts the university left and the decisive date (Closes / Opens) right. Call name and city are muted, then a hairline and an Opens / Closes / Fee row. Status is a small dot + label pill. | `OBSERVED` |
| RIVA segmented pill toggle sits in the section-header row, right of the intro; active option is a filled light pill, inactive is text on the track. | The five statuses plus "All" form one segmented control directly under the header, not a stack of large buttons. | `OBSERVED` |
| SPIRE panel headers carry their count right-aligned in small caps (`SUMMIT STACK · 4 LEFT`); today in the week calendar is the only filled accent chip. | Every status option shows its count; only the active option is filled. Results are sectioned by status with the count in the section header. | `OBSERVED` |
| Brandmotion's own sale banner exposes its countdown as one readable sentence for assistive tech (`2 days, 13 hours, … remaining`). | Countdown text is a plain sentence ("7 days left"), never split digits that read badly. | `OBSERVED` (accessibility tree) |

## Problems confirmed in the current code

1. **Tool below the fold.** The page renders its own H1 hero, a 220px+ image, a sync bar and a dark 3-tile countdown before the filters. At 1440×900 the filters start below the first viewport.
2. **Dark island and slate cards.** `DeadlineCountdownCard` is a `#0B1623` panel with cyan accents; `CallCard` uses slate/cyan utilities outside the token system.
3. **Hydration mismatch (deadlines.tsx:425).** The app has no server-to-client query hand-off (`router.tsx` creates a fresh `QueryClient`, no SSR query integration). The loader fills the server cache, but the client starts empty: `callsSyncMetaQuery` is `undefined` on the first client render, so the source label (`Live intake registry` vs `Registry source`) and the refresh icon's `animate-spin` (client `isFetching` true) differ from the server HTML.
4. **Second mismatch in `CallCard`.** Each card took `new Date()` on the server and again on the client, so the minute digits of its countdown differed (`21` vs `22` observed on the homepage).
5. **Messina countdown discrepancy.** Messina 1st Call closes `2026-12-20` (Rome). `daysLeft()` (canonical, drives the 15-day rule) counts Dhaka calendar days to the Rome date; `deadlineCountdown()` measures time to 23:59:59 Rome. From 00:00 to 05:00 Dhaka every day they disagree: at 2026-12-13T19:00Z the card read "6 days left" next to "7d · 03h · 59m", and the dark panel read "07 Days" while the homepage read "6 days left".

## Decisions

- **Header.** The global `PageVideoHero` (CMS copy, compact) is the only H1. Its child slot carries a 4-cell hairline summary of the whole feed (Accepting applications, Closing within 15 days, Opening soon, Universities tracked) and one "Next to close" line. The old page hero, image, sync bar and dark countdown panel (`DeadlineCountdownCard`, used only here) are removed; source and last-checked time move to the results toolbar.
- **Filters first.** Status segmented control, search and attribute filters sit directly under the header. On phones the status control scrolls horizontally with snap. Below 1024px the six attribute filters open from a "Filters" disclosure with an active count; from 1024px they sit in one row. Active filters show as removable chips. The status filter lives in the URL (`?status=closing_soon`), so refresh and direct links keep it; invalid values fall back to all rounds.
- **One day figure per deadline.** Every "N days left" label uses the canonical `daysLeft()`; the exact cut-off is shown as text ("Closes 20 Dec 2026 · 23:59 Rome time") instead of a second, time-based day count. No timezone or calendar rule changes.
- **Deterministic first render.** The loader returns its snapshot (calls, sync meta, server time). The page seeds both queries with it and renders with the server instant, then switches to the live clock after mount.
- **Cards.** Shared `CallCard` restyled on tokens (`--surface`, `--border-subtle`, status soft/foreground pairs, `--primary-text`) so homepage, university and blog cards match. Same props, links and bookmark behaviour.
