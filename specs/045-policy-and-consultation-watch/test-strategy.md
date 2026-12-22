<!-- id: D07 | stage: plan | status: draft -->
# Test strategy (D07): F-045 Policy and consultation watch

**Status**: Draft for G3. Every test is written and run so that it fails before its code exists, and the failing run
is recorded (P10). Every test that checks seeded records takes its expected result from
`data/synthetic/generated/answer-key/policy-watch-answer-key.json` (SYN-KEY-06), **counts the answer-key cases it ran
and fails when the count is zero** (constitution 1.6.0). Mock results are simulated early warning only (NFR-INT-11);
evidence files carry that label and name what they cannot prove (US4-9). Suites: Vitest (`tests/unit`, `tests/contract`,
`tests/integration`, `tests/security`, `tests/system`), Playwright (`tests/e2e`). Start-path tests use
`startSystem()` / `npm run start:local` (P10 served-when-started).

## Levels

| Level | What | Where |
|---|---|---|
| Unit | suggestion rule, consultation status, receipt form check, failure mapping, job steps with fakes | `tests/unit/policy-watch/` |
| Contract | `policy-watch-bff.openapi.yaml` parses; every reply validated against it, undeclared properties refused; records-mock tables against F-005 contract; answer-key schema | `tests/contract/` |
| Integration | job against feeds mock + records mock; BFF doors against records mock + portal mock | `tests/integration/policy-watch/` |
| Security | ring-fence sweep, canary, service identity set, no lodging, outbound fields | `tests/security/` |
| System | started system: doors, job, probe, showcase | `tests/system/` |
| End to end | screens W1 to W5, a11y, keyboard, pictures | `tests/e2e/policy-watch-*.spec.ts` |

## Tests (pass / fail)

