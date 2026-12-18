# Threat model (D04) — F-033 Migration, OneNote import, knowledge sessions and Excel export

**Ready for review.** Drafted by the planning agent for the security lead (STRIDE) and the compliance owner (LINDDUN).
Every threat has a control and a test; each test's pass and fail criteria are in `test-strategy.md` (the TS id). All
evidence in this build is simulated (mocks are early warning, P18); sandbox evidence is run by a person.

## 1. Elements and trust boundaries

| Id | Element | Trust boundary crossed |
|---|---|---|
| E1 | Web app screens UI-01 to UI-10 (`apps/web/src/features/{migration,knowledge}`, `apps/web/src/shared/export/`) | browser → BFF (TB-1) |
| E2 | BFF migration routes and steps (`services/bff/src/migration/`, incl. `csv-reader.ts`) | TB-1 |
| E3 | BFF OneNote import (`services/bff/src/onenote/`) and notes gateway | BFF → CON-06 → Graph (TB-2) |
| E4 | BFF knowledge sessions and `ProposalSource` seam (`services/bff/src/knowledge/`) | BFF → F-020 (TB-4, held) |
| E5 | BFF exports (`services/bff/src/exports/`, `export-lists.ts`, `blank-workbook.ts`) and workbooks gateway | BFF → CON-07 → Graph (TB-3) |
| E6 | CON-06 `connectors/onenote-notes` | TB-2 |
| E7 | CON-07 `connectors/excel-workbooks` | TB-3 |
| E8 | Records store through CON-08 (new and extended tables, CR-F033-01) | BFF → Dataverse (existing TB) |
| E9 | Documents store (F-007 `storeDocument`) | existing TB |
| E10 | Mocks `mocks/onenote-notes`, `mocks/excel-workbooks` (test only) | local only, never deployed |
| E11 | Seeds and migration answer key (`data/synthetic/`) | build time only |

## 2. Security threats per element (STRIDE)

| Id | Element | STRIDE | Threat | Control | Test |
|---|---|---|---|---|---|
| T-01 | E2 | E (elevation) | A non-steward starts, checks, acts on, loads or signs off a batch | `decideAction` condition `migration` = `data_steward` only (CR-F033-02 A); every route checks before reading the body | TS-04, TS-24 |
| T-02 | E2 | I (disclosure) | Matching reveals a record the steward may not open (row says "matches", names it, or counts it) | matching runs over the steward's readable records only (F-014 `likelyDuplicates` scoped); no hidden id, name or count in any reply | TS-08, TS-03 |
| T-03 | E2 | T (tampering) | A load overwrites a held value with an older spreadsheet value | conflict lines report only; `kept` decides; no held value changed except gap-fill (ADR-F033-02) | TS-09, TS-11 |
| T-04 | E2 | T | A malicious CSV cell (`=HYPERLINK(…)`, `+cmd`) executes later in an exported workbook | `csv-reader` stores text as text; `writeListTable` writes values as text strings (`'`-prefixed for leading `= + - @`) | TS-05, TS-25 |
| T-05 | E2 | D (denial) | A huge or many-column file exhausts memory | 2,100,000-character body limit (413), 1,000 rows (CSV) and 2,000 rows (workbook), 60 columns before parsing completes (CR-F033-05) | TS-05 |
| T-06 | E2 | R (repudiation) | A steward denies a reject, merge or sign-off | access log and change log entries with user and time per action; signed-off batch immutable (`batch_closed`) | TS-14, TS-12 |
| T-07 | E2 | T | A replayed or concurrent action double-loads a row | `Idempotency-Key` with F-014 `once()`; `If-Match` on row actions (412); load resumes per row with no duplicate | TS-11, TS-04 |
| T-08 | E2 | I | The spreadsheet's comment column or an unmapped column (possibly sensitive) is stored | mapping templates keep only mapped columns; `Comments` and `Status colour` never mapped (DEC-F033-05); raw store scan | TS-05, TS-06 |
| T-09 | E3, E6 | I | A shared viewer imports someone else's notebook (OneNote sharing wider than hub scope) | port keeps `userRole == Owner` only; any not-owned page → `not_found` with no content request (A-04) | TS-15, TS-27 |
| T-10 | E3 | I | Page text is stored before a person confirms it | capture item holds reference, title and time only; text read on open/confirm (ADR-F033-05) | TS-15, TS-16 |
| T-11 | E3, E4 | T / E | Prompt-injection text in a page or transcript causes an action or reveals another record | content treated as data; no action derived from content; AI part only through F-020 with its controls | TS-26, TS-40 (held) |
| T-12 | E5 | I | Export writes rows or columns beyond the user's access or above `general-personal` | rows from the list's own scoped query (`exportRows`); class filter in both BFF and connector (`filterDataClassFields`); Q5 interim A | TS-21, TS-35, TS-03 |
| T-13 | E5 | I | An engager exports another team's records via "own records" right | engager export narrowed to own saved views (CR-F033-02 E; most restrictive interim) | TS-20, TS-24 |
| T-14 | E5 | I | A refresh after scope loss keeps rows the user may no longer see | refresh re-runs the scoped query and rewrites the whole table | TS-23 |
| T-15 | E5, E7 | E | Refresh or export writes into another user's drive | `/me/drive` only; token is the user's own; no `.All` scope; no stored token or background job | TS-23, TS-27 |
| T-16 | E5 | R / I | Mass export without trace | `record.export` event with rows; alert above 500 rows; refusal above 10,000 | TS-22 |
| T-17 | E5 | T | A tampered `SRIHAbout` filter widens the next refresh | refresh reads the list id and filters, re-validates them against the registry and the user's rights; any unknown → 400, nothing written | TS-23 |
| T-18 | E6, E7 | S (spoofing) | A connector call runs with a service identity or a missing token | `identity.kind == signed-in` and token required; no application permission (FR-035) | TS-27 |
| T-19 | E6, E7 | I | Connector logs or holds page text or cell values | payload-free diagnostics only; no cache; heap and log scans | TS-27 |
| T-20 | E6, E7 | D | Throttling or an outage cascades into hub failure or duplicates | per-user limiter, retries with `Retry-After`, breaker, idempotent steps | TS-32 |
| T-21 | E6, E7 | E | A connector set to `live` or to a non-Australian location | `selectConnectorMode` refuses live; location must be `Australia` or no build | TS-35 |
| T-22 | E4 | E | A non-participant decides a proposal or a non-facilitator creates a session | conditions `knowledge-session`, `session-participant`; records-mock rule as early warning | TS-17, TS-18, TS-31 |
| T-23 | E4 | I | An opinion value from a proposal lands in a general field | opinion values only into column-secured fields; masked without the profile | TS-18 |
| T-24 | E8 | T | New columns or tables bypass ring-fence scope and sensitivity | every new table carries scope and sensitivity (CR-F033-01) and is in the probe's read doors | TS-31, TS-03 |
| T-25 | E9 | I | A confirmed OneNote page or transcript is stored in the wrong folder | `storeDocument` with the record's scope and sensitivity and a parent | TS-16, TS-17 |
| T-26 | E10 | S | A mock accepts a real identity token, or is deployed | run-bound tokens only; not in `infra/`; not imported by product code | TS-34 |
| T-27 | E11 | I | Real data enters seeds, or the answer key leaks into product code | generator only; screening against a test list; answer key imported by no hub or mock module | TS-28, TS-29 |
| T-28 | E1 | I | A masked value shown on screen or in a picture | screens render only what the BFF returns; masked values `null` with `masked: true` | TS-09, TS-38 |

