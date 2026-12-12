# TASK 07C — Deadline Data Reconciliation & Synchronization Acceptance Report

- **Branch:** `recovery/task-07-deadline-recovery`
- **Commit:** `2b6cbc1`
- **Mode:** Strictly READ-ONLY Acceptance Audit

---

## 1. Exact Reconciliation of All 84 Original Bundled Rounds — **PASS**

- **Bundled `src/data/calls.json`:** `84` records.
- **Live `https://abroadwithshariar.com/italian-university-list/`:** `83` records.
- **Exact Discrepancy:** **`83 / 84`** bundled records match 1:1 in the live source. The single missing record is **`call-aws-6`** (`Marche Polytechnic University — 4th Call`, `2026-07-01` to `2026-07-31`), which was removed/updated on the external source after the bundled snapshot was taken (Marche now lists 3 calls on the live source: 1st, 2nd, and 3rd Call). Zero records were dropped unexpectedly by the parser.

| Original record | Source match | Current canonical slug | Academic year | Resolution | Evidence |
|---|---|---|---|---|---|
| 1. `call-aws-1` Ca' Foscari University of Venice (1st Call) | Yes | `ca-foscari` | 2026/27 | Preserved (live match) | Live table: 17-Dec-2025 -> 14-Jan-2026 |
| 2. `call-aws-2` Ca' Foscari University of Venice (2nd Call) | Yes | `ca-foscari` | 2026/27 | Preserved (live match) | Live table: 04-Feb-2026 -> 04-Mar-2026 |
| 3. `call-aws-3` Marche Polytechnic University (1st Call) | Yes | `marche` | 2026/27 | Preserved (live match) | Live table: 03-Dec-2026 -> 22-Dec-2026 |
| 4. `call-aws-4` Marche Polytechnic University (2nd Call) | Yes | `marche` | 2026/27 | Preserved (live match) | Live table: 12-Feb-2027 -> 12-Mar-2027 |
| 5. `call-aws-5` Marche Polytechnic University (3rd Call) | Yes | `marche` | 2026/27 | Preserved (live match) | Live table: 12-Apr-2027 -> 17-May-2027 |
| 6. `call-aws-6` Marche Polytechnic University (4th Call) | No | `marche` | 2026/27 | Not found in source (source updated/removed) | Removed on external source since snapshot; Marche now lists 3 calls (1st-3rd) |
| 7. `call-aws-7` Politecnico di Milano (1st Call) | Yes | `polimi` | 2027/28 | Preserved (live match) | Live table: 01-Oct-2026 -> 01-Dec-2026 |
| 8. `call-aws-8` Politecnico di Milano (Additional Call – EU only) (3rd Call) | Yes | `polimi` | 2027/28 | Preserved (live match) | Live table: 01-Mar-2027 -> 18-Mar-2027 |
| 9. `call-aws-9` Politecnico di Milano (Architecture & Design) (1st Call) | Yes | `polimi` | 2027/28 | Preserved (live match) | Live table: 01-Oct-2026 -> 28-Jan-2027 |
| 10. `call-aws-10` Politecnico di Milano (Engineering) (2nd Call) | Yes | `polimi` | 2027/28 | Preserved (live match) | Live table: 12-Jan-2027 -> 25-Feb-2027 |
| 11. `call-aws-11` Politecnico di Torino (1st Call) | Yes | `polito` | 2026/27 | Preserved (live match) | Live table: 19-Dec-2025 -> 29-Jan-2026 |
| 12. `call-aws-12` Politecnico di Torino (2nd Call) | Yes | `polito` | Unspecified | Preserved (live match) | Live table: 03-Mar-2026 -> — |
| 13. `call-aws-13` Polytechnic University of Bari (Direct Pre Enrollment on Universitaly) (1st Call) | Yes | `poliba` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 14. `call-aws-14` Roma Tre University (1st Call) | Yes | `roma-tre` | Unspecified | Preserved (live match) | Live table: 01-May-2026 -> — |
| 15. `call-aws-15` Sapienza University of Rome (1st Call) | Yes | `sapienza` | 2026/27 | Preserved (live match) | Live table: 22-Dec-2025 -> 15-May-2026 |
| 16. `call-aws-16` University of Bari Aldo Moro (1st Call) | Yes | `bari` | Unspecified | Preserved (live match) | Live table: 22-Apr-2026 -> — |
| 17. `call-aws-17` University of Basilicata (Direct Pre Enrollment on Universitaly) (1st Call) | Yes | `basilicata` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 18. `call-aws-18` University of Bergamo (1st Call) | Yes | `bergamo` | 2027/28 | Preserved (live match) | Live table: 26-Nov-2026 -> 15-Jan-2027 |
| 19. `call-aws-19` University of Bergamo (2nd Call) | Yes | `bergamo` | 2027/28 | Preserved (live match) | Live table: 01-Jan-2027 -> 31-Jan-2027 |
| 20. `call-aws-20` University of Bologna (1st Call) | Yes | `bologna` | 2026/27 | Preserved (live match) | Live table: 28-Nov-2025 -> 14-Jan-2026 |
| 21. `call-aws-21` University of Bologna (2nd Call) | Yes | `bologna` | 2026/27 | Preserved (live match) | Live table: 15-Jan-2026 -> 02-Jul-2026 |
| 22. `call-aws-22` University of Bozen-Bolzano (1st Call) | Yes | `bolzano` | 2027/28 | Preserved (live match) | Live table: 01-Mar-2027 -> 28-Apr-2027 |
| 23. `call-aws-23` University of Brescia (1st Call) | Yes | `brescia` | Unspecified | Preserved (live match) | Live table: 05-Feb-2026 -> — |
| 24. `call-aws-24` University of Cagliari (1st Call) | Yes | `unmatched` | Unspecified | Preserved (live match) | Live table: — -> — |
| 25. `call-aws-25` University of Calabria (1st Call) | Yes | `calabria` | Unspecified | Preserved (live match) | Live table: — -> — |
| 26. `call-aws-26` University of Camerino (1st Call) | Yes | `camerino` | 2026/27 | Preserved (live match) | Live table: 15-Nov-2025 -> 31-Mar-2026 |
| 27. `call-aws-27` University of Campania Luigi Vanvitelli (Direct Pre Enrollment on Universitaly) (1st Call) | Yes | `campania` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 28. `call-aws-28` University of Cassino (1st Call) | Yes | `cassino` | Unspecified | Preserved (live match) | Live table: 13-Feb-2026 -> — |
| 29. `call-aws-29` University of Catania (1st Call) | Yes | `catania` | Unspecified | Preserved (live match) | Live table: 10-Feb-2026 -> — |
| 30. `call-aws-30` University of Eastern Piedmont (Send email to program coordinator) (1st Call) | Yes | `upo` | Unspecified | Preserved (live match) | Live table: 04-Feb-2026 -> — |
| 31. `call-aws-31` University of Ferrara (1st Call) | Yes | `ferrara` | Unspecified | Preserved (live match) | Live table: 15-Jan-2026 -> — |
| 32. `call-aws-32` University of Florence (1st Call) | Yes | `florence` | 2026/27 | Preserved (live match) | Live table: 10-Dec-2026 -> 05-Feb-2027 |
| 33. `call-aws-33` University of Florence (2nd Call) | Yes | `florence` | 2026/27 | Preserved (live match) | Live table: 15-Feb-2027 -> 09-Apr-2027 |
| 34. `call-aws-34` University of Foggia (Send email to program coordinator) (1st Call) | Yes | `foggia` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 35. `call-aws-35` University of Genoa (1st Call) | Yes | `genoa` | 2026/27 | Preserved (live match) | Live table: 26-Nov-2025 -> 20-Mar-2026 |
| 36. `call-aws-36` University of Insubria (1st Call) | Yes | `insubria` | Unspecified | Preserved (live match) | Live table: 15-Jan-2026 -> — |
| 37. `call-aws-37` UNIVERSITY OF IULM (1st Call) | Yes | `unmatched` | 2026/27 | Preserved (live match) | Live table: 03-Nov-2025 -> 27-Nov-2025 |
| 38. `call-aws-38` UNIVERSITY OF IULM (2nd Call) | Yes | `unmatched` | 2026/27 | Preserved (live match) | Live table: 28-Nov-2025 -> 13-Jan-2026 |
| 39. `call-aws-39` University of L'Aquila (1st Call) | Yes | `laquila` | 2026/27 | Preserved (live match) | Live table: 01-Dec-2025 -> 25-Feb-2026 |
| 40. `call-aws-40` University of Macerata (5th Call) | Yes | `macerata` | 2027/28 | Preserved (live match) | Live table: 02-Mar-2027 -> 31-Mar-2027 |
| 41. `call-aws-41` University of Macerata (6th Call) | Yes | `macerata` | 2027/28 | Preserved (live match) | Live table: 01-Apr-2027 -> 30-Apr-2027 |
| 42. `call-aws-42` University of Macerata (1st Call) | Yes | `macerata` | 2027/28 | Preserved (live match) | Live table: 16-Nov-2026 -> 30-Nov-2026 |
| 43. `call-aws-43` University of Macerata (2nd Call) | Yes | `macerata` | 2027/28 | Preserved (live match) | Live table: 01-Dec-2026 -> 08-Jan-2027 |
| 44. `call-aws-44` University of Macerata (3rd Call) | Yes | `macerata` | 2027/28 | Preserved (live match) | Live table: 11-Jan-2027 -> 01-Feb-2027 |
| 45. `call-aws-45` University of Macerata (4th Call) | Yes | `macerata` | 2027/28 | Preserved (live match) | Live table: 02-Feb-2027 -> 01-Mar-2027 |
| 46. `call-aws-46` University of Messina (3rd Call) | Yes | `messina` | 2027/28 | Preserved (live match) | Live table: 08-Apr-2027 -> 08-May-2027 |
| 47. `call-aws-47` University of Messina (1st Call) | Yes | `messina` | 2027/28 | Preserved (live match) | Live table: 01-Dec-2026 -> 20-Dec-2026 |
| 48. `call-aws-48` University of Messina (2nd Call) | Yes | `messina` | 2027/28 | Preserved (live match) | Live table: 02-Feb-2027 -> 19-Mar-2027 |
| 49. `call-aws-49` University of Milan (1st Call) | Yes | `milan` | Unspecified | Preserved (live match) | Live table: 22-Jan-2026 -> — |
| 50. `call-aws-50` University of Milano-Bicocca (1st Call) | Yes | `milano-bicocca` | 2027/28 | Preserved (live match) | Live table: 22-Oct-2026 -> 22-Dec-2026 |
| 51. `call-aws-51` University of Milano-Bicocca (3rd Call) | Yes | `milano-bicocca` | 2026/27 | Preserved (live match) | Live table: 16-Mar-2026 -> 16-Apr-2026 |
| 52. `call-aws-52` University of Milano-Bicocca (2nd Call) | Yes | `milano-bicocca` | 2026/27 | Preserved (live match) | Live table: 10-Feb-2026 -> 20-Mar-2026 |
| 53. `call-aws-53` University of Modena (1st Call) | Yes | `modena` | Unspecified | Preserved (live match) | Live table: 10-Feb-2026 -> — |
| 54. `call-aws-54` University of Modena and Reggio Emilia (1st Call) | Yes | `modena` | Unspecified | Preserved (live match) | Live table: 10-Feb-2026 -> — |
| 55. `call-aws-55` University of Naples Federico II // Direct Pre Enrollment on Universitaly (1st Call) | Yes | `federico-ii` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 56. `call-aws-56` University of Naples Parthenope//Direct Pre Enrollment on Universitaly (1st Call) | Yes | `parthenope` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 57. `call-aws-57` University of Padua (1st Call) | Yes | `padova` | 2027/28 | Preserved (live match) | Live table: 15-Sep-2026 -> 15-Nov-2026 |
| 58. `call-aws-58` University of Padua (3rd Call) | Yes | `padova` | 2027/28 | Preserved (live match) | Live table: 01-Apr-2027 -> 01-Jun-2027 |
| 59. `call-aws-59` University of Padua (2nd Call) | Yes | `padova` | 2027/28 | Preserved (live match) | Live table: 01-Dec-2026 -> 01-Mar-2027 |
| 60. `call-aws-60` University of Palermo (1st Call) | Yes | `palermo` | Unspecified | Preserved (live match) | Live table: 13-Jan-2026 -> — |
| 61. `call-aws-61` University of Parma (1st Call) | Yes | `parma` | Unspecified | Preserved (live match) | Live table: 20-Feb-2026 -> — |
| 62. `call-aws-62` University of Parma (1st Call) | Yes | `parma` | Unspecified | Preserved (live match) | Live table: 20-Feb-2026 -> — |
| 63. `call-aws-63` University of Pavia (1st Call) | Yes | `pavia` | 2027/28 | Preserved (live match) | Live table: 12-Nov-2026 -> 18-Nov-2026 |
| 64. `call-aws-64` University of Pavia (2nd Call) | Yes | `pavia` | 2027/28 | Preserved (live match) | Live table: 12-Jan-2027 -> 20-Jan-2027 |
| 65. `call-aws-65` University of Pavia (3rd Call) | Yes | `pavia` | 2027/28 | Preserved (live match) | Live table: 12-Mar-2027 -> 22-Mar-2027 |
| 66. `call-aws-66` University of Pavia (4th Call) | Yes | `pavia` | 2027/28 | Preserved (live match) | Live table: 06-Jun-2027 -> 12-Jun-2027 |
| 67. `call-aws-67` University of Perugia // Direct Pre Enrollment on Universitaly (1st Call) | Yes | `perugia` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 68. `call-aws-68` University of Pisa (2nd Call) | Yes | `pisa` | 2027/28 | Preserved (live match) | Live table: 01-Dec-2026 -> 30-Apr-2027 |
| 69. `call-aws-69` University of Pisa (1st Call) | Yes | `pisa` | 2027/28 | Preserved (live match) | Live table: 09-Nov-2026 -> 01-Feb-2027 |
| 70. `call-aws-70` University of Salento // Direct Pre Enrollment on Universitaly (1st Call) | Yes | `unmatched` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 71. `call-aws-71` University of Salerno // Direct Pre Enrollment on Universitaly (1st Call) | Yes | `unmatched` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 72. `call-aws-72` University of Sassari (1st Call) | Yes | `sassari` | Unspecified | Preserved (live match) | Live table: 10-Jan-2026 -> — |
| 73. `call-aws-73` University of Siena (1st Call) | Yes | `siena` | 2026/27 | Preserved (live match) | Live table: 07-Jan-2026 -> 06-May-2026 |
| 74. `call-aws-74` University of Siena (1st Call) | Yes | `siena` | 2026/27 | Preserved (live match) | Live table: 07-Jan-2026 -> 06-May-2026 |
| 75. `call-aws-75` University of Teramo/ Direct Pre Enrollment on Universitaly (1st Call) | Yes | `teramo` | Unspecified | Preserved (live match) | Live table: 03-Apr-2026 -> — |
| 76. `call-aws-76` University of Tor Vergata (MSc Biotechnology) (1st Call) | Yes | `tor-vergata` | 2027/28 | Preserved (live match) | Live table: 20-Jan-2027 -> 30-Apr-2027 |
| 77. `call-aws-77` University of Trento (1st Call) | Yes | `trento` | 2026/27 | Preserved (live match) | Live table: 18-Dec-2025 -> 04-Mar-2026 |
| 78. `call-aws-78` University of Trieste (1st Call) | Yes | `trieste` | 2026/27 | Preserved (live match) | Live table: 15-Dec-2025 -> 15-Jan-2026 |
| 79. `call-aws-79` University of Trieste (2nd Call) | Yes | `trieste` | 2026/27 | Preserved (live match) | Live table: 15-Feb-2026 -> 30-Apr-2026 |
| 80. `call-aws-80` University of Turin (Bachelor) (1st Call) | Yes | `turin` | 2027/28 | Preserved (live match) | Live table: 19-Feb-2027 -> 15-Apr-2027 |
| 81. `call-aws-81` University of Turin (Masters) (1st Call) | Yes | `turin` | 2027/28 | Preserved (live match) | Live table: 25-Nov-2026 -> 29-Jan-2027 |
| 82. `call-aws-82` University of Tuscia (1st Call) | Yes | `tuscia` | 2026/27 | Preserved (live match) | Live table: 08-Dec-2025 -> 30-May-2026 |
| 83. `call-aws-83` University of Udine (1st Call) | Yes | `unmatched` | Unspecified | Preserved (live match) | Live table: 14-May-2026 -> — |
| 84. `call-aws-84` University of Verona (1st Call) | Yes | `verona` | Unspecified | Preserved (live match) | Live table: 17-Feb-2026 -> — |

