# Test strategy (D07) — F-013 Record screens framework

**Ready for review.** Every test is written and run so it fails before the code that makes it pass (constitution
P10); the first failing run is recorded in `implementation-notes.md` as Observed. Every test that needs the running
system uses the shared helper `startSystem()` (FR-004). Every test that shows records signs in as a seeded user and
compares with the framework answer key (FR-042). Synthetic data only.

## Order

1. **Contract check first**: parse `contracts/records-bff.openapi.yaml` with its `$ref`s to F-006 resolved, and
   `contracts/framework-answer-key.schema.json`; run the convention check (TS-22) on it. Spectral is not installed
   (F-008 OD-4); the check is a Vitest test.
2. CR-F013-01 (connector and mock), then the read doors, then the start path, then the web blocks.

## Suites and commands

| Suite | Where | Command |
|---|---|---|
| Unit and contract | `tests/unit/`, `tests/contract/` | `npm test` |
| Integration through the started system | `tests/system/` (new folder; uses `tests/helpers/started-system.ts`) | `npm test -- tests/system` |
| Security | `tests/security/` | `npm test -- tests/security` |
| Browser (end to end, accessibility) | `tests/e2e/framework-*.spec.ts`; its global setup moves to `startSystem()` | `npm run test:e2e` |
| Performance | `tests/performance/playwright.framework.config.ts` | `npm run test:perf:framework` (new script) |

## Tests

