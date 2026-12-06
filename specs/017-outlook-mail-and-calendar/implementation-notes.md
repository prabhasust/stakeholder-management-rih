# F-017 Implementation notes: Outlook mail and calendar connectors

Branch `sdd/F-017`. Nothing is committed, pushed or opened as a pull request by the implementer (implement guardrails).
Evidence is **Observed** (run in this session) unless marked **Inferred** or **not run**.

## Contract parse (T001, T-CTR-00)

- `tests/contract/outlook-contract-files.test.ts`: both Graph slices load through F-002's `loadOpenApiContract` and every
  component schema compiles; both seed profiles compile with `ajv` 8.17.1 + `ajv-formats` 3.0.1 in strict mode.
- Operation ids match exactly: mail `getMessage`, `getAttachment`; calendar `listCalendarView`, `getEvent`,
  `calendarViewDelta`, `createSubscription`, `renewSubscription`, `deleteSubscription`, webhooks `receivingAddressCheck`,
  `receivingChangeNotification`.
- **Contract fixes: none.** No contract file was changed. The seed schemas carry the annotation keyword `x-data-class`;
  strict mode refuses unknown keywords, so the test declares `x-data-class` as a known annotation (strict mode still
  refuses any other unknown keyword). This is not a parse error in the file.
- Spectral lint: not run (G5).

## Pending spec changes (re-approve at G5)

1. `S/spec.md` Story 1 scenario 8: change "and does not ask the mail service for the content" to "and, when the listed
   size is already above the ceiling, does not ask the mail service for the content". **Why**: it matches the port
   contract's `readAttachment` steps 4 and 5, where a listed size within the ceiling is fetched and then refused on its
   decoded size. `S/spec.md` itself is **not** edited (still `75e5dc642c22`).

## Plan documents updated