---

## 2. Canonical Slug Mapping Evidence — **PASS**

All **19** aliases in `SOURCE_SLUG_ALIASES` (`src/lib/deadlines.ts`) resolve unambiguously to valid `src/data/universities.json` entries (`allAliasesValid: true`):

| Source slug | Source university name | Canonical slug | Canonical university name | City / Region | Destination route |
|---|---|---|---|---|---|
| `venice-ca-foscari` | Ca' Foscari University of Venice | `ca-foscari` | Ca' Foscari University of Venice | Venice, Veneto | `/universities/ca-foscari` |
| `politecnico-di-milano-additional-call-eu-only` | Politecnico di Milano (Additional Call – EU only) | `polimi` | Politecnico di Milano | Milan, Lombardy | `/universities/polimi` |
| `politecnico-di-milano-architecture-design` | Politecnico di Milano (Architecture & Design) | `polimi` | Politecnico di Milano | Milan, Lombardy | `/universities/polimi` |
| `politecnico-di-milano-engineering` | Politecnico di Milano (Engineering) | `polimi` | Politecnico di Milano | Milan, Lombardy | `/universities/polimi` |
| `polytechnic-university-of-bari-direct-pre-enrollment-on-universitaly` | Polytechnic University of Bari (Direct Pre Enrollment on Universitaly) | `poliba` | Polytechnic University of Bari | Bari, Apulia | `/universities/poliba` |
| `university-of-basilicata-direct-pre-enrollment-on-universitaly` | University of Basilicata (Direct Pre Enrollment on Universitaly) | `basilicata` | University of Basilicata | Potenza, Basilicata | `/universities/basilicata` |
| `university-of-bozen-bolzano` | University of Bozen-Bolzano | `bolzano` | Free University of Bozen-Bolzano | Bolzano, Trentino-Alto Adige | `/universities/bolzano` |
| `university-of-campania-luigi-vanvitelli-direct-pre-enrollment-on-universitaly` | University of Campania Luigi Vanvitelli (Direct Pre Enrollment on Universitaly) | `campania` | University of Campania Luigi Vanvitelli | Caserta / Naples, Campania | `/universities/campania` |
| `university-of-cassino` | University of Cassino | `cassino` | University of Cassino and Southern Lazio | Cassino, Lazio | `/universities/cassino` |
| `university-of-eastern-piedmont-send-email-to-program-coordinator` | University of Eastern Piedmont (Send email to program coordinator) | `upo` | University of Eastern Piedmont | Vercelli / Novara / Alessandria, Piedmont | `/universities/upo` |
| `university-of-foggia-send-email-to-program-coordinator` | University of Foggia (Send email to program coordinator) | `foggia` | University of Foggia | Foggia, Apulia | `/universities/foggia` |
| `university-of-modena` | University of Modena | `modena` | University of Modena and Reggio Emilia | Modena, Emilia-Romagna | `/universities/modena` |
| `university-of-naples-federico-ii-direct-pre-enrollment-on-universitaly` | University of Naples Federico II // Direct Pre Enrollment on Universitaly | `federico-ii` | University of Naples Federico II | Naples, Campania | `/universities/federico-ii` |
| `university-of-naples-parthenope-direct-pre-enrollment-on-universitaly` | University of Naples Parthenope//Direct Pre Enrollment on Universitaly | `parthenope` | University of Naples Parthenope | Naples, Campania | `/universities/parthenope` |
| `university-of-perugia-direct-pre-enrollment-on-universitaly` | University of Perugia // Direct Pre Enrollment on Universitaly | `perugia` | University of Perugia | Perugia, Umbria | `/universities/perugia` |
| `university-of-teramo-direct-pre-enrollment-on-universitaly` | University of Teramo/ Direct Pre Enrollment on Universitaly | `teramo` | University of Teramo | Teramo, Abruzzo | `/universities/teramo` |
| `university-of-tor-vergata-msc-biotechnology` | University of Tor Vergata (MSc Biotechnology) | `tor-vergata` | University of Rome Tor Vergata | Rome, Lazio | `/universities/tor-vergata` |
| `university-of-turin-bachelor` | University of Turin (Bachelor) | `turin` | University of Turin | Turin, Piedmont | `/universities/turin` |
| `university-of-turin-masters` | University of Turin (Masters) | `turin` | University of Turin | Turin, Piedmont | `/universities/turin` |

