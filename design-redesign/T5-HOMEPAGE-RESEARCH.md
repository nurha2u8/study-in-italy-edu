# T5 — Homepage editorial refinement: research and decisions

Date: 2026-12-13. Builds on `REFERENCE-ANALYSIS.md`, `brandmotion-analysis/*` (Quietude, Riva, Spire, adaptation guide) and the T3/T4 notes. Only findings those documents do not already record are listed.

## New reference findings

Sources: the section inventories in `brandmotion-analysis/*.md` re-read as page narratives, the Quietude and Spire store copy (live, 2026-12-13), and the evidence frames.

| Finding | Use on `/` | Status |
|---|---|---|
| **Chapter count.** After the hero, Quietude has 6 numbered chapters (`01 WHY` … `06 TICKETS`), Riva 6 (`01` manifesto … `06` booking), Spire 7. None stacks two chapters about the same subject. | Cut the homepage from 11 blocks after the hero to a facts band plus 8 numbered chapters, one subject each. | `OBSERVED` |
| **The tool comes early.** Quietude puts its usable tool in chapter 02 ("Try it now"); Spire shows the app directly after the logo strip. Marketing explanation follows the tool. | Universities (with the hero search) and live deadlines are chapters 01–02; explanation (levels, steps) follows. | `OBSERVED` |
| **Proof sits right before the ask.** Quietude: testimonials → pricing → download CTA. Riva: weather → booking form. | Reviews and FAQ form one chapter immediately before the consultation form, so doubts are answered where the decision is made. | `OBSERVED` |
| **One closing ask, not two.** Each template ends with a single CTA block (Quietude download card, Riva booking card) before the footer. | Remove the dark CTA banner that duplicated the consultation form; the form (with WhatsApp, phone and email) is the single closing ask. | `OBSERVED` |
| **Chapter header.** Numbered kicker + display title on the left, short explanation on the right (Riva `05 WHEN TO GO`, Quietude `03 JOURNEYS`, Terrace `People who live there.`). | One shared chapter header on every homepage section. | `OBSERVED` |

## Problems found on the current homepage

1. **Length.** ~10,000px at 1440px: hero, pulse strip, metric strip, then 9 stacked sections.
2. **Repetition.** Deadline status appeared five times (hero highlight, pulse strip, metric strip, six cards, a tools card). PhD stipend figures appeared twice (scholarship block and pathway cards).
3. **Invented-looking metrics.** Two of four "metrics" were claims, not counts ("Up to 100%", "IELTS 6.0").
4. **Dark island.** The closing banner used `--foreground` as a background directly above a second consultation block.
5. **FAQ mismatch.** The FAQPage JSON-LD came from `src/data/faq.ts`, but the visible FAQ was a different list in `HomeExtras.tsx`, and their IELTS answers contradicted each other.
6. **Unscoped styles.** `HomeExtras` used hard-coded hex colours and `luxury-glass-card` outside the token system.

## Decisions

| # | Chapter | Content | Change |
|---|---|---|---|
| — | Hero | Unchanged (search, next-deadline highlight, CTAs). | — |
| — | Facts band | 4 linked counts: universities, English-taught programmes, rounds open now (of tracked), regional DSU agencies. | Replaces pulse strip + metric strip. |
| 01 | Universities | 4 featured photo cards in one row + 4 more campus links. | Was a 2×2 grid. |
| 02 | Deadlines | 3 most urgent rounds + link to all. | Was 6 cards; tools-grid deadline card removed. |
| 03 | Study levels | Bachelor, Master, PhD cards; PhD card carries the stipend facts. | Moved up; PhD block merged into it. |
| 04 | Six steps | Existing journey component. | Unchanged. |
| 05 | Funding & costs | DSU split card with scholarships and cost-calculator CTAs. | PhD block removed (now in 03). |
| 06 | Student life | 4 lifestyle stories. | Unchanged content. |
| 07 | Tools & guides | 4 tools (CEnT-S, course finder, cost calculator, campus map) + 3 guides. | Was 5 tools + 6 guides. |
| 08 | Students & answers | Reviews card (graduation photo) beside the FAQ. | Merged reviews banner + FAQ. FAQ now renders `HOME_FAQ` (matches JSON-LD) plus four service questions. |
| 09 | Consultation | Existing form with contact options. | Dark banner removed. |

**Statistics.** Every number is computed at render time: `universities.length` (`universities.json`), `allSubjects().length` (same source as `/subjects`), deadline rows classified with `classifyDeadline` (`callsQuery`), `scholarships.json` length and its distinct regions, `guides.length`. No literal counts.

**Images.** Chosen by viewing the files in `design-reference-assets/`: `graduation-success` (graduates walking under a loggia) for the student-success chapter; existing choices kept elsewhere. No new images.

**Phones.** Universities (01) and student-life stories (06) become one swipeable row (scroll-snap, next card peeking) below 640px instead of four stacked cards.

**Homepage defect fixed in a shared component.** `ConsultationForm` (also used on `/consultation`) nested the `<form>` inside the left grid column, leaving the right 1.4fr column empty from 768px up. The form is now the grid's second column; markup only, no validation or submission change.

## Result

| Width | Page height before | After |
|---|---|---|
| 1440 | 10,006px | 7,682px |
| 390 | not measured before | 14,175px (16,317px before the swipe rows) |