| File | Task | Change |
|---|---|---|
| `S/plan.md` | T002 | Line 3 and "G2 approval note" item 1 state the three true spec changes and that G2 binds `75e5dc642c22` |
| `S/plan.md` | T003 | DEC-F017-23 added to "Decisions and waivers" |
| `S/contracts/outlook-ports.md` | T003 | `takeNotification` step 1: per-lookup time limit (Proposal 1,000 ms) |
| `S/data-model.md` | T003 | §4: `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, maximum 1,000 |
| `S/threat-model.md` | T003 | D-04 control "time limit per lookup", test T-SUB-02 (b) and (g) |
| `S/test-strategy.md` | T003 | T-SUB-02 case (g); "Sources used" `spec.md` row → `75e5dc642c22` (not bound by an approval record) |
| `S/contracts/outlook-ports.md` | mid-build decision 1 | `MailPort.health` and `CalendarPort.health`: `unavailable` when the TLS connect fails **or** the breaker is open |

The gate check is expected to report G3 STALE for these plan documents only (tasks.md "Stale approvals").

## Base values (T004; re-read before T016)

| Value | T004 (Observed) | Re-read before T016 |
|---|---|---|
| Base branch | `chore/sdd-factory-setup` (the branch merged into `sdd/F-017` as `9dd5fec`; holds `335fc20`). Local `main` is at `3f2852e` (2026-12-02, pack 2.1.0) and predates the merged features, so it is not the base | unchanged: tip `12f6da4` (2026-12-05 19:40) |
| `packVersion` on the base | 2.5.0 → new version **2.6.0** (no sibling branch F-014, F-019, F-034, F-037, F-049 is higher) | 2.5.0 on the base and on F-014, F-019, F-034, F-037 to F-042, F-049 → **2.6.0**. Superseded by code gate decision 1: F-014 takes 2.6.0, F-017 takes **2.7.0** at the rebase. No test reads this row any more (pr feedback 1 item d) |
| Seed files in `data/synthetic/seeds/` | 25 | 25 |
| CON-02 access plants | 3 (ACCESS-002 to 004) | 3 |
| CON-03 access plants | 2 (ACCESS-005, 006) | 2 |
| Engagers (`personaKey` `engager`) | 20 (DEC-F017-13: 10 opted in, 10 not) | 20 |

Base commit for the seed comparison (T011, re-read before T016): `12f6da4042b87cc9fee9aa3d9af9b1e57eb5b1af` (the tip of
`chore/sdd-factory-setup`, pack 2.5.0). No test reads this line any more: mid-build decision 3e replaced the commit
read with the generator's in-memory derivation, and code gate decision 2 (pr feedback 2) replaced the version read
with the literal 2.7.0 in the two version tests.

`package.json` adds no dependency (plan: "F-017 adds no package").

### Baseline commands (T004, before any code change)

- `npm ci`: exit 0 (**Observed**; allow-scripts warnings only).
- `npm run build`: exit 0, "foundation: all placeholders build-accepted".
- `npm test`: 587 files, 5,069 tests: 5,045 passed, 19 skipped, 4 todo, **1 failed**. The failure is
  `tests/contract/served-contracts.test.ts` "fr_003 no OpenAPI file under specs/ is left unlisted", naming the two
  F-017 Graph slices that the plan stage wrote. The plan predicts it ("listed in `EXCLUDED_CONTRACTS` … or the guard
  fails") and T019 fixes it. **ASSUMPTION**: this expected, plan-owned failure is not a reason for a G01 stop; every
  other suite passed. The baseline count is 5,045 passing tests.

## Decisions the build uses

DEC-F017-05 (limits 8,000 / 30,000 ms, 2 retries, 500 ms, breaker 5 / 30,000 ms), DEC-F017-06 (mock self-throttle 30 per
user per 1,000 ms, `Retry-After: 1`), DEC-F017-09 (change point base64url `{deltaToken, window}` ≤ 2,048), DEC-F017-10
(lifetime 4,230 min), DEC-F017-16 (oid → mock run token, `x-mock-token-kind: delegated`), DEC-F017-17 (no scope string in
code), DEC-F017-19 (attachment ceiling 4,194,304, Proposal), DEC-F017-20 (410 → `delta_expired`), DEC-F017-21 (`removed`
bypasses the privacy skip), DEC-F017-22 (per-entry lookup), DEC-F017-23 (lookup time limit 1,000 ms, Proposal).

Assumptions from tasks.md: A-T1 (deleted event through the mock's in-process store), A-T2 (410 by stubbed reply), A-T3
(read paths without retry/timeout/breaker/filter/limiter/diagnostics until T032/T036; `health()` stub returns
`unavailable`), A-T4 (calendar change and subscription operations stubbed `unavailable` until T029/T030).

## Decisions taken by default

- **ASSUMPTION D-1 (T009, `toEventChange`)**: Graph's calendar delta does not say whether a present event is new or
  changed. The connector reports `created` for every present event on a first read (`changePoint: null`) and `updated`
  on every later read; `removed` comes from `@removed`. No source decides this; it is the only reading that never
  claims more than the delta reply says.
- **ASSUMPTION D-2 (T007/T009, US7-s1, analysis U2)**: neither connector has a credential of its own (the user's
  delegated token is the only identity), so the stand-in secret store half of US7-s1 has nothing to read. T007's scan
  proves no credential and no Graph scope string is in `connectors/outlook-*`.
- **ASSUMPTION D-3 (T009)**: an unknown attendee response is mapped to `none` rather than failing the event, and an
  unknown attachment type to `link` (listed, never read): both the most restrictive readings.

- **ASSUMPTION D-4 (T015, A-08)**: the six canary items that were network-scope and restricted lose `restricted` under
  the class caps, so they move to Retail-facing; this keeps PL-CANARIES-RESTRICTED-OR-RETAIL true and moves no canary.
- **ASSUMPTION D-5 (T015)**: the pack has no type-7 letter. The generator adds one, `MAIL-LETTER-DOC-001` (kind
  `document`, routed to SYS-002 only), which `MAIL-LETTER-001` carries as its file attachment. It is not routed to the
  documents store, so the SYS-004 and SYS-010 seeds do not change; F-008's two tests that count "routed documents"
  now count documents routed to SYS-004 (the same set as before F-017).
- **ASSUMPTION D-6 (T015)**: an Evoenergy cast person stands for one seeded hub user through the fixed `castToHubUser`
  map in `data/synthetic/config/pack.json` (EVO-001 to EVO-008: the first eight engagers by user id; EVO-009 to
  EVO-012: the strategy-and-engagement lead, regulatory manager, connections manager and gas transition lead). A copy's
  record id is the item id plus the owner's cast number (`SRC-006-U003`). The opt-in mark is every second engager by
  user id, starting with the first (EVO-001's user is opted in, EVO-002's is not).
- **ASSUMPTION D-7 (T015)**: F-048's plants contract keeps the two mock personas on every non-records access plant,
  so `plants.json` is unchanged for CON-02/CON-03. The seeded owner (EVO-001's user) and the user it is hidden from
  (EVO-002's) are in each seed record (`ownerUserId`, `plant.hiddenFromUserId`) and the answer key.
- **ASSUMPTION D-8 (T015)**: the added calendar items are dated on or before T (F-048's pack contract refuses a later
  date). Times are held in UTC (`timeZone: "UTC"`); the mock re-bases by run start minus T.
- **ASSUMPTION D-9 (T017, T018)**: fault mode `down` answers 503 `ServiceUnavailable` (Graph error body) instead of
  refusing the connection, as the mock specifications say. One listener serves every run, and it cannot refuse a
  connection before it reads the token that names the run. The connector sees the same `unavailable` outcome either
  way. T013 tests the 503. **PROPOSAL**: a person updates the "Fault modes" rows of both mock specifications at G5.
- **ASSUMPTION D-10 (T018)**: the calendar mock measures subscription expiry on the run's simulated time (the run's
  start time plus the time passed on the run's clock), because the seed's events were moved to that start time.
  Without a `Prefer: odata.maxpagesize` header a page holds up to 100 events, the contract's maximum.
- **ASSUMPTION D-11 (T017, T018)**: the engine intakes put an item only in the mailbox or calendar of a seeded
  **engager** (mail: people with role `to`; calendar: `organiser` and `attendee`), as the mock specifications say.
  A person is matched by hub user id, by cast id (`EVO-nnn`, through `outlook.castToHubUser`) or by F-043's
  `sim.engagerNN@` address. A new meeting starts at the played time and lasts 60 minutes; `calendar.end` sets the end
  to the played time, never before the start. The rest are refused with a reason, never dropped.
- **ASSUMPTION D-13 (T021)**: the answer key keeps each mail and calendar pack item's own entry and adds one entry per
  seed record, keyed by the record id (`SRC-006-U003`), with `seededBackends`, `ownerUserId` and `connectorTests`; the
  two fault fixtures of each seed name their `fault`. The opt-in summary is the entry `OUTLOOK-CALENDAR-OPT-IN`. A plant
  that is also privacy-marked says `skipped` for its owner too, because no route returns it.
- **ASSUMPTION D-12 (T017, T018)**: each Outlook mock run is made for the fixed persona `MOCK-TEST-PERSONA`; the
  seeded users act through the per-user tokens the mock issues on that run.
- **ASSUMPTION D-14 (T023, T024)**: (a) a `getAttachment` reply that is not a `fileAttachment`, although the list said
  it was, is `bad_data` (nothing returned). (b) A decoded content above the ceiling is refused with the same rule id
  as a listed size above it, `attachment_too_large`. (c) The gateway takes the simulated token map (`tokenFor`) as an
  optional second argument; without it, the user's own token is sent unchanged (sandbox). A user the map does not know
  gets an empty token, so the connector refuses `unauthorised` before any request, never another user's token.
  (d) The connector's Graph client is a public read-only property, so the test harness can watch requests leave; no
  hub code uses it.
- **ASSUMPTION D-15 (T026)**: the calendar connector checks each event's structure against the contract with its
  privacy marking set aside, then applies the privacy skip to the original marking. A malformed event is rejected and
  counted in `rejectedCount` (T-FLT-04: the mock's malformed event has no marking and a numeric subject); a well-formed
  event with a missing or unknown marking is skipped and counted in `skippedCount` (T-PRV-02, DEC-F017-21). Neither is
  returned. Without this order the malformed fixture would be counted as skipped, not rejected.
- **ASSUMPTION D-16 (T026, A-T4)**: the four stubbed calendar operations that act for a user (`readChanges`,
  `setUpSubscription`, `renewSubscription`, `removeSubscription`) apply the common refusals before refusing
  `unavailable`, so T025's "no token → `unauthorised` on every calendar-reaching operation" holds from T026 on. They
  send nothing. A list cursor is base64url JSON of Graph's skip token and the window; on another window it is
  `bad_data` naming `cursor`.
- **ASSUMPTION D-17 (T028 to T030)**: (a) The engine has no cancel action, so T-CHG-01 cancels an event through the
  mock's in-process store, as A-T1 deletes one; such a change is read back by `readChanges` but not notified.
  (b) The only 410 in the calendar contract is the delta read's `SyncStateNotFound`, so the vendor table maps 410 to
  `bad_data` `delta_expired` directly. (c) `setUpSubscription` reads the Graph error **code** (an enum the contract
  declares, never the message) to tell `address_check_failed` from another 400. (d) A refused notification entry's
  diagnostic has outcome `refused:<ruleId>` and a fresh request id (a notification carries none until F-018).
  (e) Client states are compared as SHA-256 digests with `timingSafeEqual`, so length does not show in the timing.
  (f) A delta page with neither a next link nor a delta link is `bad_data`. (g) Correction to a T028 test before it
  passed: the set-up case first asserted `expiresAt` after the wall clock; the run starts at anchor T and the mock
  measures expiry on the run's simulated time (D-10), so it now asserts after T. No assertion was removed.
- **ASSUMPTION D-18 (T031, T032)**: (a) T-FLT-01 to T-FLT-03 time the connector with faked `setTimeout`, `clearTimeout`
  and `Date`, and give the 429, the 10,000 ms reply and the 503 at the connector's edge (`onSend`), so each wait is
  exact; the mocks' own fault modes are tested in T012/T013 and used, on the real clock, in T-CHG-04 and T-OPT-02.
  (b) Every request is retried as DEC-F017-05 says, the subscription POST, PATCH and DELETE included, as T032 says
  ("every Outlook request"). A repeated set-up after a lost reply could leave a second subscription the caller never
  learns of; it expires within 4,230 minutes and what it sends is refused `unknown_subscription`. (c) The breaker counts
  per request, as F-005 and F-007 do, with jitter on the back-off and `throttled` when `Retry-After` is longer than the
  budget left. (d) T-OPT-02 now runs the mock's throttled and down modes through real retries (about 4.5 s each), so
  that one test has a 30 s limit; no assertion changed. (e) The test-only `stateReport()` returns `limiterCounts: {}`
  until T036 adds the limiter.
- **ASSUMPTION D-19 (T033)**: (a) The mail connector sends GET requests only, with no body, so T-DCF-01's mail half
  is tested at F-002's filter with the mail connector's own class list, and by checking every mail request leaves with
  no body. (b) No port operation builds a body with seven classes, so the calendar half drives the connector's one body
  gate (`callGraphWithBody`) by name from the test, inside the connector's own `run`, and reads what leaves at the
  client edge (`onSend`, which now shows the JSON). The mocks log no body field, so "reaches the mock" is read at that
  edge; the calendar mock also refuses any subscription field it does not know. (c) T-LOG-01 takes the content to look
  for from the seed's Graph form (subject, body content, addresses, names, the first 40 characters of attachment bytes).
  (d) The FR-014 docs check passed for CON-02 on its first run; CON-03 lacks four items in its own words (T037).
- **ASSUMPTION D-20 (T036)**: (a) The request id is the caller's `requestContext.requestIdentifier` when it fits
  `client-request-id` (letters, digits and hyphens, at most 64); otherwise the call gets a new UUID, so it is still
  traced; it is not refused, because the contract lists no such refusal. Every request and retry of one call sends the
  same id. (b) The limiter counts one per request (a mail attachment read is two), keyed by the user's reference, and is
  checked before the breaker, as the contract orders. (c) `health()` is `available` only when a TLS connection to the
  configured address succeeds, with the request's certificate check and lowest version, and the breaker lets calls
  through; nothing is sent over the connection. The mocks' `down` mode answers TLS, so `health()` turns `unavailable`
  there once five calls have opened the breaker, which is what T-HLT-01 checks. (d) A call diagnostic's outcome is
  `success` or the failure category; a refused notification entry keeps `refused:<ruleId>` and now carries the call's
  request id rather than a new one (D-17d changed). (e) The calendar connector's private `send` (added at T032) was
  renamed `callGraph`, because T-OPS-02 forbids method names beginning `send`; the T032 run did not include the
  contract file, so this was not seen then. No test was changed for it.
- **ASSUMPTION D-21 (T034, T035)**: (a) The probe's Outlook mocks run on a run manager of the probe's own, on free
  loopback ports, not on the started system's manager: a second Outlook mock on that manager would replace the engine
  intake of the system's own Outlook mocks. The probe still runs inside `npm run probe` of the started system.
  (b) The users are, for each placeholder scope, the user holding that scope alone who owns items for the most
  sub-doors (network: EVO-002's user; retail-facing: EVO-001's user). (c) The seed has one file attachment the
  connector reads (EVO-001's letter), so only EVO-001's user tries `mail-attachment` as the owner, and EVO-001's user
  has no other user's attachment to try. Before the test first passed, its per-user check was changed to say so: every
  user tries the other four doors as a non-owner; across the run every door is shown working for an owner and tried by
  a non-owner. **PROPOSAL**: a second file attachment in the pack for another scope (F-003 owner) would let both users
  try all five doors both ways. (d) A list or change read is cut to the entries naming the target before it is
  classified, because F-043's read rule counts any non-empty reply as a reach, and the user's own events would.
  (e) The run passes only if every owner attempt reaches its item and every non-owner attempt is refused; a
  `not-tested` non-owner attempt (an error reply) is not a pass. (f) The report file
  (`<probeReportId>.outlook-doors.json`) holds persona, sub-door, side and result only, after the content guard.
  (g) The offline run includes every `tests/**/outlook-*.test.ts` file, so it failed until T016 was decided.
  Corrected by pr feedback 1 item j: the offline run now leaves out the two named pack-version cases by test name,
  so T-OFF-01 reports only network-related failures (see "Code gate decision 1").
- **ASSUMPTION D-22 (T039 full run)**: two older tests failed on F-017's own files in the first full run, and both
  were fixed without removing an assertion. (a) F-001's `foundation-scan` reads `token: "<text>"` in any test as a
  secret. F-017's tests held invented delta values (`deltaToken: "abc"`, `"a".repeat(2_000)`) and a gateway token
  value. The delta values are now named constants (`INVENTED_DELTA` and kin), and the token value starts
  `test-only-`, the scan's own allowance. The scan was not changed. (b) F-043's `local-start-simulation` expected a
  `mock-<SEED>` ready line for every seed. CR-F017-02 (ADR-F017-02, approved at G3; T019) replaces the parts for
  `sys-002` and `sys-021` with `outlook-mail` and `outlook-calendar`. The test now expects those two names for those
  two seeds, so every seed still needs exactly one ready serving part. This is the T014 rule ("change the F-043 tests
  only to the new outcome, removing no assertion") applied to a test that T014 did not list. T019's full
  `npm test` was not run at T019 (see its line), so the conflict was first seen here.

## Mid-build decisions applied (`S/review/midbuild-decisions.md`, coordinator under DLG-001, G10)

The decisions were written at 20 of 40 tasks. This run found them unrecorded at T039 and applied them then (2026-12-05, between 20:21 and 20:27; the single times were not observed):

| # | Decision | What was done | Evidence (**Observed**) |
|---|---|---|---|
| 1 | Health: `unavailable` when the TLS connect fails or the breaker is open | Built at T036 (D-20c); `contracts/outlook-ports.md` lines 22 and 47 now say so; D-9 stays a **PROPOSAL** for G5 | T-HLT-01 passes |
| 2 | Pack version not decided mid-build; keep 2.5.0, raise no pin | Kept. T019's "`npm test` passes in full" is **not met**: `tests/unit/all-seeds-pack-version.test.ts` and `tests/integration/outlook-mock-seed.test.ts` ("puts both Outlook seeds at the pack version the notes record") fail, and `outlook-offline` with them | full run, T039 line |
| 3a | Read `CON03_SUBSCRIPTION_LIFETIME_MINUTES` (max 4,230) | `settings.ts` `checkedLifetime`, `index.ts` reads it; CON-03 §2 and §6 name the setting (reverses T037 row 1) | new case in `outlook-settings.test.ts` failed first (1 of 21), then 21 passed |
| 3b | `run.time.now()` for the self-throttle | both mock servers | `outlook-{mail,calendar}-mock` 38 passed |
| 3c | Clear or unref the 10 s subscription timer | `addressEchoes` clears it in `finally` | as 3b |
| 3d | OM-02 tokens and OM-05 assertions in the calendar mock test | added the mail test's token cases (none, JWT, F-004 style, another run, `ErrorAccessDenied`) and OM-05: lifetime under the cap kept, renewal by another user 404, one body with one entry per subscription with exactly the six fields, `http://` refused, `localhost` accepted | passed on first run: they cover built behaviour. The `http://` case first asserted 403; the contract's `^https://` pattern makes it 400, so the assertion was corrected before it passed |
| 3e | Replace the git-commit and notes-table reads with the generator's derivation | `outlook-mock-seed.test.ts` compares the other seeds with `buildPackFiles` in memory (leaving out `packVersion` and the identity seed's run counter `generationId`); `outlook-seeds.test.ts` counts engagers from the identity seed through `directoryRecordsOfSeed`. **ASSUMPTION D-23**: the version read (`recordedNewPackVersion`) stays, because decision 2 keeps the two version tests failing until the coordinator decides; replacing it would make them pass with no decision. **Superseded** by pr feedback 1 item d: `expectedNewPackVersion()` reads the base's `config/pack.json` from git and adds one minor | 6 of 7 pass; the one failure is decision 2's |
| 3f | Guard `applyOutlookClassCaps` against items with another target | such an item now stops the generator, naming the item and target | `tests/unit/outlook-class-caps.test.ts`: 2 of 4 failed first, then 4 passed; the in-memory build still derives every seed |
| 3g | `Object.hasOwn` for two plain-object lookups | `createSimulatedOutlookTokens` (`oid` → run token) and `seededUserOfPerson` (engine person id → user) | `tests/unit/outlook-own-key-lookups.test.ts`: 8 of 8 failed first (`constructor` and kin found a value), then 8 passed |
| 3h | Times; failing-first runs for T020's scan and T014's T-MODE-02 | Times corrected earlier (T011–T016 lines). Mutation checks: a temporary file under `mocks/outlook-mail/` naming `answer-key.json` made T-KEY-02 fail (1 of 2), removed, 2 passed; `CONNECTOR_MODE_SETTING` temporarily skipping `CON03` made T-MODE-02 fail, restored, passed | both runs in the same window |
| 3i | List `start-system.ts` under T019 | see the T019 progress line | — |
| 3j | Split long files and nested ternaries, or give reasons | the one nested ternary (`applyOutlookClassCaps`) is now two named functions; the reasons for the three files over 300 lines are under "How to read this change" | lint 0 |
| 4 | Continuing past T016 was acceptable | noted | — |