### Five Uncatalogued Universities (Preserved Without Misleading Links)
| Source slug | Source university name | Destination behavior |
|---|---|---|
| `university-of-cagliari` | University of Cagliari | Plain heading + "Directory dossier not yet published" |
| `university-of-iulm` | UNIVERSITY OF IULM | Plain heading + "Directory dossier not yet published" |
| `university-of-salento-direct-pre-enrollment-on-universitaly` | University of Salento // Direct Pre Enrollment on Universitaly | Plain heading + "Directory dossier not yet published" |
| `university-of-salerno-direct-pre-enrollment-on-universitaly` | University of Salerno // Direct Pre Enrollment on Universitaly | Plain heading + "Directory dossier not yet published" |
| `university-of-udine` | University of Udine | Plain heading + "Directory dossier not yet published" |

---

## 3. Manual Sync Pipeline Evidence — **PASS**

- **Trigger:** Admin `POST /api/admin/actions/sync-deadlines` (`src/lib/admin-api.ts:157-160`, `src/routes/admin.tsx:545, 904`) or `POST /api/deadlines/sync` (`src/lib/deadlines-api.ts:190-206`, guarded by `isSyncAuthorized`).
- **Pipeline:** `fetchSourceHtml()` → `parseDeadlineSource()` → `MIN_UNIVERSITIES_FOR_SYNC >= 20` guard → `validateSnapshot()` → `replaceDeadlines()` (transactional `db.batch()` upsert + source-scoped stale delete + `deadline_sync_logs`) → `readDeadlinesSnapshot()` / `listCalls()`.
- **Verified by Tests:** `src/lib/deadlines-sync.test.ts` (22 tests), `src/lib/deadlines-sync-regression.test.ts` (11 tests), `src/lib/deadlines-api.test.ts` (8 tests) — failed fetch or `< 20` universities logs an error row and preserves the last good D1 snapshot.

