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

The gate check is expected to report G3 STALE for these plan documents only (tasks.md "Stale approvals").

## Base values (T004; re-read before T016)

| Value | T004 (Observed) | Re-read before T016 |
|---|---|---|
| Base branch | `chore/sdd-factory-setup` (the branch merged into `sdd/F-017` as `9dd5fec`; holds `335fc20`). Local `main` is at `3f2852e` (2026-12-02, pack 2.1.0) and predates the merged features, so it is not the base | unchanged: tip `12f6da4` (2026-12-05 19:40) |
| `packVersion` on the base | 2.5.0 → new version **2.6.0** (no sibling branch F-014, F-019, F-034, F-037, F-049 is higher) | 2.5.0 on the base and on F-014, F-019, F-034, F-037 to F-042, F-049 → **2.6.0** |
| Seed files in `data/synthetic/seeds/` | 25 | 25 |
| CON-02 access plants | 3 (ACCESS-002 to 004) | 3 |
| CON-03 access plants | 2 (ACCESS-005, 006) | 2 |
| Engagers (`personaKey` `engager`) | 20 (DEC-F017-13: 10 opted in, 10 not) | 20 |

Base commit for the seed comparison (T011, re-read before T016): `12f6da4042b87cc9fee9aa3d9af9b1e57eb5b1af` (the tip of
`chore/sdd-factory-setup`, pack 2.5.0). `tests/integration/outlook-mock-seed.test.ts` reads it from this line.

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

## Blocked: T016 pack version (stop note, G01)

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
| T028 | | | |
| T031 | | | |
| T033 | | | |
| T034 | | | |

## Progress

- T001 2026-12-05 18:41 `npm test -- tests/contract/outlook-contract-files.test.ts` → 5 passed.
- T002 2026-12-05 18:45 `shasum -a 256 S/spec.md` → `75e5dc642c22…` (unchanged).
- T003 2026-12-05 18:46 four documents name `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, 1,000 ms; test-strategy `spec.md` row `75e5dc642c22`.
- T004 2026-12-05 18:48 `npm ci` 0, `npm run build` 0, `npm test` 5,045 passed / 1 expected failure (T019).
- T005 to T007 2026-12-05 19:05 `npm test -- tests/unit/outlook-ports.test.ts tests/unit/outlook-*-mapping.test.ts tests/unit/outlook-settings.test.ts` → 4 files failed to load (first failing run).
- T008 2026-12-05 19:08 `npm test -- tests/unit/outlook-ports.test.ts` → 5 passed.
- T009 2026-12-05 19:12 same four files → 39 passed, 2 expected failures (TLS 1.1 cases, wait for T023/T026); `npm run type-check` 0; `npm run lint` 0.
- T010 2026-12-05 19:30 `npm test -- tests/contract/outlook-seeds.test.ts tests/contract/outlook-seed-counts.test.ts` → 24 failed (first failing run).
- T011 to T014 2026-12-05 19:50 the eight T011–T014 files → 8 files failed (first failing run; see the table).
- T015 2026-12-05 20:25 `npm run generate` (864 items), `npm run validate` passed, `npm run reconcile` success; T010 files → 32 passed. Existing tests changed (no assertion removed): `access-answer-key`, `generator-access-users`, `framework-pack-items`, `flows-seed-reconcile`, `seed-routing`, `f008-pack` (see D-5 to D-7).
- T016 2026-12-05 20:25 **not done**: blocked on the version pins of F-006 and F-009 (see "Blocked: T016").
- T017 2026-12-05 19:21 `npm test -- tests/integration/outlook-mail-mock.test.ts` → 21 passed; mail parts of T013 pass (see T018 line).
- T018 2026-12-05 19:24 `npm test -- tests/integration/outlook-calendar-mock.test.ts tests/integration/outlook-mock-state.test.ts tests/security/outlook-mock-security.test.ts` → 30 passed; T011 re-basing and stale-seed cases pass (the 2.6.0 case waits for T016). D-9 to D-12.
- T019 2026-12-05 19:25 `npm test -- tests/integration/outlook-mocks-started.test.ts tests/contract/served-contracts.test.ts` → 11 passed; `npm run type-check` 0. The token map is `createSimulatedOutlookTokens` in `scripts/simulated-access-services.ts`; the gateways (T024, T027) use it. Full `npm test` runs at the end (see the status).
- T020 2026-12-05 19:27 `npm test -- tests/contract/outlook-answer-key.test.ts tests/security/outlook-answer-key-isolation.test.ts` → 12 failed (first failing run).
- T021 2026-12-05 19:28 `npm run generate` (864 items), `npm run validate` passed; the two T020 files and nine other answer-key test files → 129 passed. D-13.
- T022 2026-12-05 19:31 the four T022 files → 4 files failed (first failing run; see the table). D-14.
- T023 2026-12-05 19:32 same four files → all pass but `outlook-mail-read` (no gateway yet); `tests/unit/outlook-settings.test.ts` mail TLS 1.1 case passes (the calendar case waits for T026).
- T024 2026-12-05 19:33 the four T022 files → 15 passed; `npm run type-check` 0.
- T025 2026-12-05 19:40 the four T025 files → 4 files failed (first failing run; see the table).
- T026 2026-12-05 19:44 T025 files with `outlook-settings` and `outlook-ports` → all pass but the gateway case; both TLS 1.1 cases pass. D-15, D-16.
- T027 2026-12-05 19:45 the same six files → 44 passed; `npm run type-check` 0; `npm run lint` 0.

## How to read this change

(T040 fills this section.)