| Id | What a caller observes (pass) | Fail | Requirements |
|---|---|---|---|
| TS-01 | `npm run start:local` with outbound network blocked: one `result=ready` line per part in LS-02, a `ready-in-seconds` line under 300, no credential in output | a part missing, a failure line, ≥ 300 s, or a credential printed | FR-001, SC-001, T-11 |
| TS-02 | A seed of another pack version: one failure line naming the part and the reason in words, every started part stopped (ports free afterwards), exit 1, no ready line | any part left listening, exit 0, or a ready line | FR-002 |
| TS-03 | A profile or connector mode `live`: exit 1, "Live mode is not allowed in a simulation environment. Nothing was started.", no part started; the same through the helper | any part starts | FR-006, T-10 |
| TS-04 | Helper and command produce the same part list and the same wiring (same served doors, same mocks); two helpers at once on one machine both start on free ports; the eight moved files (ADR-F013-01) still assert what they asserted before, now through the helper | a difference, a port clash, or a moved test that lost an assertion | FR-004 |
| TS-05 | Door inventory on the started system: every operation of every served contract answers a declared status; 0 unwired (404 on a declared path, 501, or 503 with no fault set); no F-013 operation accepts create, change or archive; no `/api/test/` path answers in the command's system | any unwired operation, named `METHOD path (operationId)` | FR-003, SC-001, FR-028, T-08 |
| TS-06 | Every OpenAPI file in the repository is either in `served-contracts.ts` or in its exclusion list with a reason | an unlisted file | FR-003 |
| TS-07 | `npm run probe` against the started system reports a result for each of F-013's three read doors (and every other registered record door) | a door missing from the report, or "not tested" | FR-005, SC-002 |
| TS-08 | After a test changes mock state (records and flows), `resetMocks()` returns each mock to its seed (seed summary and a known record equal the seed), with no restart | any mock not at seed | FR-007 |
| TS-09 | Browser: open the started web app, sign in as a seeded user: shell with "SIMULATED DATA"; every page registered in the shell's page list (F-010 `routing.ts`), the proving pages included, opens without the error state (G3 item 8) | marker missing or any registered page fails | Story 1 s8 |
| TS-10 | For each seeded user and proving list: every page's ids and order equal the answer key at 25 per page; "Showing 1 to 25"; **Next**/**Previous** as specified; a list of exactly 25 has no **Next**; the mock's duplicate fault shows the record once | any difference | FR-008, FR-009, SC-003, edge cases |
| TS-11 | Sort by each sortable column of each proving list returns page 1 in the order the answer key's `sortedBy` entry gives for that user, column and direction (the test compares, never computes; G3 item 9), and `aria-sort` plus words state the direction; sort on a hidden field → 400 | an order that differs from the answer key, no announcement, or 200 | FR-010, FR-042, T-06 |
| TS-12 | Two filters combine; "Showing: …" in words; **Clear filters** restores the default; role filter, personal filter, chart and export places shown only when filled | any not so | FR-011 |
| TS-13 | Each planned term returns exactly the user's expected hits; a hidden-only term shows the empty state with no count and no **Next**; 0 and 101 characters send no request and show the limit; quotes and wildcards are matched as text | any difference | FR-012, T-05 |
| TS-14 | Archived records hidden by default; **Show archived** adds them marked "Archived"; empty state sentence and action (or sentence only); after opening a record from page 3 of a filtered search and coming back, the same view; nothing in the address, `sessionStorage` or `localStorage`; the table/cards toggle keeps the same records; state cleared at sign-out | any not so | FR-013 to FR-015, FR-008, T-14, P-02 |
| TS-15 | Read doors: each door's reply matches the user's answer-key entry; a restricted record read, listed or found writes exactly one access-log entry for the request; with the log unwritable the same read is 503 `log_unavailable` with no value; role-step refusal 403 and logged | no entry, two entries, a value returned, or a refusal unlogged | FR-032, SC-011, Story 6 s6, T-07 |
| TS-16 | Record page: header (icon or initials, name, type, status pill with icon and word, at most 4 facts), action bar, Summary first, foot status bar; under 768 px columns stack in the set order; an unfilled column is not shown | any not so | FR-016 |
| TS-17 | A view-only user sees no Edit or Export; the same user's direct call to the proving door's edit is refused (the door call passes once the proving door exists, T031) | shown, or accepted | FR-017, T-15 |
| TS-18 | Sensitive and restricted records show the badge with a lock and the level name; general records show the level as text | any not so | FR-018 |
| TS-19 | For a user without the column profile, each masked field shows "Hidden", a lock and the sentence; the value string is absent from every captured network reply | value found or empty shown | FR-019, SC-004, T-02 |
| TS-20 | Direct address to a refused record and to a random uuid: identical message, link to Home, identical status and body except `requestId` | any difference | FR-020, SC-004, T-03 |
| TS-21 | Quick create lists only registered and allowed create actions and is hidden with none; the "Why can I see this?" slot shows only when filled; Ctrl+K adds "Go to record" and only allowed actions; running a palette action and pressing its button send the same request (same method, path and body, seen in the request log; G3 item 10) | any not so, or the two requests differ | FR-021, FR-043, FR-044 |
| TS-22 | Convention check: every record door in every served contract meets RDC-01 to RDC-12, including F-006's `changeRecordScopeAndSensitivity` (`x-srih-door-kind: write` by CR-F013-02 part A) against RDC-01, RDC-03 to RDC-10 and RDC-12 (G3 item 1) | any finding, named | FR-030, FR-031, SC-010 |
| TS-23 | Each read door with refusal, missing record, throttled store, slow store (10 s), store down, identity service down (503 `identity_unavailable`, valid against the contract by CR-F013-02): the declared problem type, plain title, `requestId`, no internal detail; `getRecord` and `searchRecords` with bad data → 503 `unavailable`, with duplicates → each record once; the web shows the one message for that type and context, no code or number. Input limits (T-16, tasks feedback 1 item 3): one over-limit call per limit each door takes (`pageSize` 101, 31 fields, 6 filters, a search body over 4,000 characters, a search cursor past the 10,000th match) → 400 `bad_request` naming the field and no store call in the mock log; a flood → 429 with `Retry-After` | wrong type, a leak, a store call on an over-limit input, or no 429 | Story 6 s2, s4, FR-012, FR-030, FR-034, T-16 |
| TS-24 | One list, one record and one search request: the same identifier in the browser request, the backend log line, the connector diagnostic line and the mock's request log; no keyword in any log line or URL; no masked or opinion value in any backend, connector or mock log line (P-04, tasks review W10) | missing in a log, or a keyword or masked value found | FR-033, SC-006, P-01, P-04 |
| TS-25 | Form through the proving door with the records mock in each fault mode: "Required" marked; empty required → no call, focus to the field; double press → control disabled "Saving", 1 change call in the mock log; dropped connection retry → same key, record changed once; throttled, slow, backend down → the Story 4 words, input on screen, record unchanged; records mock down and bad data → the save-context `unavailable` message, input on screen, record unchanged in the mock, never "Saved" (tasks feedback 1 item 2); conflict → words and **Reload**, typed values offered; field rule refusal beside the field; several calls with some failing → per-call results, **Try again** repeats only the failed; success → "Saved" announced; the pencil action makes a field editable with **Save** and **Cancel**, and **Cancel** restores the shown value and makes no call | any not so | FR-022 to FR-027, SC-005, Story 4 s1 to s11 (GAP-F013-01) |
| TS-26 | Repeat with the same Idempotency-Key after the user lost access: refused and logged; an allowed repeat gets the first reply | kept reply to a refused caller | FR-024, Story 6 s5, T-09 |
| TS-27 | Components: at most one primary button (capitals), secondary outline; with colours removed each chip and badge keeps icon and word; AI label beside a value until confirmed; source link's accessible name; markup-looking text shown as text; dates "27 Nov 2026" in Canberra time (a fixed instant across the daylight-saving change); "AI unavailable" state with the rest usable | any not so | FR-014, FR-035 to FR-037, T-13 |
| TS-28 | Axe finds 0 WCAG 2.1 A/AA violations on each block in each state; keyboard-only walk completes paging, sorting, filtering, searching, opening a record and saving; 200% zoom and 320 px lose nothing; Chrome and Edge | any violation or a step not reachable | FR-038, SC-007, NFR-UX-02 (in part) |
| TS-29 | Repeated page loads and searches through the started system with the Local pack: 95th percentile page load ≤ 3 s, search ≤ 5 s; LCP and INP reported against 2.5 s and 200 ms (not binding, P12) | over budget | FR-039, SC-008 |
| TS-30 | Layout: nothing under `services/`, `apps/` or `scripts/start-local.ts` imports `tests/stand-ins/framework-write-door.ts`; `createBackendServer` with `testRoutes` and no harness marker, or a non-simulated mode, throws at start | an import, or a start that succeeds | DEC-F013-01, T-08 |
| TS-31 | A web build with a sandbox or live profile serves the not-found page at `/framework/records/...` | proving page shown | DEC-F013-02 |
| TS-32 | The pack holds every FR-041 item; new names pass screening; simulation-domain addresses only | an item missing | FR-041, Story 8 s2, P-03 |
| TS-33 | The answer key validates against its schema, names its seeds by hash and its tests, agrees with the seeds under F-006's rule, and two runs with the same configuration and seed are byte-identical | any difference | FR-040, SC-009, Story 8 s1, s3 |
| TS-34 | No product module imports the answer key; no answer-key file or value is in any mock's loaded data | found | FR-042, Story 8 s4, T-17 |
| TS-35 | CR-F013-01: connector sends `$orderby` with the id tie-breaker; sorted pages hold no record twice; hidden-column sort refused; search with one table returns only it; `fields` returns only those, hidden `null`; other `$orderby` → 400 in the mock; F-005's suites pass unchanged | any not so | FR-010, FR-012, T-06 |
| TS-36 | Cursor decoded holds no keyword or filter value; a cursor reused with another query, or after a restart, → 400 `cursor`; the list then reloads page 1 | accepted, or text found | R-09, T-04, P-01 |
| TS-37 | Elevation routes on the started backend: no token → 401, invalid request id → 400, flood → 429; a declared operation answers its contract | any step skipped | DEC-F013-03, T-12 |
| TS-38 | A reply of type `urn:srih:problem:outcome_unknown` validates against F-006's contract (CR-F013-02 part B); the web save context shows "The hub could not confirm the change." and "Open the record again to see whether it changed before you try again." for it, also when the test replaces its title text; it never shows "Saved" (G3 item 5) | the message depends on the title, or the type fails the contract | FR-025, FR-031, FR-034 |
| TS-39 | Guard: no file under `tests/` other than `tests/helpers/started-system.ts` imports `startLocalMockSuite`, `startLocalSuite`, `startLocalSimulation` or `startBackgroundSimulated` (G3 item 2) | any such import, named | FR-004 |

## Coverage by user story

Story 1: TS-01 to TS-09, TS-39. Story 2: TS-10 to TS-14, TS-29. Story 3: TS-16 to TS-21. Story 4: TS-25
(GAP-F013-01), TS-38.
Story 6: TS-15, TS-22 to TS-24, TS-26, TS-36. Story 7: TS-27, TS-28. Story 8: TS-32 to TS-34.
Story 5: moved to F-016.

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
