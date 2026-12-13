# T10 — University discovery research

Scope: `/universities` (directory), `/finder` (Course Finder), `/subjects`, `/map`.
Builds on the Brandmotion notes (`design-redesign/brandmotion-analysis/`), `T00-DESIGN-BASELINE.md` and `TASK-05-UNIVERSITY-DIRECTORY-REPORT.md`; those are not repeated here.
References inspected on 2026-12-13 with the built-in browser.

## 1. Observed reference patterns

| Reference | What was actually seen |
|---|---|
| Universitaly — `universitaly.org/en/cerca-corsi` | One search field plus ~15 subject-area toggle chips on a photo header. Submitting shows a "FILTERING BY:" line listing the area and the quoted keyword, a University/AFAM split and a Sort control (Random, A–Z, Z–A). Combining an area with "data science" returned "Your search returned no results", with no hint which filter to drop. |
| Study in Italy (MAECI) — `studyinitaly.esteri.it/Static/TrovaIlTuoCorso/` | No search interface. A text page explaining that course search lives on Universitaly and what that portal provides. The official route is a hand-off to the authoritative source. |
| Studyportals — `studyportals.com/for-students/` and `mastersportal.com/search/master/italy` | Level is the first split (separate Bachelor/Master/PhD portals). The results page puts the count in the heading ("1.2k Master's degrees in Italy"), then Programmes / Universities / Scholarships tabs. Desktop: left rail with "Selected filters" chips, "Clear all", and per-option counts ("Law 25", "Engineering & Technology 212"). Mobile (375px): one "Filters" button with an active-count badge beside the sort control, and full-width result cards (university and city first, programme title in bold, level tags). Paid "Featured" cards are mixed into results. |
| UCAS — `ucas.com/explore/search/courses` | Not inspectable: the site served a bot-check page (HTTP 403). It was not bypassed and nothing from UCAS is used. |
| FEB Abroad (Ghent) — `febabroad.ugent.be/manual` | Documented list/map model: a "Map" button above the list and "List" to return; "the map shows the same results as your filters". The count updates as you filter; "Clear filters" starts over. Clicking a pin shows the partner and its offers. Pins in the same city are spread so each can be clicked. A note says that if tiles stay grey but pins show, the network is blocking map images and the information is still correct. |

## 2. Audit of the current pages (before)

- **Four isolated pages.** Nothing shows that the directory, Course Finder, Subjects and map belong together, and filters do not carry across. Only `/subjects` reads URL parameters.
- **`/universities`:**
  - The Engineering/Business/Medicine pills use loose regular expressions, so `/ai/` matches "sust**ai**nability".
  - Filter state is not in the URL.
- **`/finder`:**
  - Results come only from a rate-limited server match of up to 12, so there is no real result count and no way to narrow or reset.
  - It shows a PhD stipend claim and an "AI matching in progress" progress bar animation.
- **`/subjects`:**
  - The page is an alphabetical wall of 755 cards.
  - Its copy promises "100% DSU scholarship coverage" and salaries.
  - University chips are `span role="button"`.
  - The subject classifier matches short terms as substrings, so "Environmental Sustainability" falls under AI & robotics. The modal inherits the same error.
- **`/map`:**
  - Every DSU agency is labelled "100% Tuition Waiver + Annual Grant", and every popup says "DSU Scholarship Eligible (€0 Tuition)". Neither claim comes from the data.
  - The image fallback loads Unsplash.
  - The popup links to `/blog/$slug` while the directory links to `/universities/$slug`.
  - Auto-fit is hard-coded to `< 47` results.
  - The list and the map are not linked.
- **Data facts (`src/data/universities.json`):**
  - 47 universities in 18 regions and 40 cities.
  - Every record has its own `lat`/`lng`, and no two share coordinates.
  - 1,122 programme listings: 137 Bachelor's, 679 Master's, 306 PhD.
  - For 39 universities the programme list is marked as checked on the official portal.
  - Data that does not exist: course language per programme, tuition, rankings, duration, intake dates.

## 3. Design decisions

1. **One suite, four jobs.** A shared "Explore" switcher (Universities · Courses · Subjects · Map) sits at the top of every discovery page, with the current page marked. Each page keeps one job:
   - the directory picks a university;
   - Course Finder narrows programmes;
   - Subjects maps study areas;
   - the map relates universities to cities.
2. **Filters only where the data supports them.**
   - Course Finder: keyword, level, subject area, region, city, and "programme list checked on official portal".
   - Directory: keeps its existing fee, language-proof and sort filters; the regex pills are replaced with a part-of-Italy filter and the same subject-area classifier.
   - No language, tuition, ranking or deadline filters: there is no per-programme data for them.
3. **Counts are honest and visible** (Studyportals). The count sits in the results heading ("214 courses at 31 universities"). Each option shows how many results it would give with the other active filters applied.
4. **Selected filters are always visible and removable** (Studyportals, Universitaly). Removable chips sit above the results, with a single "Clear all". Empty states name the active filters and offer a one-click reset, avoiding Universitaly's silent dead end.
5. **Shareable URL state** on all four pages, so a filtered view can be bookmarked or sent (FEB Abroad).
6. **Mobile filters.**
   - Course Finder and the directory: a "Filters" disclosure button with an active-count badge, opening an inline panel, so no modal focus trap is needed.
   - The search field stays full width and 16px, so iOS does not zoom.
7. **Map and list show the same set** (FEB Abroad).
   - Desktop: the list and the map sit side by side, and selecting either one highlights the other.
   - Mobile: a List / Map segmented switch, so the map never captures page scrolling.
   - Popups carry only facts (name, city, region, programme counts) and link to the university page.
   - Any university without valid coordinates is listed under "Not on the map". This section is empty today but the case is tested.
   - Directory → map keeps the same set: the part of Italy, region, city, subject area and search are passed as filters. When fee, English-proof or saved filters are on (the map has no equivalent), the exact list of universities is passed instead and shown as a removable "N from your directory filters" chip.
8. **Subjects as an index of study areas**, not a card wall. There are 16 areas derived from the existing classifier, now fixed to match short terms as whole words and to prefer the longest matching term ("Bioinformatics" → biomedical, not computer science). Each area shows distinct titles, listings and universities, all computed from the data. Choosing an area opens its programme titles grouped by level; each title leads into Course Finder pre-filtered ("Find matching courses", not a promised number, because Course Finder search also matches longer titles), and each university to its page.
9. **Course Finder points to the authority** (Study in Italy hands off to Universitaly). Every course links to the university page and to the university's official programme list, and states whether that list was checked. The existing AI matcher stays as a secondary "Describe what you want" tool, keeping its server contract, rate limit and admin verification overrides.
10. **Visual system.**
    - Daylight tokens, a quiet surface, terracotta only for the active state and primary actions, and type-led rows instead of glass cards.
    - Campus photos stay only on directory cards, where they help recognition.
    - Asset use:
      - `eurobangla-italian-town-sunset` becomes the `/map` header poster (city context);
      - `eurobangla-campus-life-outdoor` becomes the `/subjects` header poster;
      - `eurobangla-computer-science-lab` stays the `/finder` poster.

      No images inside search results or the map.
11. **Removed claims:** the per-agency "100% tuition waiver" lines, the map popup's "DSU scholarship eligible (€0 tuition)", the Course Finder's PhD stipend line and its "AI scanning" progress bar, and "720+" counts in page-header defaults. The real count replaces them.

## 4. Not changed

University and course data, the scraper and sync, `match.functions.ts` (server contract), map provider (Leaflet + OpenStreetMap tiles, unchanged), database and API contracts, `/universities/$slug`, and the subject overview modal's content.