---

## 4. Cron Reuse Investigation & 5. Production Automatic-Sync Status — **BLOCKED**

1. **Existing scheduled trigger to reuse?** `*/15 * * * *` (CEnT-S seat sync) and `0 */6 * * *` (deadlines sync) are configured in `.output/server/wrangler.json:22-27` and handled in `src/server.ts:335-365`.
2. **Can deadline sync be added to an already-active deployed trigger without adding a new trigger?** **NOT VERIFIED / NO deployed cron confirmed** — `CLOUDFLARE-DEPLOYMENT-REPORT.md:77-79` shows **Cloudflare API error 10072** (Workers Free 5-cron-trigger account limit) prevented registering triggers on `study-in-italy-edu` during deployment.
3. **Interference check:** Running a full HTML scrape inside a 15-minute CISIA check would add unnecessary external latency/CPU to seat alerts if piggybacked, whereas `0 */6 * * *` is already cleanly isolated in `src/server.ts:341-351`.
4. **Currently deployed & active?** **BLOCKED / NOT ACTIVE** (error `10072` on deployment).
5. **Executed by trigger / persistence evidenced?** **NOT VERIFIED** (cron never registered in Cloudflare).
6. **Owner-controlled action required:** Free 2 cron trigger slots on the Cloudflare account (or upgrade to Workers Paid) and redeploy `study-in-italy-edu`.