## T037 differences (written specifications and architecture §10 against the built code)

| # | Document | Said | Built code | Change |
|---|---|---|---|---|
| 1 | CON-03 §2 | setting `CON03_SUBSCRIPTION_LIFETIME_MINUTES` | at T037 there was no such setting, so the document was first changed to "fixed". Mid-build decision 3 asks for the setting, so the code now reads it (1 to 4,230, default 4,230) | document names the setting again (corrected after T039) |
| 2 | CON-03 §2 | no `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` | the factory reads it (T003, DEC-F017-23) | added |
| 3 | CON-03 §6 | attempt limit, budget, breaker and retries in one combined row | the same values | split into the rows CON-02 has; lookup time limit and health rows added |
| 4 | CON-03 §7 | 401/403/404/429/5xx/no reply "as CON-02 §7" | the same mapping | written out; limiter-full row added |
| 5 | CON-02 §3, §6, §7, §11 | health "TLS connect"; limiter and diagnostics briefly | T036: TLS connect and breaker closed; limiter per request before the breaker; diagnostic fields | stated in full |
| 6 | architecture §10.4 S3 | the engine cancels a meeting | the engine has no cancel action; T-CHG-01 cancels one in the store | sequence corrected |

Operation names, the other limits, the error mapping and the "cannot prove" lists matched. §10.1 to §10.3 and the other six sequences match the built components.

## Blocked: T016 pack version (stop note, G01; decided 6 Dec 2026, see "T016 decided" below)

**Blocked.** T016 sets `packVersion` to 2.6.0 (DEC-F017-14). Three approved contracts of other features pin the
version: `specs/006-access-model/contracts/access-answer-key.schema.json` (`"const": "2.5.0"`),
`specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json` and
`directory-change-records.schema.json` (`{"const": "2.5.0"}`). With 2.6.0 the generator stops
(`directory-changes-answer-key-invalid`). The implement guardrails forbid editing another feature's `specs/` folder,
and changing those pins changes another feature's public contract, so neither option is mine to take.
- **What I did**: generated every seed at **2.5.0** (written in this worktree, not committed) with F-017's changes, so all other tasks
  could go on. `packVersion` in `config/pack.json` is 2.5.0. T016 is **not ticked**.
- **What fails until a person decides**: `tests/unit/all-seeds-pack-version.test.ts` (expects the recorded 2.6.0) and
  `tests/integration/outlook-mock-seed.test.ts` "puts both Outlook seeds at the pack version the notes record".
- **PROPOSAL**: a change request like F-013's (`specs/013-record-screens-framework/change-requests.md`, rows 1 to 3)
  raising the three pins to `"2.6.0"`, approved by F-006's and F-009's owners. Then set `packVersion` to 2.6.0 and run
  `npm run generate` and `npm run validate`; the two tests above then pass with no other change.
- **Who decides**: the tech lead and the owners of F-006 and F-009 (G5).

### T016 decided (convergence feedback 1, 6 Dec 2026; G10)

`S/review/convergence-feedback-1.md` item 1 (`808d62318865`) records the product owner's decision "One bump, F-014
first", written by the coordinator under DLG-001. It answers `governance/stops/2026-12-05-017-converge-before-g5.md`.

- **Decision**: F-014 alone takes pack 2.6.0. F-017 keeps **2.5.0** on this branch and does not change the F-006 or
  F-009 schema pins. F-017's version is assigned when it merges (the next minor at merge, DEC-F017-14), decided by the
  coordinator at the code gate. The PROPOSAL above (raise the pins to 2.6.0 here) is withdrawn.
- **Base re-read** (2026-12-06, **Observed**): `chore/sdd-factory-setup` is still at `12f6da4` with `packVersion`
  2.5.0, so the seed-file count, plant counts and engager count read at that commit (Base values table) still hold.
- **What T016 did** (2026-12-06, **Observed**): `data/synthetic/config/pack.json` `packVersion` is `2.5.0`; no seed,
  generated file or other feature's contract was changed. T016 is ticked on this decision.