| Test | Covers | Answer key? | Pass | Fail |
|---|---|---|---|---|
| T-LIST-01 | US1-1, FR-003, SC-001 | Yes | Each seeded user's list = key's `seesItem` set, 0 missing, 0 extra; row fields present | any difference |
| T-LIST-02 | US1-2, FR-004 | Yes | B4 item Open, closing date T+21 days, questions and paper link shown; paper not fetched (no request) | otherwise |
| T-LIST-03 | US1-3, FR-002 | Yes | B4 (in both reads) is one watch item | two |
| T-LIST-04 | US1-4 | Yes | After its closing date, next read: same item `closed`, links kept | removed, still open, or links lost |
| T-LIST-05 | US1-6 | Yes | Filters and closing-date sort return the key's subset in order | otherwise |
| T-LIST-06 | FR-003 | No (format) | Dates "27 Nov 2026" in Canberra time; closing date equal to now is Closed | otherwise |
| T-READ-01 | FR-001, FR-002 | Yes | All items stored once; position saved only after the last upsert; an injected upsert failure leaves the position unchanged and a re-run stores each item once | position moved or doubled item |
| T-READ-02 | US1-5 | Yes | `policy.publish` then `tick policy-watch-read`: item listed Open with the step's closing date; a read before the step's time does not list it | otherwise |
| T-READ-03 | US4-4 | Yes | Re-published closing date updates the one item; links and decisions kept | second item or lost links |
| T-READ-04 | Edge (overlap) | No | Second start during a run is `skipped-overlap`; no doubled store | two runs store |
| T-SVC-01 | US2-9, SC-002, FR-001 | Yes (`serviceIdentity`) | After a read: 0 changed issues, people, positions, links; 0 F-006 access-log writes by the job (its audit is the store's change history, T-HIST-01); records-mock log for the watch persona shows only `srih_watchitem` and `srih_watchreadposition`; portal-mock log has 0 entries in the read's time window | any other table, or any CON-16 call |
| T-SVC-02 | ADR-F045-01 | No | Without the Catalogue listing text, F-012 refuses to register the job; with it (test catalogue fixture), registers | registered without listing |
| T-SVC-03 | RS-W1 | No | Watch persona call to `contact`, `account`, `srih_issue`, `srih_link`, `srih_watchreceipt`, `srih_watchdecision` → 403, nothing read | any 200 |
| T-SUG-01 | US2-1, FR-006, SC-001 | Yes | For each item × user, suggested people and issues = key; links nothing | any difference or a write |
| T-SUG-02 | US2-2, FR-007 | Yes | Accept person with a Stakeholder role → link, audited with the user; no role → 400 `role`; client-side role → 409 `role_side_mismatch` | otherwise |
| T-SUG-03 | US2-3 | Yes | Reject → no link; decision audited; not shown to another allowed user nor after a later read | shown again |
| T-SUG-04 | US2-7 | Yes | Issue above a user's clearance: absent, not counted (`suggestionCount` excludes it); shown to a cleared user | any trace |
| T-SUG-05 | US2-8 | Yes | Executive sees item and links, `actions` all false; calling each write → 403 logged | any action allowed |
| T-SUG-06 | US2-10 | Yes | Person and issue added after storing: never suggested on that item; hand link succeeds | suggested |
| T-SUG-07 | US2-11 | Yes | Two users decide at once (each combination): one decision row, one link at most, one audit entry; other gets 409 `already_decided` with role and outcome; an accept that loses to a reject leaves no active link (the link it made is archived) | two rows or two links, or an active link against a rejection |
| T-SUG-10 | FR-007, DEC-F045-23 | Yes | Decision write failed after the link (injected): 503; the link exists, no decision row; the pair shows under links, not suggestions; the next accept of the pair (same key, new key, or another Q4 user) returns 200 with one link and one decision row; a reject of the pair is 409 `not_suggested` | a missing link, a second link, a pair stuck or hidden from every user |
| T-SUG-08 | FR-007 edge | Yes | Archived, closed or moved-out target: not shown; accept → 409 `not_suggested` | accepted |
| T-SUG-09 | Edge cases | Yes | Organisation with no people → no suggestion; people with only Closed issues → people only | otherwise |
| T-LNK-01 | US2-4, FR-008 | Yes | Hand link in scope succeeds; Retail-facing or hidden target → 400 `link_target_not_found`, body identical to a missing id | different bodies or link made |
| T-LNK-02 | US2-5, FR-009 | Yes | Issue page and person page list linked items the user may open, with kind, title, closing date, status | otherwise |
| T-LNK-03 | US2-6 | Yes | Unlink archives the row; absent from both pages; audited; watch item still present | deleted or item removed |
| T-RCP-01 | US3-1 | Yes | Record a lodged receipt: status, lodged time, last checked; label "Submission: …" apart from Open/Closed; audited | otherwise |
| T-RCP-02 | US3-2 | Yes | Unknown receipt → 409 `receipt_not_found`, nothing stored | stored |
| T-RCP-03 | US3-3 | Yes | Receipt of another consultation → 409 with that consultation's title, nothing stored | stored |
| T-RCP-04 | US3-4, DEC-F045-04 | Yes | Status changed at portal: next open shows it; Q4 viewer stores it (`receiptStatusStored`), Executive sees it with `statusStored: false` and no stored change | otherwise |
| T-RCP-05 | US3-6 | Yes (inputs) | Each wrong form → 400 `receiptId`; portal log has no call; body has no echo of the input; nothing stored | any call, echo or row |
| T-RCP-06 | US3-7 | Yes | Interval and `tick` reads: 0 portal calls, stored status and time unchanged; a later open refreshes | any call |
| T-RCP-07 | US4-6 | Yes | Each of five portal fault modes on open: stored status and time kept, `receiptCheck: failed`, words shown | error page or lost status |
| T-RCP-08 | DEC-F045-07 | No | List of rows holding 12 receipts in all, and a list where one row holds 12 receipts: each request makes ≤ 10 portal calls (the cap is on calls, not rows); receipts past it are `not_checked` and show their stored status and stored time; a row lists at most 10 receipts | > 10 calls, or a past-cap receipt shown as fresh |
| T-RCP-09 | DEC-F045-22, threat T5 | No | A Q4 user replays `getWatchItem` 20 times within 5 minutes with an unchanged status: 0 status stores and 0 `receiptStatusStored` entries after the first; after the portal status changes, 20 replays store once and log once; after the test clock passes 5 minutes, one more store | more than one store per change or per 5 minutes |
| T-RCP-10 | DEC-F045-22 | No | Access-log write failure injected on `getWatchItem` by a Q4 user: 200, fresh status shown with `statusStored: false` and a `statusNote`; the records mock holds the old stored status and time; a failed status store behaves the same | status stored without its log entry, or a 5xx |
| T-RCP-11 | DEC-F045-22 | No | `listWatchItems` by a Q4 user with every receipt changed at the portal: 0 writes to `srih_watchreceipt`, 0 access-log writes; rows show the fresh status with `statusStored: false` | any write |
| T-OPS-01 | US3-5, FR-011, SC-005 | Yes | Full simulated run: portal log has 0 POST or other writes with origin `service_identity`; no screen offers lodging | any |
| T-FLT-01 | US4-1, SC-003 | Yes | Throttled, slow, down: nothing stored, position unchanged, banner with last success time; after recovery every missed item once; suggestions once | lost or doubled |
| T-FLT-02 | US4-2 | Yes | Duplicate in a reply and across reads: one item, each suggestion once | doubled |
| T-FLT-03 | US4-3 | Yes | Malformed among good: good stored, bad absent, one support alert | otherwise |
| T-SRC-01 | US4-5, FR-013, DEC-F045-21 | No | Source not on the list: refused before any request (feeds and portal logs have 0 entries); the refusal appears in the job's operational log (who = the watch read's service identity, when, target, operation, outcome, reason `sourceNotApproved`, no payload; a line without the service identity or the time fails); no hub table gains a row (records-mock row counts before and after are equal, access log included) | any request, no operational-log line, or any new hub row |
| T-SRC-02 | US4-10 | Yes (input) | Administrator adds another source: 400 with UI-F045-09 words, list unchanged, `sourceNotApproved` entry with who and when | changed or not logged |
| T-MODE-01 | US4-7, NFR-001 | No | CON-15 or CON-16 set to live in simulation: refused; job does not start | starts |
| T-DCF-01 | US4-8, NFR-003 | Yes | Feeds and portal logs across a full run: only `org`, `since`, `status`, `limit`, `receiptId` received; no person name or hub id | any other |
| T-EVD-01 | US4-9, NFR-002 | No | Each evidence file of a run against the feeds or portal mock carries "simulated early warning" and the "cannot prove" list below (checked by a test over `specs/045-policy-and-consultation-watch/evidence/`) | label or list missing |
| T-AUD-01 | FR-014 | Yes | Every event of data-model §7 has one entry (who, when, what); a repeat with the same key adds none; no receipt id in any entry | missing, doubled or id logged |
| T-IDEM-01 | FR-014, P7 | No | Same Idempotency-Key: one effect; a repeat after access is removed → refused and logged | kept reply returned |
| T-FENCE-01 | US1-7, US2-7, SC-004, FR-005 | Yes | Ring-fence pack and canary over every new door and both page sections, every seeded user: 0 items, counts, titles or suggestions to Retail-facing, no-role or uncleared users, including direct links | any |
| T-PROBE-01 | FR-016 | No | `npm run probe` runs `policy-watch-list`, `policy-watch-item`, `policy-watch-linked` | not run |
| T-START-01 | FR-016, P10 | No | Started system serves all seven operations and the screens; job registered when listed | 501, 503 or missing |
| T-SHOW-01 | FR-017, SC-006 | Yes | Step 14 played by the engine scenario and by hand: opens, listed, suggestion accepted, receipt shown | any step fails |
| T-UX-01 | FR-015 | No | Every message of UI-F045 says what happened and what next; none contains "scope"; every status has icon and word | otherwise |
| T-INJ-01 | Edge (instruction text) | Yes | Item text that reads like an instruction is shown as text and changes nothing | acted on |
| T-A11Y-01, T-KBD-01 | NFR-UX-01 | No | axe 0 serious/critical at 1440, 1024, 390; keyboard walk-through | otherwise |
| T-PACK-01 | US5-1, FR-022, SC-007 | Yes | Every FR-022 case id present with an entry; test fails when one is removed | missing |
| T-PACK-02 | US5-2, FR-018 | Yes | Key written before items (generation order); fields per user present | otherwise |
| T-PACK-03 | US5-3, FR-019, FR-020 | No | New minor version in every seed; two builds identical; every mock starts | otherwise |
| T-PACK-04 | US5-4 | No | dependency-cruiser: no product or mock code imports the answer key | any import |
| T-PACK-05 | US5-5 | No | Safety checks: screened cast only, marking, no identifiers | otherwise |
| T-PACK-06 | FR-021 | No | Local counts 10 / 40 / 150 within 5 % | outside |
| T-CTR-01 | P5, API-13 | No | Contract parses; every reply valid; undeclared property refused | otherwise |
| T-SPEED-01 | NFR-PERF-02 | No | W1 and W2 load in ≤ 3 s on the showcase data (a planted delay makes it fail) | slower |
| T-SPEED-02 | NFR-PERF-10 | No | Store requests per door within the budgets of `nfr-verification-plan.md`: list 14; item page 12 (read-only viewer) or 12 (Q4 viewer storing a status); decide 32 (accept), 28 (reject) or 22 (an accept that loses the race and archives its link); link 23; unlink 18; record receipt 5; linked-to 4. These are the counts measured alone and set as ceilings by the product owner's ruling of 19 Dec 2026, "Raise to measured, both" (OI-F045-BUDGETS); a rise fails | over budget |
| T-SPEED-03 | NFR-PERF-10 | No | Started system, one credential: CON-16 calls per door within the budgets of `nfr-verification-plan.md` (list ≤ 10 per request whatever the rows; item page one per receipt, ≤ 20) | over budget |
| T-SPEED-04 | NFR-PERF-10, ADR-F045-04 | No | Showcase run with one active engine run: tries per receipt ≤ 1 + k, counted apart from T-SPEED-03; the list still ≤ 10 calls | over budget |
| T-SPEED-05 | NFR-PERF-10, threat D3 | No | List of 50 rows each with 50 people and 50 issues to suggest, and an item page with 50 and 50, as a user who may open them all: store calls stay within the ceilings (list of 50 rows 21, a list of one row 11, item page 13), the gap between one row and fifty cannot widen, and a per-row call pattern fails; page within 3 s | calls grow with rows |
| T-PIC-01 | P21 | No | Pictures of W1 to W5 in the listed states from the started system, compared with the design reference | missing or differences not recorded |
| T-HIST-01 | FR-014 | Yes | Each watch item a read stored or updated has one store change-history entry `watchItemStored` with the watch persona (service identity) as who and the write time; a re-read that changes nothing adds none | missing, doubled, or another who |
| T-SCHED-01 | FR-001 | No | Test clock: `policyWatch.readIntervalDays` 2 runs the read after 2 days and not after 1; 1 runs it after 1 day; a missing setting stores nothing | schedule ignores the setting |
| T-LIST-07 | Edge (consultation closed when first read) | Yes | A consultation already closed when first read is stored `closed` and listed as a policy item only | listed as an open consultation, or missing |
| T-CTR-02 | P5, FR-002, FR-005 | No | The five tables' schemas have the fields, limits, `x-data-class` and `x-scope-rule` of the data model and delta; the seed schema accepts a good row and refuses an added field; outside simulated mode CON-08 answers `unavailable` (503 at the BFF, never an empty list) | any difference, or an empty list |
| T-CALL-01 | FR-001, NFR-SEC-A11 | No | The watch call context has exactly three operations (`readWatchState`, `upsertWatchItem`, `saveReadPosition`); any other store or record-store operation is refused, by type and at run time | another operation allowed |
| T-SET-01 | FR-001, FR-013, FR-005 | No | The five settings validate with `ownedBy: "F-045"`; interval 0 or 8 refused; a missing setting reads as "not set" and the job stores nothing | accepted, or stores |
| T-PROB-01 | FR-007, FR-008, FR-010 | No | The Problem body accepts the five new reasons and the three optional properties only with type `refused`; any other undeclared property or placement is refused | accepted |
| T-HARNESS-01 | FR-016 | No | The shared harness starts the three mocks and the BFF doors on port 0 from the pack seeds with a settable clock, signs in each seeded user, reads the answer key and counts cases, and validates each reply against the contract | any part missing, or a zero case count passes |
| T-NAV-01 | FR-003 | No | Navigation item `policy-watch` "Policy watch" in group `engagement`, path `/policy-watch`, for every role that may see watch items, none for Retail-facing and no-role users | otherwise |
| T-SLOT-01 | FR-009 | No | The issue page renders the summary sections registered for `srih_issue` after its fixed cards; the person page renders its registered section; both show the linked-items section; existing issue page tests pass unedited | missing or an existing test edited |
| T-RCP-UNIT-01 | FR-010, NFR-SEC-A11 | No | `readReceiptForViewer` needs a `DecidedSight` by type; `throttled` is `busy`, `timeout` `slow`, `unavailable` `unavailable`, `bad_data` `bad_reply`, `not_found` `not_found`; `not_allowed`, `unauthorised`, `forbidden` map to `unavailable`; the receipt id is in no error text or log line | otherwise |
| T-KBD-01 | NFR-UX-01 | No | Every action of W1 to W5 reachable by Tab; dialogs trap and return focus; rows are links (run with T-A11Y-01) | otherwise |

## Success criteria to tests

SC-001 T-LIST-01, T-SUG-01; SC-002 T-SVC-01; SC-003 T-FLT-01, T-FLT-02; SC-004 T-FENCE-01; SC-005 T-OPS-01;
SC-006 T-SHOW-01; SC-007 T-PACK-01, T-PACK-03, T-PACK-06; SC-008 usability walk-through by the product owner (not
automated; Proposal).

## What the evidence cannot prove (US4-9)

Format, limits and processing location of real public sources and portals (SIM Q7, OI-F045-SRC); whether a real
portal lets a service identity read a receipt lodged by a person (CON-16 §10); real Dataverse enforcement of RS-W1 to
RS-W5 (DEC-F005-02).

## Sources used

See `plan.md` "Sources used".