## 3. Privacy threats per new flow (LINDDUN)

| Id | Flow | LINDDUN | Threat | Control | Test |
|---|---|---|---|---|---|
| P-T1 | F1 ARIA/CSV file → staging rows | Data disclosure, Unawareness | Personal data of leavers or out-of-scope people stays in staging | leavers and out-of-scope rows hold only the fields needed for the reason and are rejected; batch rows are kept with the batch (retention as F-036) | TS-07, TS-05 |
| P-T2 | F2 steward's spreadsheet → staging via CON-07 | Non-compliance | Comments (opinion-like free text) imported | not mapped, not stored (DEC-F033-05) | TS-06 |
| P-T3 | F3 load → records | Linking | Matching links two different people | ambiguous matches go to the steward (`duplicate-ambiguous`); no automatic merge | TS-08 |
| P-T4 | F4 OneNote page → capture item | Detecting, Disclosure | Hub reveals that a page exists to someone without access | owner-only listing; 404 same as missing | TS-15 |
| P-T5 | F5 confirm → interaction + document | Data minimisation | Dismissed page keeps content | dismissal keeps only status and reference fields | TS-16 |
| P-T6 | F6 transcript → proposals (AI, held) | Unawareness, Non-repudiation | People in a transcript profiled by AI without review | every proposal needs a participant's decision; "AI suggested" with source passage; AI held until F-020 | TS-18, TS-40 (held) |
| P-T7 | F7 list → user's workbook | Disclosure, Non-compliance | Personal data leaves the hub's controls into a file | `general` and `general-personal` only; user's own drive; logged with rows; alert above 500 | TS-21, TS-22 |
| P-T8 | F8 refresh | Non-compliance | Stale personal data stays after access removal | refresh rewrites; the `SRIHAbout` sheet states the time; no automatic refresh (retention of exported files is the user's, recorded in privacy assessment §6) | TS-23 |

## 4. Connector and mock threats

Covered by T-09, T-15, T-18 to T-21, T-26 above; parity limit: the mocks copy access rules but cannot prove Graph's
real scoping (`Files.ReadWrite`, OneNote sharing) — sandbox run by a person (CON-06 §10, CON-07 §10).

## 5. AI-specific threats

F-033 calls no AI in this build (DEC-F033-01). The seam `ProposalSource` returns `ai_unavailable` until F-020 merges.
Threats T-11 and P-T6 then apply through F-020's controls (grounding to readable records, injection handling, usage
cap); TS-40 is held and recorded as not run.

## 6. Residual risks

| Id | Risk | Owner | Decision point |
|---|---|---|---|
| RR-01 | Real Graph scoping of `Notes.Read` and `Files.ReadWrite` unproven | security lead | sandbox before G6 (OI-01) |
| RR-02 | Exported files leave hub retention and access control once in the user's drive | compliance owner | G3 (Q5 interim A accepted or changed) |
| RR-03 | AI proposal threats untested until F-020 | product owner | when F-020 merges (DEC-F033-01) |
| RR-04 | Residency of SYS-005 and SYS-022 not confirmed in the catalogue | compliance owner | OI-03, before sandbox |

## Sources used

As `plan.md` "Sources used".