- **Expected failures on this branch only** (named by the decision): `tests/unit/all-seeds-pack-version.test.ts`, and
  the "puts both Outlook seeds at the pack version the notes record" case in `tests/integration/outlook-mock-seed.test.ts`.
  Both compared the seeds with the version in the Base values row (2.6.0, still the T004 reading).
  `tests/integration/outlook-offline.test.ts` failed only because its child run contained the same `outlook-mock-seed`
  case; it was not a third failure of its own.
- **Correction (pr feedback 1, 6 Dec 2026).** This section first said: "At merge the coordinator sets the row and
  `packVersion` to the assigned version, runs `npm run generate` and `npm run validate`, and the two tests then pass."
  **That was not true.** The generator stops on any version other than the one the F-006 and F-009 contracts pin (see
  "Blocked: T016"), and after F-014 those pins read 2.6.0, so the next minor (2.7.0) needed a second pin change that no
  decision had authorised or given an owner. The written decision is "Code gate decision 1" below: F-017 takes 2.7.0,
  the pins move under CR-F017-05, and the merge waits for the conditions listed there. The two tests now assert the
  literal 2.7.0, not the Base values row (item d, as amended by code gate decision 2).
- **Identity seed unchanged**: `sha256 data/synthetic/seeds/sys-001.json` =
  `e325f29b242c64079dd18dc4b0fa4ce191278f5faa216dc745dc47c955df93da`, the `seedSha256` of the reviewed GEN-010
  (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml`) and the same as the base commit
  `12f6da4` (**Observed**, 2026-12-06 11:36).

### Code gate decision 1 (pr feedback 1, 6 Dec 2026)

`S/review/pr-feedback-1.md` (`fe0815199037`) is the code gate decision the pr review's blocking finding asked for
(`S/reviews/pr-review.md`, `6aad6da5a072`). It was written by the coordinator agent under DLG-001 and follows the
product owner's ruling "One bump, F-014 first". Recorded here as **Source** (pr feedback 1, item number):

1. **Pack version**: F-017 takes **2.7.0**, the next minor after F-014's 2.6.0. It does not share 2.6.0: FR-032 needs
   one version per pack content, and F-014's 2.6.0 seed is already reviewed (GEN-012).
2. **Pins**: when F-017 is rebased on the merged F-014, it raises the `packVersion` const in
   `specs/006-access-model/contracts/access-answer-key.schema.json` and the two F-009 contracts from 2.6.0 to 2.7.0.
   This is **CR-F017-05** (`S/change-requests.md`, status Proposed), accepted by the coordinator for the F-006 and F-009
   owners under DLG-001 (the CR-F014-07 pattern), for re-approval at G5 by a person.
3. **Merge order and conditions**: F-017 merges only after F-014 has merged. Before merge:
   - F-017 is rebased on the base;
   - `data/synthetic/config/pack.json` is set to 2.7.0;
   - `npm run generate`, `npm run validate` and `npm test` all pass;
   - the version tests assert the literal 2.7.0 and pass (added by code gate decision 2, pr feedback 2);
   - the coordinator reviews the regenerated `sys-002` and `sys-021` seeds and the answer-key diff;
   - the product owner records the version-only directory review for the new `sys-001` generation (human-only; the
     coordinator names the file and the sha).
4. **Accepted at this gate**:
   - the snapshot commit history, squash-merged as `feat(F-017)`, as in earlier features;
   - the expected failure of the two pack-version tests on this branch only, until step 3;
   - the four plan documents changed by T002, T003 and mid-build decision 1 (`plan.md`, `data-model.md`,
     `threat-model.md`, `contracts/outlook-ports.md`), re-approved here.
5. **Carried, not blocking**:
   - gitleaks and Spectral are not installed, so a person runs them at G5 (`S/sandbox-handoff.md` §3);
   - the "worth fixing" items are done (this round, items c to h below);
   - F-018 must take the gateway reference only from the validated token's `oid` (`S/sandbox-handoff.md` §5).

**What this round did** ("Do now"; no version change: the pack stays 2.5.0 and `sys-001` stays byte-identical to
GEN-010). All **Observed**, 2026-12-06:

| Item | What was done | Evidence |
|---|---|---|
| (a) | This section; the "T016 decided" claim corrected above; the Base values row and the base-commit line marked as no longer read | — |
| (b) | `S/change-requests.md`: CR-F017-05, status **Proposed**, the three pin edits as before/after rows, to be made only at the rebase. No pin was changed | the three pins still read 2.5.0 (`git grep packVersion`) |
| (c) | `tests/integration/outlook-access-plants.test.ts` T-CAN-01 calendar: the owner's read must be `success` (it was `continue` with no assertion) | passes. **Mutation check**: the owner reading a copy id the mock does not hold made it fail ("SRC-007-U005 as its owner: expected 'failure' to be 'success'"); reverted, 4 of 4 pass |
| (d) | `tests/support/outlook-seed-files.ts`: `recordedNewPackVersion` (a regex over a notes table row) replaced by `expectedNewPackVersion()` = `nextMinorVersion(basePackVersion())`. `basePackVersion` reads `data/synthetic/config/pack.json` at `git merge-base HEAD <base>`; the base is `chore/sdd-factory-setup` unless `F017_BASE_REF` names another. Both version tests use it; the `outlook-mock-seed` case is renamed "puts both Outlook seeds at the base's pack version raised by one minor version" | both still fail as accepted: "expected '2.5.0' to be '2.6.0'" (base 12f6da4 is 2.5.0). After the rebase on a base at 2.6.0 they expect 2.7.0. **Superseded** by code gate decision 2 (below): the helpers are removed and both tests assert the literal 2.7.0 |
| (e) | `data/synthetic/mail-calendar-forms.ts` (526 lines) split: `mail-forms.ts` (mail half, 127), `calendar-forms.ts` (calendar half, 115), `outlook-seed-common.ts` (what both share, 130), and `mail-calendar-forms.ts` (class caps, added items, the dispatch, config and opt-in, reconciliation context; 194). The shared record fields are built once (`commonRecordFields`), in the same key order. The three mock imports point at the halves | `npm run generate` (864 items) left every tracked seed, generated file and the answer key byte-identical (`git status` clean under `data/synthetic/`); `npm run validate` passed; `sha256 sys-001.json` = `e325f29b242c…` (GEN-010) |
| (f) | PROPOSAL accepted: `connectors/outlook-calendar/subscription-operations.ts` (104 lines) holds `setUpSubscription`, `renewSubscription`, `removeSubscription` and their helpers. The connector still runs each inside its own `run` and lends it `refuseCaller`, `refuseOptedOut`, `callGraph` and `callGraphWithBody` (`subscriptionSteps()`), so the refusal order, limiter, breaker, filter and diagnostic are unchanged. The connector is 502 lines (was 563) | `outlook-calendar-subscriptions` 10 of 10 pass; full run below |
| (g) | `tests/contract/seed-routing.test.ts`: the six-level nested ternary replaced by `schemaCheckFor(targetSysId)` with early returns | 7 of 7 pass |
| (h) | G5 pack §1 (last snapshot `565ffc7`, not `93662b3`) and §4 (the existing test files changed, all listed) corrected | — |
| (i) | `S/sandbox-handoff.md` §5: F-018 takes `reference` only from the validated token's `oid`; §3: the T016 row states decision 1 and gitleaks is listed for a person | — |
| (j) | `tests/integration/outlook-offline.test.ts`: the child run gets `--testNamePattern` matching every test but the two named pack-version cases, and a second case checks that the pattern leaves out exactly those two names | offline run passes (2 of 2, 42 s) |

**Checks for this round** (2026-12-06, all **Observed**):
- `npm run lint` 0, `npm run type-check` 0, `npm run build` 0 ("foundation: all placeholders build-accepted").
- `npm run generate` (864 items) and `npm run validate` ("Pack validation passed"): no tracked data file changed.
- `python3 governance/scripts/check_graph_scopes.py`: `GRAPH SCOPE CHECK PASSED: 0 problem(s)`.
- `python3 governance/scripts/check_residency.py`: `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded
  location(s)` (SYS-002 and SYS-021 among them, OI-03).
- The feedback asked for `/usr/bin/python3` first on PATH. Changing PATH needs a permission this session does not
  have, so the session's `python3` was used: a uv environment that has PyYAML. Both checks passed with it, directly and
  inside `npm test`.
- `npm test` (12:08, 192 s): 625 files, 623 passed, **2 failed**; 5,356 tests passed, 2 failed, 19 skipped, 4 todo.
  The two failures are the accepted pack-version cases only: `all-seeds-pack-version` "is F-017's pack version …"
  and `outlook-mock-seed` "puts both Outlook seeds at the base's pack version raised by one minor version", each
  "expected '2.5.0' to be '2.6.0'". `outlook-offline` passes. No load-timing failures in this run.
- gitleaks and Spectral: **not run** (not installed); a person runs them at G5 (item 5).
- `check_gate.py --feature 017 --gate G4`: fails only with G3 STALE for `data-model.md`, `plan.md`, `threat-model.md`
  and `contracts/outlook-ports.md`, the four documents item 4 re-approves.

**Not done, with reasons** (Reviewer note): RD-04 still has two files over 300 lines.
`outlook-calendar-connector.ts` (502) is the `CalendarPort` class with its refusal order, limiter, retry and
diagnostic in one place; the free helpers below the class (window, cursor and entry sorting, about 110 lines) could move
too, but neither the review nor this feedback asked for it, and A1 rule 10 asks for the smallest change.
`mocks/outlook-calendar/server.ts` (414) is unchanged for the reason under "How to read this change". The reviewer may
ask for either in the rebase step.

### Verification repair attempt, 2026-12-05 ~20:45 (prompts/fix-failures.md): no change made

- **What the driver saw (Observed)**: `.sdd-verify/verify.exit` = 254 and `verify.log` empty. The test command starts with
  `npm ci --silent`, which exits 254 without writing anything. A plain `npm ci` run again in this worktree succeeded
  (317 packages), so the empty log comes from the install step in the driver's run and does not show the test result.
- **Rerun here (Observed)**: `npm run lint` 0, `npm run type-check` 0, `npm test` → 622 files passed, 3 failed
  (5354 tests passed, 3 failed). The three failures are the T016 ones above and nothing else:
  `tests/unit/all-seeds-pack-version.test.ts` (expected 2.6.0, got 2.5.0), `tests/integration/outlook-mock-seed.test.ts`
  "puts both Outlook seeds at the pack version the notes record", and `tests/integration/outlook-offline.test.ts`
  (its child run includes that same case).
- **Why I did not fix it**: the blocker is still there. The F-006 and F-009 contracts still pin `"const": "2.5.0"`.
  The only fixes are to raise those pins, which changes another feature's approved contract, or to lower the tests'
  expected version, which weakens a test. Neither is allowed here. This still needs the human decision above.

## First failing run

| Test task | Test file(s) | First run result | Notes |
|---|---|---|---|
| T001 | `tests/contract/outlook-contract-files.test.ts` | 2 of 5 failed (strict mode refused `x-data-class`) | fixed in the test, not the contract |
| T005 | `tests/unit/outlook-ports.test.ts` | file failed to load: `connectors/outlook-mail/port.ts` missing | passes after T008 |
| T006 | `tests/unit/outlook-{mail,calendar}-mapping.test.ts` | both files failed to load: `mapping.ts` missing | pass after T009 |
| T007 | `tests/unit/outlook-settings.test.ts` | file failed to load: `settings.ts` missing | passes after T009 except the two TLS 1.1 cases (no Graph client yet; T023, T026) |
| T010 | `tests/contract/outlook-seeds.test.ts`, `outlook-seed-counts.test.ts` | 24 of 32 failed on the 2.5.0 seeds (no owner, no content type, restricted records, no opt-in) | pass after T015 |
| T011 | `tests/integration/outlook-mock-seed.test.ts`, `tests/unit/all-seeds-pack-version.test.ts`, `tests/integration/mock-seed-loader.test.ts` | mock-seed file failed to load (no mocks); version test expects 2.6.0; owner test failed | the 2.6.0 cases wait for T016 (blocked, see below) |
| T012 | `tests/integration/outlook-{mail,calendar}-mock.test.ts` | both files failed to load (no mocks) | pass after T017, T018 |
| T013 | `tests/integration/outlook-mock-state.test.ts`, `tests/security/outlook-mock-security.test.ts` | both files failed to load (no mocks) | pass after T018 |
| T014 | `tests/integration/outlook-mocks-started.test.ts` | 6 of 7 failed (no outlook parts; T-MODE-02 passed: F-012's generic `CON\d\d_MODE` refusal already covers CON03) | pass after T019 |
| T020 | `tests/contract/outlook-answer-key.test.ts`, `tests/security/outlook-answer-key-isolation.test.ts` | 12 of 12 key tests failed (no Outlook entries); the isolation scan passed (a guard: nothing reads the key yet) | pass after T021 |
| T022 | `tests/integration/outlook-mail-read.test.ts`, `tests/unit/outlook-mail-attachment-ceiling.test.ts`, `tests/contract/outlook-mail-contract.test.ts`, `tests/integration/outlook-access-plants.test.ts` | 4 files failed (no `createOutlookMailConnector`, no `mail-gateway`); the contract-paths case passed (the contract was already right) | pass after T023, T024 |
| T025 | `tests/integration/outlook-calendar-read.test.ts`, `tests/unit/outlook-calendar-privacy-skip.test.ts`, `tests/contract/outlook-calendar-contract.test.ts`, `tests/integration/outlook-access-plants.test.ts` (calendar part) | 4 files failed (no calendar connector, `privacy-skip.ts` or `calendar-gateway`); the contract-paths case passed | pass after T026, T027 |
| T028 | `tests/integration/outlook-calendar-{changes,subscriptions,notifications}.test.ts`, `tests/unit/outlook-change-point.test.ts`, `tests/security/outlook-change-point-ssrf.test.ts` | 23 of 31 failed, the change-point unit file failed to load (no `change-point.ts`); 8 passed: the opt-out refusals (T026 stubs apply them, D-16), the list cursor and list next-link guards (T026) and the untouched-listener check | pass after T029, T030 |
| T031 | `tests/integration/outlook-faults.test.ts`, `tests/unit/outlook-stateless.test.ts` | 11 of 16 failed (no retry, breaker or `stateReport`; calendar list kept a duplicate); 5 passed: bad data on both (T026), mail duplicate (the mock keeps `internetMessageId`) and the object search (nothing kept yet) | pass after T032 |
| T033 | `tests/integration/outlook-{data-classes,request-id}.test.ts`, `tests/unit/outlook-{rate-limit,health-and-order,connector-specs}.test.ts`, `tests/security/outlook-no-content-in-logs.test.ts` | 18 of 44 failed: no filter seam or per-call diagnostic, a new request id per request, no limiter, `health()` stub, and CON-03 lacks the circuit breaker, 429 row, attempt limit and lookup time limit in its own words; 26 passed (factory and early refusal order, the mail filter classes, mail GET-only, the CON-02 docs items, no content found) | pass after T036 (docs check after T037) |
| T034 | `tests/integration/outlook-ring-fence-probe.test.ts`, `tests/integration/outlook-offline.test.ts` (with `vitest.outlook-offline.config.ts`) | probe: 4 of 4 failed (no `OUTLOOK_DOORS`; the probe line had no `outlookDoors`). Offline: first run after T035 (no earlier run); its child run failed only the four CON-03 docs cases (T037) and the 2.6.0 seed case (T016) | probe passes after T035; offline passes once T037 and T016 are done |

## Progress

- T001 2026-12-05 18:41 `npm test -- tests/contract/outlook-contract-files.test.ts` → 5 passed.
- T002 2026-12-05 18:45 `shasum -a 256 S/spec.md` → `75e5dc642c22…` (unchanged).
- T003 2026-12-05 18:46 four documents name `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, 1,000 ms; test-strategy `spec.md` row `75e5dc642c22`.
- T004 2026-12-05 18:48 `npm ci` 0, `npm run build` 0, `npm test` 5,045 passed / 1 expected failure (T019).
- T005 to T007 2026-12-05 19:05 `npm test -- tests/unit/outlook-ports.test.ts tests/unit/outlook-*-mapping.test.ts tests/unit/outlook-settings.test.ts` → 4 files failed to load (first failing run).
- T008 2026-12-05 19:08 `npm test -- tests/unit/outlook-ports.test.ts` → 5 passed.
- T009 2026-12-05 19:12 same four files → 39 passed, 2 expected failures (TLS 1.1 cases, wait for T023/T026); `npm run type-check` 0; `npm run lint` 0.
- T010 2026-12-05 19:30 `npm test -- tests/contract/outlook-seeds.test.ts tests/contract/outlook-seed-counts.test.ts` → 24 failed (first failing run).
- T011 to T014 2026-12-05 (time not observed; first written as 19:50, which is later than the clock at T033) the eight T011–T014 files → 8 files failed (first failing run; see the table).
- T015 2026-12-05 (time not observed; first written as 20:25, which is later than the clock at T033) `npm run generate` (864 items), `npm run validate` passed, `npm run reconcile` success; T010 files → 32 passed. Existing tests changed (no assertion removed): `access-answer-key`, `generator-access-users`, `framework-pack-items`, `flows-seed-reconcile`, `seed-routing`, `f008-pack` (see D-5 to D-7).
- T016 2026-12-05 (time not observed) **not done**: blocked on the version pins of F-006 and F-009 (see "Blocked: T016").
- T017 2026-12-05 19:21 `npm test -- tests/integration/outlook-mail-mock.test.ts` → 21 passed; mail parts of T013 pass (see T018 line).
- T018 2026-12-05 19:24 `npm test -- tests/integration/outlook-calendar-mock.test.ts tests/integration/outlook-mock-state.test.ts tests/security/outlook-mock-security.test.ts` → 30 passed; T011 re-basing and stale-seed cases pass (the 2.6.0 case waits for T016). D-9 to D-12.
- T019 2026-12-05 19:25 `npm test -- tests/integration/outlook-mocks-started.test.ts tests/contract/served-contracts.test.ts` → 11 passed; `npm run type-check` 0. The token map is `createSimulatedOutlookTokens` in `scripts/simulated-access-services.ts`; the gateways (T024, T027) use it. Files also changed: `scripts/local-system/start-system.ts` (the two Outlook ports in the free-port plan; mid-build decision 3i). T019's "`npm test` passes in full" is **not met** (mid-build decision 2): the two version tests wait for T016, and F-043's `local-start-simulation` needed D-22 (found at T039).
- T020 2026-12-05 19:27 `npm test -- tests/contract/outlook-answer-key.test.ts tests/security/outlook-answer-key-isolation.test.ts` → 12 failed (first failing run).
- T021 2026-12-05 19:28 `npm run generate` (864 items), `npm run validate` passed; the two T020 files and nine other answer-key test files → 129 passed. D-13.
- T022 2026-12-05 19:31 the four T022 files → 4 files failed (first failing run; see the table). D-14.
- T023 2026-12-05 19:32 same four files → all pass but `outlook-mail-read` (no gateway yet); `tests/unit/outlook-settings.test.ts` mail TLS 1.1 case passes (the calendar case waits for T026).
- T024 2026-12-05 19:33 the four T022 files → 15 passed; `npm run type-check` 0.
- T025 2026-12-05 (between 19:33 and 19:44) the four T025 files → 4 files failed (first failing run; see the table).
- T026 2026-12-05 (between 19:33 and 19:44) built with T027; see the T027 line. D-15, D-16.
- T027 2026-12-05 (between 19:33 and 19:44) T025 files with `outlook-settings` and `outlook-ports` → 44 passed, both TLS 1.1 cases included; `npm run type-check` 0; `npm run lint` 0.
- T028 2026-12-05 19:44 the five T028 files → 23 failed, 8 passed (first failing run; see the table). D-17.
- T029 2026-12-05 19:44 the T-CHG files with the T025 files → 39 passed.
- T030 2026-12-05 19:44 the five T028 files and `outlook-calendar-read` → 55 passed (one assertion corrected first, D-17); `npm run type-check` 0; `npm run lint` 0.
- T031 2026-12-05 19:46 the two T031 files → 11 failed, 5 passed (first failing run; see the table). D-18.
- T032 2026-12-05 19:47 the T031 files with the Outlook connector read, change, subscription and notification test files (not the contract files; see D-20e) → 73 passed after one test was given a 30 s limit (D-18); `npm run type-check` 0; `npm run lint` 0.
- T033 2026-12-05 19:52 the six T033 files → 18 failed, 26 passed (first failing run; see the table). D-19.
- T036 2026-12-05 19:57 every Outlook test file (35) → 288 passed, 5 expected failures: the four CON-03 docs-check cases (T037) and the 2.6.0 seed-version case (T016, blocked); `npm run type-check` 0; `npm run lint` 0. D-20.
- T034 2026-12-05 20:01 `npm test -- tests/integration/outlook-ring-fence-probe.test.ts` → 4 failed (first failing run; see the table). D-21.
- T035 2026-12-05 20:02 the probe test with `document-store-ring-fence-probe` → 12 passed; the ten other probe test files (F-043, F-007, F-013) → 65 passed; `npm run type-check` 0. Offline run (20:02, `--config vitest.outlook-offline.config.ts`) → 292 passed, 5 expected failures (T037 docs, T016).
- T037 2026-12-05 20:04 `npm test -- tests/unit/outlook-connector-specs.test.ts` → 23 passed. Differences found and fixed in the documents (the code was right in each case; see "T037 differences").
- T038 2026-12-05 20:07 `S/sandbox-handoff.md` written; every "Still open" row of `checklists/open-items.md` (OI-F017-03, DEC-F017-11, P5 lint, OI-01, OI-03, OI-04, OI-05, OI-07, OI-08, OI-09) appears with its owner and gate (checked by reading both files).
- T039 2026-12-05 20:12–20:21 **not ticked** (its test is "all commands exit 0, or a stop note is written"; `npm test`
  does not exit 0 while T016 is blocked, and the stop note is "Blocked: T016"). `npm run build` 0, `npm run lint` 0,
  `npm run type-check` 0 (20:12); `check_residency.py` PASSED (12 unrecorded, OI-03); `check_graph_scopes.py` PASSED;
  gitleaks not run. Full `npm test` (20:17, 623 files, 221 s) → 5,330 passed, 10 failed, 19 skipped, 4 todo. Expected
  (T016): `all-seeds-pack-version`, `outlook-mock-seed` 2.6.0 case, and `outlook-offline`, whose child run fails the
  same case. Not F-017 (F-017 changes neither `infra/` nor the proxy log): six Bicep cases in `tests/infra/` and F-043's
  `proxy-log` FR-028 case, plus `document-store-offline` in the earlier 20:12 run. All of them pass when run alone
  (20:21, 12 files, 77 passed), so they are **Inferred** to be load timing: each Bicep case takes about 2.7 s even
  alone. Before the run, D-22's two fixes; `foundation-scan` and `local-start-simulation` pass (20:11, 20:12). Start
  time: `local-start: elapsed-seconds=1.2` in the started system, against the 300 s budget.
  **Final run after the mid-build decisions** (2026-12-05 20:27–20:31): `npm run type-check` 0, `npm run lint` 0,
  `npm run build` 0. Full `npm test` (625 files, 184 s) → 5,354 passed, **3 failed**, 19 skipped, 4 todo; the 3 are
  the T016 ones only (`all-seeds-pack-version`, the `outlook-mock-seed` version case, `outlook-offline`). The
  load-timing failures of the earlier run did not recur. Offline run (`--config vitest.outlook-offline.config.ts`,
  38 files) → 313 passed, 1 failed, the T016 version case. T039 stays unticked for the same reason.
- T040 2026-12-05 20:22 **not ticked**: "How to read this change", "Rollback", "Support notes" and
  `S/release-notes-draft.md` are written (each section present), but the task's test, `check_traceability.py
  --stage implement`, fails on five IDs F-017 does not close: FS-CAP-06, FS-CAP-07, FS-CAP-09, FS-CAP-10 (F-018) and
  NFR-PRV-01 (privacy review), all carried in `S/sandbox-handoff.md` (same handling as F-007's T040).
- Continuation run 2026-12-05 (after 20:32): re-checked the three open tasks; nothing changed. `npm run build`,
  `npm run lint`, `npm run type-check` exit 0. Full `npm test`: 622 files passed, 3 failed, the same three T016 tests
  (`all-seeds-pack-version`, the `outlook-mock-seed` version case, `outlook-offline`). `check_residency.py` PASSED
  (12 unrecorded, OI-03); `check_graph_scopes.py` PASSED. `check_traceability.py --stage implement` fails on the same
  five IDs (FS-CAP-06, -07, -09, -10, NFR-PRV-01). T016 stays blocked by mid-build decision 2 (the coordinator decides
  the version and the F-006/F-009 pins at G5). T039 and T040 stay unticked: their tests are not met, and adding tests
  only to name IDs that F-018 and the privacy review carry would claim coverage that does not exist.
- Resume run 2026-12-06 (convergence feedback 1, G10 decision on the 2026-12-05 converge stop note):
  - T016 11:36: ticked on decision item 1. The pack stays at 2.5.0, `sys-001.json` still matches GEN-010, and no file
    was changed. See "T016 decided".
  - T039 11:49: ticked on decision item 2. In run 3 only the two named version tests failed, plus the offline run that
    contains one of them. See the convergence re-run under "Commands".
  - T040 11:35: ticked on decision item 3. The five IDs are recorded as carried or Partial, not claimed. See "Carried
    and partial IDs".
  - Mid-build decisions (item 4): already applied. See "Mid-build decisions applied".

## NFR verification and threat mapping (T039)

**NFR rows** (`S/nfr-verification-plan.md`), each with its passing test (**Observed** in this run):

| Row | Test(s) | File(s) | Result |
|---|---|---|---|
| NFR-001 TLS ≥ 1.2 | T-TLS-01 | `tests/unit/outlook-settings.test.ts`, `tests/security/outlook-mock-security.test.ts` | pass |
| NFR-002 own limiter | T-RATE-01 (test-only limit) | `tests/unit/outlook-rate-limit.test.ts` | pass; **headroom at peak is F-036's, not marked passed** (Q8, OI-07) |
| NFR-003 no tenant, no external system | T-OFF-01, T-MCK-01 | `tests/integration/outlook-offline.test.ts`, `tests/integration/outlook-mocks-started.test.ts` | T-MCK-01 pass; T-OFF-01 passes since pr feedback 1 item j (its child run leaves out the two pack-version cases, which are not about the network) |
| NFR-004 location Australia | T-LOC-01; `check_residency.py` | `tests/unit/outlook-settings.test.ts` | pass; residency check passed with the OI-03 warning (SYS-002, SYS-021 not recorded) |
| SIM-MCK-14 ready in 5 minutes | T-MCK-01 | `tests/integration/outlook-mocks-started.test.ts` | pass |
| FR-014 attempt < 10 s | T-FLT-02 | `tests/integration/outlook-faults.test.ts` | pass |
| End-to-end FS-CAP-03 measure | — | — | out of scope (F-018) |

**Threat rows** (`S/threat-model.md`): every row's test is in an F-017 test file that passed in this run:
- S-01 to S-08: T-ID-01 to T-ID-04, T-SUB-01, T-SUB-02, T-CHG-03 (SSRF), T-OPS-01, T-OPS-02.
- T-01: T-CTR-01, T-CTR-02, T-FLT-04. R-01: T-SUB-02, T-OPT-01, T-RID-01.
- I-01 to I-05: T-ACC-02 to T-ACC-04, T-PRV-01, T-PRV-02, T-LOG-01, T-MCK-06, T-DCF-01, T-STL-01.
- D-01 to D-04: T-FLT-01, T-FLT-03, T-RATE-01, T-SUB-02 (limit and lookup-time cases), T-CTR-02, T-ATT-03.
- E-01: T-ACC-*, the gateway cases. E-02: T-MODE-02, T-LOC-01.
- C-01: T-INJ-01. C-03: T-CHG-03. C-04: T-OPT-02. C-05: T-SEED-09.
- L-01 to L-07: T-ACC-03, T-EVT-01, T-PRV-01, T-LOC-01, T-LOG-01, T-OPS-01, T-OPT-01, T-OPT-02, T-CHG-01.
- **C-02 is the one row with no automated test**: its test is T-PAR-01, which a person runs in sandbox
  (`S/sandbox-handoff.md`).

The ID-to-file map was taken with `grep -roE` over `tests/` (20:09).

**Commands** (2026-12-05, this run):
- `npm run build` 0 (20:08).
- `npm run lint` 0; `npm run type-check` 0.
- `npm test` (final run, 20:27): 5,354 passed, 3 failed, all three waiting for T016; see the T039 progress line.
- `python3 governance/scripts/check_residency.py`: PASSED, 0 region problems, 12 unrecorded locations, SYS-002 and
  SYS-021 among them (OI-03), as expected.
- `python3 governance/scripts/check_graph_scopes.py`: PASSED, 0 problems.
- gitleaks: **not run**. Running `gitleaks` needs a permission this session does not have; a person runs it with
  `.gitleaks.toml`.
- **Re-run for convergence feedback 1 item 2** (2026-12-06, all **Observed**). Item 2 says every check must pass except
  the two named version tests.
  - `npm run build` 0. `npm run lint` 0. `npm run type-check` 0 (11:34–11:35).
  - `python3 governance/scripts/check_residency.py`: `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded
    location(s)` (SYS-002 and SYS-021 among them, OI-03).
  - `python3 governance/scripts/check_graph_scopes.py`: `GRAPH SCOPE CHECK PASSED: 0 problem(s)`.
  - gitleaks: **not run** (`which gitleaks` → "gitleaks not found"). A person runs it with `.gitleaks.toml`.
  - `npm test`, run 3 (11:45, 200 s): 625 files, 5,354 passed, **3 failed**, 19 skipped, 4 todo. The 3 failures:
    - `all-seeds-pack-version` (expected 2.6.0, got 2.5.0);
    - the `outlook-mock-seed` "pack version the notes record" case;
    - `outlook-offline`, whose child run failed only on that same `outlook-mock-seed` case ("Failed Tests 1").
    These are the two named tests, plus a run that contains one of them.
  - Earlier runs the same morning were not clean, for reasons outside F-017:
    - Run 1 (11:35): 4 failed. The fourth was `tests/unit/shell/use-shell-session.test.tsx` "after a 429 makes no call
      before Retry-After". It passed alone (18 of 18, 11:39).
    - Run 2 (11:39): 7 files failed. The extra four files held six `tests/infra/hosting-template-*` cases that hit
      the 5,000 ms timeout. Alone they passed (89 of 89, 11:45), but each Bicep case takes about 4.2 s, close to that limit.
    - F-017 changes nothing under `apps/web`, `infra/`, `tests/infra/` or `tests/unit/shell/` (`git diff --stat 12f6da4`
      on those paths is empty).
    - **Inferred**: these failures come from load timing in tests owned by other features. They are recorded for the
      owners of the hosting templates and the web shell. F-017 did not change those tests.
- 300 s budget: T-MCK-01 (`outlook-mocks-started.test.ts`) asserts the started system, both Outlook mocks included, is
  ready within 300 s. It passed in the T036 Outlook run and in the full run (T039 line). NFR-002 headroom is F-036's
  and is not marked passed.

## Rebase on F-014: pack 2.7.0 (pr feedback 3, 4 and 5; Observed in this session, 6 Dec 2026)

**Merge**: the coordinator committed the merge of the base (F-014, pack 2.6.0) as `1a0a5d1`. Resolution as accepted in
feedback 5: in `generate-pack.ts` the items are added in the order register items (F-014), framework items, then the
Outlook items (F-017); `docs/architecture/architecture.md` and `tests/unit/all-seeds-pack-version.test.ts` keep F-014's
register and internal-people parts and F-017's Outlook mail and calendar forms. The version test asserts the literal
`"2.7.0"`.

**Steps 2 to 5 of decision 3**

| Step | What was done | Result |
|---|---|---|
| 2 pins | `data/synthetic/config/pack.json` `packVersion` 2.7.0. `packVersion` const 2.7.0 in `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json` and `.../directory-change-records.schema.json` (CR-F017-05; titles and descriptions keep their history). `data/synthetic/config/directory-changes.json` `reviewRecordId` GEN-009-R2 → GEN-009-R3, so that an empty-log build gives the id the generator logs (the same edit F-014 made for R2) | done |
| 3 generate | `npm run generate` (srih-local-pack 2.7.0, 973 items), `npm run validate` | both passed ("Pack validation passed; showcase remains pending") |
| 3 hashes | `sys-001.json` (generation GEN-013) sha256 `e1a1dba97b4ea9ec6c1ff3f843375a307f876459e0b4875795e8f969d1bdda77`. `sys-001-changes.json` (generation GEN-009-R3, regenerates GEN-009-R2) sha256 `989c704dbdf0ee5fea3f8c995a37c29809e38b037eba87768e7218b8c74a37c5` | recorded |
| 3 diff against base | A word-level `git diff` of both files against `chore/sdd-factory-setup` shows only: `sys-001.json` 2.6.0 → 2.7.0 and GEN-012 → GEN-013; `sys-001-changes.json` 2.6.0 → 2.7.0 and GEN-009-R2 → GEN-009-R3. Nothing else changed | version fields only |
| 4 counts | `sys-002.json` 65 records, `sys-021.json` 80 records (count of `itemId`). The other 21 F-014-era seeds (sys-003 to sys-026 except those two) differ from the base only in 2.6.0 → 2.7.0 (21 changes each way) | as at the last code gate |
| 5 checks | `npm run build`, `npm run lint`, `npm run type-check`: passed. `check_residency.py`: PASSED, 0 region problems, 12 unrecorded locations (OI-03). `check_graph_scopes.py`: PASSED, 0 problems | see below for tests |

**Tests that read the old version.** Six F-014, F-013, F-009 and F-006 tests asserted the literal 2.6.0 and now assert
2.7.0, as F-014 did for 2.5.0 → 2.6.0: `framework-pack-items`, `framework-answer-key`, `register-pack-items`,
`register-answer-key`, `generator-access-pack` and `f009-pack` (all under `tests/unit/`). They pass.

**Tests that fail only because the reviews are missing.** The generator and the started system refuse a directory seed
with no review record. I did not write `governance/approvals/**` (human-owned). Needed from the product owner:
`governance/approvals/004-sign-in-with-entra/directory-review-GEN-013.yaml`, and the GEN-009-R3 review
`governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R3.yaml` (the log holds it as
`pending`). The last full `npm test` run: 76 failed tests in 59 files, every one a start of the local system or of a
child run that starts it. The message in each is "The seed GEN-013 has no review record yet" or "No mock run could be
made from seed sys-001". Files: all `tests/system/register-*.test.ts` and `record-*.test.ts`, `framework-form`,
`door-inventory`, `request-id-path`, `access-probe-*`, `elevation-routes-started`, `internal-people-sync*`,
`started-system-helper`, `start-command`; `tests/security/register-*`, `internal-people-sync-identity`, `start-token`;
`tests/integration/local-start*`, `access-started-backend`, `access-offline`, `records-offline`, `outlook-offline`,
`outlook-mocks-started`, `outlook-ring-fence-probe`, `f009-every-change-kind`, `records-seed-version`,
`start-background`. **Inferred, not Observed individually:** I read the message of one of them in full
(`register-archive`) and counted the two messages above in the whole run; I did not read every test's message.

**Offline suite** (`npm test -- --config vitest.outlook-offline.config.ts`, Observed): 38 files, 36 passed, 2 failed
(`outlook-mocks-started`, `outlook-ring-fence-probe`: both start the system and stop at the missing GEN-013 review);
303 tests passed, 11 skipped. `outlook-offline.test.ts` in the full run fails because its child run contains those two
files.

## How to read this change

**What it is.** Two connectors that act only as the signed-in user, on their own mailbox and calendar: CON-02 reads one
message the user chose to save, and a file attached to it; CON-03 reads the user's own events, changes since a point the
caller holds, and looks after change subscriptions. Both run in simulated mode against two new mocks. Nothing writes
mail or events, nothing runs with no user present, and nothing is kept between calls.

**Reading order** (about 40 minutes; each file's header says what it is for):

1. **Ports**: what a caller may ask.
   - `connectors/outlook-mail/port.ts`: `MailPort`, four operations.
   - `connectors/outlook-calendar/port.ts`: `CalendarPort`, ten operations; the caller holds the opt-in state, the
     change point and the notification lookup.
   - The contract both follow is `S/contracts/outlook-ports.md`.
2. **Mapping**: the only place Graph names meet hub names.
   - `connectors/outlook-mail/mapping.ts` and `connectors/outlook-calendar/mapping.ts`.
   - `connectors/outlook-calendar/privacy-skip.ts`: the one function every read route uses to leave out a private,
     confidential or personal event.
3. **Connectors**.
   - `settings.ts`: refuses live mode, a location that is not Australia, and plain http.
   - `graph-client.ts`: one HTTPS request; checks the reply against the contract; `canConnect` for `health()`.
   - `vendor-errors.ts`: maps a status to a shared category.
   - `outlook-*-connector.ts`: each call is `run` (one result, one diagnostic) → refusals in the contract's order →
     the limiter → `guarded` (retries, time limits, breaker).
   - `connectors/outlook-calendar/change-point.ts`: the change point as an opaque string.
   - `connectors/outlook-calendar/notifications.ts`: checks each notification entry against the caller's lookup.
   - `connectors/outlook-calendar/subscription-operations.ts`: set up, renew and remove a subscription, run by the
     connector's `run` with the connector's own refusals and Graph calls.
   - `services/bff/src/outlook/*-gateway.ts`: fill the call context from the validated token. There is no HTTP route
     yet; F-018 adds the routes.
4. **Mocks**.
   - `mocks/outlook-mail/*` and `mocks/outlook-calendar/*`: the server, the store, the access rules (a copy, early
     warning only), faults, the self-throttle, engine intake and subscriptions.
   - `scripts/local-system/system-definition.ts` starts both mocks with the system.
5. **Generator**: `data/synthetic/mail-calendar-forms.ts` (class caps, the added items, and which half derives a
   seed), then its halves `mail-forms.ts` and `calendar-forms.ts` (the Graph form of each mail or calendar seed
   record) and what they share, `outlook-seed-common.ts`; `data/synthetic/outlook-answer-key.ts`, and the changes to `derive-seeds.ts`, `seed-access.ts`, `seeded-users.ts`
   and `generate-pack.ts` (D-5 to D-7). Seeds are generated, not hand-written.
6. **Probe**: `mocks/ring-fence-probe/door-registry.ts` (five sub-door names, `probeOutlookDoors`) and
   `outlook-door-run.ts`, called from `probe.ts`.
7. **Tests**:
   - `tests/helpers/outlook-harness.ts` (both mocks, both connectors, `onSend`) and
     `tests/support/notification-receiver.ts`.
   - Then `tests/{unit,contract,integration,security}/outlook-*.test.ts`. Each file's header names its test IDs from
     `S/test-strategy.md`.
   - Older tests changed to the new outcome, with no assertion removed: the F-008, F-013 and F-043 tests in D-5 to
     D-7, T014's F-043 intake tests, and `tests/integration/local-start-simulation.test.ts`, where `sys-002` and
     `sys-021` are now served by `outlook-mail` and `outlook-calendar` (D-22).

**Files over the 300-line target (RD-04), with reasons** (mid-build decision 3j; pr feedback 1 items e and f):
- `connectors/outlook-calendar/outlook-calendar-connector.ts` (502 lines, was about 560): one class holds the
  `CalendarPort` operations, so the refusal order, the limiter and the one diagnostic per call stay in one place a
  reviewer can check against the port contract. The three subscription operations moved to
  `subscription-operations.ts` (pr feedback 1 item f, the PROPOSAL accepted). The other helpers that could stand alone
  already do (`change-point.ts`, `notifications.ts`, `privacy-skip.ts`, `mapping.ts`).
- `mocks/outlook-calendar/server.ts` (about 415 lines): the routes of one mock, in the order of the contract file. Not
  asked for by the code gate; left as it is.
- `data/synthetic/mail-calendar-forms.ts` is no longer over the target: pr feedback 1 item e split it into the mail and
  calendar halves (194 lines left).

**Plan documents T002 and T003 changed**: see "Plan documents updated" above (`plan.md`, `contracts/outlook-ports.md`,
`data-model.md`, `threat-model.md`, `test-strategy.md`). T037 changed `connector-specifications/CON-02.md`, `CON-03.md`
and architecture §10.4 S3 ("T037 differences").

**Pending spec change**: Story 1 scenario 8 wording (see "Pending spec changes"). `spec.md` is not edited; the product
owner re-approves it at G5.

**Pack version**: F-017 takes 2.7.0, but only when it is rebased on the merged F-014 (see "Code gate decision 1" and
CR-F017-05 in `S/change-requests.md`). Until then it stays at 2.5.0 on this branch and the two named version tests fail,
as the code gate accepted. The offline run leaves those two cases out, so it passes.

**Commits**: the driver's `wip(F-017)` snapshot commits are squash-merged as `feat(F-017)`, as the code gate accepted
(pr feedback 1 item 4). This feedback round made no commit.

**Requirement IDs F-017 does not close**: see "Carried and partial IDs" under the support notes.

## Rollback

Revert the F-017 merge commit. That one revert removes the connectors, gateways, mocks, probe sub-doors and tests, and
brings back the generic `mock-SYS-002` and `mock-SYS-021` parts and the base's pack version (2.5.0 today; the version
F-017 is given at merge is undone with it) with its 25 seed files. `npm run generate`
reproduces the seeds. There is no partial rollback: the seeds, the mocks and the connectors depend on each other. No data
migration, cloud resource, tenant change or permission grant is involved (plan, "Rollback"; architecture §10.6).

## Support notes

- **Mock status views** (`statusView(runId)` on each mock; counts only, never a value):
  - mail: `faultMode`, `requestCounts` by `operation:status`, `mailboxCount`, `messageCount` and `messagesByOrigin`;
  - calendar: `faultMode`, `requestCounts`, `calendarCount`, `eventCount` and `activeSubscriptions`.
  - The request log holds request id, operation, user id, outcome, origin and time; a mail entry may also hold the
    message id.
- **Diagnostic fields**, one per call (`onDiagnostic`):
  - `target` (`CON-02` or `CON-03`), `operation`;
  - `outcome` (`success` or the shared category; `refused:<ruleId>` for a refused notification entry);
  - `durationMilliseconds`, `retryCount`, `requestIdentifier` (the caller's, also sent as `client-request-id`);
  - `omittedFieldNames` (fields the class filter dropped; names only), `correlationIdentifier`.
  - No token, body, subject, address or attachment byte is in any of them (T-LOG-01).
- **What a caller sees when Outlook is down**: `unavailable`, `timeout` or `throttled`; nothing is queued.
  - `health()` turns `unavailable` once five calls in a row fail (breaker open for 30 s), or when no TLS connection can
    be made.
  - Missed calendar changes are recovered with `readChanges` from the caller's last change point.

### Carried and partial IDs (convergence feedback 1 item 3)

`python3 governance/scripts/check_traceability.py --feature 017 --stage implement --tests tests connectors mocks services`
(2026-12-06 11:35, **Observed**) ends `TRACEABILITY FAILED`. Its one finding is "Requirements without tests: FS-CAP-06,
FS-CAP-07, FS-CAP-09, FS-CAP-10, NFR-PRV-01"; it found no requirement without a task, no task without a trace ID and no
ID missing from the spec. F-017 claims none of the five:

| ID | Status in F-017 | Owner | Reason (source) |
|---|---|---|---|
| FS-CAP-06 | Carried to **F-018** (Capture) | F-018 | the capture inbox is F-018's (`spec.md` coverage row "FS-CAP-06, -07, -08, -10") |
| FS-CAP-07 | Carried to **F-018** | F-018 | notes capture is F-018's (same row) |
| FS-CAP-09 | Carried to **F-018** | F-018 | storing attachments in SharePoint is F-018's, through CON-05 (F-007) (`spec.md` FS-CAP-09 row; `docs/roadmap.md` F-018 entry). F-017's FR-004 only supplies the content |
| FS-CAP-10 | Carried to **F-018** | F-018 | the capture-rate measure is F-018's (`spec.md` coverage row) |
| NFR-PRV-01 | **Partial** | compliance owner (calendar-matching part: F-018) | it is a privacy review, not a behaviour a test can show. F-017 drafted `S/privacy-assessment.md`; the compliance owner signs the review before pilot go-live (`spec.md` NFR-PRV-01 row; `S/sandbox-handoff.md`) |

T040's test (that command passes) is therefore not met as written. T040 is ticked on the convergence feedback 1 item 3
decision, which asks for these IDs to be recorded rather than claimed. No test was added only to name an ID.
