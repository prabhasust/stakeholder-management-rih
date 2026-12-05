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

## First failing run

| Test task | Test file(s) | First run result | Notes |
|---|---|---|---|
| T001 | `tests/contract/outlook-contract-files.test.ts` | 2 of 5 failed (strict mode refused `x-data-class`) | fixed in the test, not the contract |
| T005 | `tests/unit/outlook-ports.test.ts` | file failed to load: `connectors/outlook-mail/port.ts` missing | passes after T008 |
| T006 | `tests/unit/outlook-{mail,calendar}-mapping.test.ts` | both files failed to load: `mapping.ts` missing | pass after T009 |
| T007 | `tests/unit/outlook-settings.test.ts` | file failed to load: `settings.ts` missing | passes after T009 except the two TLS 1.1 cases (no Graph client yet; T023, T026) |
| T010 | | | |
| T011 | | | |
| T012 | | | |
| T013 | | | |
| T014 | | | |
| T020 | | | |
| T022 | | | |
| T025 | | | |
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

## How to read this change

(T040 fills this section.)