---

## 6. UI Sync-Status Accuracy — **PASS**

- `/deadlines` distinguishes `Synced D1 database`, `Live intake registry`, `Verified bundled snapshot`, and `Last check` timestamp (`src/routes/deadlines.tsx:311-365`).
- Displays separate counts: `47` directory universities, `52` universities in feed, `83` application rounds, and matching 5-status tab counts (`3`, `8`, `19`, `30`, `23`).
- Admin UI explicitly states: `Manual sync active; 6h auto-cron blocked by Workers Free 5-cron limit` (`src/routes/admin.tsx:535`).

---

## 7. Five-Status & 15-Day Boundary Verification — **PASS**

- Verified in `src/lib/deadlines.ts:16-87`, `src/components/DeadlineCountdownCard.tsx:70` (`Closing within 15 days`), and `src/lib/deadlines.test.ts` (31 tests passing; `16d -> open`, `15d..0d -> closing_soon`, `-1d -> closed`; `Europe/Rome` DST boundaries).
- All 5 deadline test files passed in this session: **5 files, 76 / 76 tests passed**.

---

## 8. Confirmed Defects & 9. Remaining Blockers

- **No new code or data defects found in Task 07B.**
- **Remaining Blocker:** Production Cloudflare cron trigger registration (**BLOCKED** by Workers Free 5-cron-trigger quota, error `10072`).

---

## 10. Final Acceptance Decision

- **Deadline Data Reconciliation, Canonical Mapping, 5-State Filters, 15-Day Countdown, Manual Sync & `/deadlines` UI:** **PASS**
- **Production Automatic Scheduled Sync:** **BLOCKED** (requires owner Cloudflare cron quota resolution + redeploy)
