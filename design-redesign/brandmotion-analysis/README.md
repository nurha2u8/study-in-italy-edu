# Brandmotion Reference Forensic Analysis — Index

**Date Inspected:** 2026-12-12  
**Mode:** Research-Only (no application code modified)  
**Tooling Used:** REA MCP (`list_browser_targets`, `inspect_web_page`, `capture_web_screenshot`, `capture_browser_scenario`) + Headless Chrome `159.0.8154.6` via CDP 1.3.

---

## 1. What Was Inspected

Four Brandmotion website template references were inspected live in Chromium across four responsive store viewports (`1440×900`, `1024×768`, `768×1024`, `390×844`) plus dense timestamped frame extraction across each template's complete `18.5s` (`1152×720`) public preview walkthrough video:

| Reference | Store URL | Primary Visual Direction | Evidence Collected | Document |
|---|---|---|---|---|
| **RIVA** — Slow-Travel Town Guide | `https://brandmotion.dev/store/riva-travel-guide` | Daylight Mediterranean editorial (warm cream, deep teal, terracotta) | 4 responsive store captures + 19 timestamped keyframes (`0.0s`–`17.5s`) | [RIVA-TRAVEL-GUIDE.md](./RIVA-TRAVEL-GUIDE.md) |
| **QUIETUDE** — Meditation & Focus | `https://brandmotion.dev/store/quietude-meditation` | Calm nocturnal wellness (midnight navy, dawn blush, serif) | 4 responsive store captures + 19 timestamped keyframes (`0.0s`–`17.5s`) | [QUIETUDE-MEDITATION.md](./QUIETUDE-MEDITATION.md) |
| **TERRACE** — Modern Villa Real Estate | `https://brandmotion.dev/store/terrace-realty` | Daylight architectural real estate (alabaster, coral rose, dark calculator island) | 4 responsive store captures + 19 timestamped keyframes (`0.0s`–`17.5s`) | [TERRACE-REALTY.md](./TERRACE-REALTY.md) |
| **SPIRE** — Deep-Work Productivity | `https://brandmotion.dev/store/spire-productivity` | High-contrast dark SaaS with live CSS app workspaces | 4 responsive store captures + 19 timestamped keyframes (`0.0s`–`17.5s`) | [SPIRE-PRODUCTIVITY.md](./SPIRE-PRODUCTIVITY.md) |

> **Evidence Classification Key (used across all documents):**
> - `OBSERVED` — Directly confirmed by live browser DOM/CSS inspection of the Brandmotion store page or visually confirmed in the captured `1152×720` preview-video keyframes.
> - `ADVERTISED` — Explicitly described by Brandmotion on the store product page ("Under the hood" / "What a visitor can do"), not directly exercised in an ungated live template.
> - `INFERRED` — Proposed technical implementation explanation or behavioral deduction, not directly verified in source.
> - `UNKNOWN` — Cannot be determined from available public evidence (gated behind paid $14.99 checkout; never purchased or bypassed).
>
> **Store Page vs. Template Separation:** Responsive viewport captures (`1440×900`, `1024×768`, `768×1024`, `390×844`) measure the **Brandmotion store listing page** (`OBSERVED`), **not** the template's internal mobile layout (`UNKNOWN`, since the public walkthrough video renders `1152×720` desktop only).

---

## 2. Directory & Evidence Layout

```text
design-redesign/brandmotion-analysis/
├─ README.md                         # This index
├─ RIVA-TRAVEL-GUIDE.md              # Full 19-section forensic analysis of RIVA
├─ QUIETUDE-MEDITATION.md            # Full 19-section forensic analysis of QUIETUDE
├─ TERRACE-REALTY.md                 # Full 19-section forensic analysis of TERRACE
├─ SPIRE-PRODUCTIVITY.md             # Full 19-section forensic analysis of SPIRE
├─ STUDY-IN-ITALY-ADAPTATION.md      # Selective adaptation matrix & rules for Study in Italy
└─ evidence/
   ├─ RIVA/
   │  ├─ store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg
   │  └─ frames/ (01_0p0s.jpg … 19_17p5s.jpg)
   ├─ QUIETUDE/
   │  ├─ store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg
   │  └─ frames/ (01_0p0s.jpg … 19_17p5s.jpg)
   ├─ TERRACE/
   │  ├─ store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg
   │  └─ frames/ (01_0p0s.jpg … 19_17p5s.jpg)
   └─ SPIRE/
      ├─ store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg
      └─ frames/ (01_0p0s.jpg … 19_17p5s.jpg)
```

Total optimized evidence images: **92 JPEGs** (16 responsive store captures + 76 timestamped video keyframes).

---

## 3. Which Document to Read Before Implementing Each Feature

| Feature / Page to Implement | Read First | Read Second |
|---|---|---|
| **T02 Homepage Redesign** (Hero, search bar, compact deadline highlight, KPI strip) | [STUDY-IN-ITALY-ADAPTATION.md](./STUDY-IN-ITALY-ADAPTATION.md) | [TERRACE-REALTY.md](./TERRACE-REALTY.md) + [SPIRE-PRODUCTIVITY.md](./SPIRE-PRODUCTIVITY.md) + [RIVA-TRAVEL-GUIDE.md](./RIVA-TRAVEL-GUIDE.md) |
| **Global Route Loader & Transitions** | [STUDY-IN-ITALY-ADAPTATION.md](./STUDY-IN-ITALY-ADAPTATION.md) | [QUIETUDE-MEDITATION.md](./QUIETUDE-MEDITATION.md) + [RIVA-TRAVEL-GUIDE.md](./RIVA-TRAVEL-GUIDE.md) |
| **University Discovery (`/universities`) & Cards** | [TERRACE-REALTY.md](./TERRACE-REALTY.md) | [QUIETUDE-MEDITATION.md](./QUIETUDE-MEDITATION.md) |
| **Deadlines Page & 12-Month Intake Strip (`/deadlines`)** | [RIVA-TRAVEL-GUIDE.md](./RIVA-TRAVEL-GUIDE.md) | [SPIRE-PRODUCTIVITY.md](./SPIRE-PRODUCTIVITY.md) |
| **Cost Calculator (`/cost-calculator`) & Scholarships (`/scholarships`)** | [TERRACE-REALTY.md](./TERRACE-REALTY.md) | [STUDY-IN-ITALY-ADAPTATION.md](./STUDY-IN-ITALY-ADAPTATION.md) |
| **Interactive Italy Map (`/map`), Cities & Guides (`/cities`, `/guides`)** | [RIVA-TRAVEL-GUIDE.md](./RIVA-TRAVEL-GUIDE.md) | [STUDY-IN-ITALY-ADAPTATION.md](./STUDY-IN-ITALY-ADAPTATION.md) |
| **Student Portal (`/student`), CEnT-S (`/cents-seat-tracker`) & Admin (`/admin`)** | [SPIRE-PRODUCTIVITY.md](./SPIRE-PRODUCTIVITY.md) | [QUIETUDE-MEDITATION.md](./QUIETUDE-MEDITATION.md) |
| **Consultation & Eligibility Forms (`/consultation`, `/eligibility`)** | [TERRACE-REALTY.md](./TERRACE-REALTY.md) | [RIVA-TRAVEL-GUIDE.md](./RIVA-TRAVEL-GUIDE.md) |
