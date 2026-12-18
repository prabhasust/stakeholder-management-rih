Ready for review

# Specification Analysis Report — 039-dynamics-365-power-apps

Run 1, 2026-12-18, stage analyze (role B07); findings updated after tasks feedback 1 (see "Resolution after tasks feedback 1"). Read-only for `spec.md`, `plan.md` and `tasks.md`; none of them was changed. Prepared by the agent for human review; it is not an independent review and decides nothing.

Critical Issues Count: 0

## Inputs checked

| Check | Result |
|---|---|
| `python3 governance/scripts/check_gate.py --feature 039 --gate G3` | **Observed** `GATE CHECK PASSED` (WVR-001 note) |
| `.specify/scripts/bash/check-prerequisites.sh --json --require-tasks --include-tasks` | **Observed** spec, plan and tasks present |
| `python3 governance/scripts/check_traceability.py --feature 039 --stage tasks` | **Observed** `TRACEABILITY PASSED`; requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none |
| Hashes cited by `tasks.md` for `plan.md`, `test-strategy.md`, `data-model.md`, `spec.md` | **Observed** all match the files in this checkout |
| `DEC-F039-F042-FAIL-CLOSED` in `governance/decisions/DECISIONS.md` | **Observed** present (2026-12-18), lifts the G2 "OI-01 before plan" condition |
| Catalogue SYS-015 | **Observed** `data_classes: []` (OI-01 still open, as the tasks assume) |
| Extension hooks `before_analyze` / `after_analyze` | none registered |

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| H1 (resolved, see "Resolution after tasks feedback 1") | Inconsistency (task order) | HIGH | `tasks.md` T001, T003, T036; `tests/contract/served-contracts.test.ts`; `scripts/local-system/served-contracts.ts` | T001 requires `npm test` to pass on the base and says to **stop with a G01 note** if it fails. The guard `served-contracts.test.ts` fails on any `*.openapi.yaml` under `specs/` that is not listed. The three F-039 OpenAPI files already sit in `specs/039-…/contracts/`, and `served-contracts.ts` lists none of them (**Observed**: 0 matches for `039`). T003 itself says the guard "is expected to fail on this branch". So T001 will stop the run, and if it does not, `npm test` stays red from T001 to T036, which conflicts with AGENTS.md's "run all five before saying a task is done". The guard failing on the base is **Inferred** from the code: it was not run because `node_modules` is not installed in this checkout | Before G4 approval, change T001 so it records the guard's known failure on the F-039 contract files as the expected base result (not a stop). Also say in T003 that tasks T004 to T035 are "done" with that one known failure recorded under "Hand-offs". Or move the BFF contract's listing earlier. Tech lead to choose |
| M1 | Inconsistency (spec vs plan) | MEDIUM | `spec.md` Clarifications Q9, A-09, FR-013 last bullet, OI-01 row, Story notes "Expected results and OI-01"; `plan.md` "G2 carry-ins" | The spec still says closing OI-01 is a G3 entry condition and that "the plan does not start while it is open". The plan and tasks follow DEC-F039-F042-FAIL-CLOSED, which lifts that condition and keeps OI-01 open. The decision is recorded by the product owner and G3 is approved, so the build is governed, but the approved spec's text is out of date | No task change. At the next spec revision, a person amends A-09/FR-013 to cite DEC-F039-F042-FAIL-CLOSED (spec edits are outside this stage) |
| M2 | Coverage gap (edge case) | MEDIUM | `spec.md` Edge Cases ("A sensitivity value is missing…"); `mock-specifications/dynamics-365-mock.md:42`; `tasks.md` T021 | The spec requires the **mock** to treat an item with no readable sensitivity as the most restrictive level (P7), as well as failing the seed check. T014/T-SEED-02 cover the seed check. No task tests how the mock behaves at run time | Add one case to T021 (and T023): a seed item with no sensitivity is visible only to its responsible person |
| M3 | Coverage gap (edge case) | MEDIUM | `spec.md` Edge Cases ("A token expires mid-read"); `tasks.md` T031, T032 | The spec requires `not signed in` with no retry under another identity. No named test covers a token that expires part way through a paged read | Add one case to T032 (paging under the view): token expiry on page 2 gives `not_signed_in`, and no further mock call is made with any other token |
| M4 | Coverage gap (edge case) | MEDIUM | `spec.md` Edge Cases ("A user has no Dynamics 365 access at all"); `tasks.md` T035 | T-IT69-VIEW checks the access plants for U1 and U2. It does not check a seeded user who can see no records. That user should get an empty result, not an error that reveals that records exist | Add a zero-visibility user case to T-IT69-VIEW, with its expected result taken from the answer key |
| M5 | Underspecification | MEDIUM | `spec.md` Story 5 sc. 5, FR-014; `test-strategy.md` T-RID-01; `tasks.md` T035 | The spec asks for the same identifier in the **web app**, BFF, connector and mock logs. T-RID-01 starts the request from a web-app *test client* and checks only the BFF, connector and mock logs. F-039 adds no screen | Have the approver accept the test client in place of the web app at G4, or state it in `test-strategy.md` at implement (listed under "Plan documents updated") |
| M6 | Terminology drift | MEDIUM | `spec.md` Edge Cases ("refuses the malformed call with 'bad data'"), FR-010; `test-strategy.md` T-FLT-11; `connector-specifications/CON-20.md:72`; `tasks.md` T044 | The spec names the `bad data` category (one of FR-010's nine errors). The tasks and the CON-20 specification expect `400 bad_request`, which is not one of the nine | Have T047 or T052 state that `bad_request` is the HTTP form of category `bad_data` and test that mapping. Or change the expected value to `bad_data` |
| L1 | Ambiguity | LOW | `tasks.md` T049; `test-strategy.md` T-PROBE-01 | "Runs each as each probe user with a `power-app` token" also covers the four Dynamics routes. Those routes refuse a `power-app` token (DEC-F039-13) and give 503 today. The probe would then see only refusals there | State the token per door: `power-app` for app actions, `web-app` for Dynamics routes |
| L2 | Coverage gap (hand-off) | LOW | `spec.md` FR-024; mock and connector specifications ("added to SIM §13 through its owner"); `tasks.md` T060, T064 | No task hands the left-out behaviour lists to the SIM owner. T060's list of open items leaves this out | Add "SIM §13 additions, owner: SIM owner" to the hand-offs in T060/T064 |
| L3 | Inconsistency (trace tags) | LOW | `tasks.md` T017 (SYN-EXT-05, SYN-SEED-06, NFR-AI-11, NFR-AI-12), T031/T052 (SIM-CON-09), T053 (SIM-M365-06) | The tasks tag IDs that the spec marks **out**, or that it leaves for the reviewer to decide | Read the tags as "confirms out of scope". No change is needed if the approver agrees |
| L4 | Source drift | LOW | `spec.md` "Sources used" | The spec cites catalogue 2.7.0 as `1b2e5801a998` and constitution 1.4.0. The current catalogue is 2.7.0 `14193be7f1d5` and the constitution is 1.6.0 `b181f3125d7d` (**Observed**). The plan cites the current values | Refresh at the next spec revision |
| L5 | Constitution (P10 reporting) | LOW | `tasks.md` T002, T008, T011, T020, T029, T050 | These are regression guards, seen failing only through a mutation. P10 counts a test never seen to fail before its code as a gap for the code gate to decide. The tasks record the mutation run, which is evidence, but they do not say the guards are reported to G5 as such | In `implementation-notes.md`, list each regression guard for E06/G5 to decide. Do not report them as plain P10 passes |
| L6 | Constitution (P5 control) | LOW | `plan.md` P5 row; DEC-F039-17; `tasks.md` T003 | Contract lint is not run (Spectral is not installed). GTE-ARCH-03 is not marked passed. Already tracked, with an owner, for G5 | None for G4 |

No duplication, and no unresolved placeholder (TODO, `[NEEDS CLARIFICATION]`) was found in spec, plan or tasks.

## Coverage summary

| Requirement | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T004, T010, T013, T033, T034, T036; T009, T012, T031, T035 | |
| FR-002 | Yes | T021, T022, T036; T021, T035 | Edge case M4 |
| FR-003 | Yes | T033; T030 | |
| FR-004 | Yes | T025, T026, T047, T048; T044, T045 | |
| FR-005 | Yes | T046, T048; T043, T045 | |
| FR-006 | Yes | T011, T046–T049; T043–T045, T049 | L1 |
| FR-007 | Yes | T004, T039, T040, T042; T037, T038, T041 | |
| FR-008 | Yes | T040, T042; T038, T041 | |
| FR-009 | Yes | T042; T041 | |
| FR-010 | Yes | T033, T034, T039, T040, T047; T031, T037, T044, T054 | M6 |
| FR-011 | Yes | T010, T034, T040; T032, T038 | Edge case M3 |
| FR-012 | Yes | T033, T039, T047; T031, T037, T044, T050 | |
| FR-013 | Yes | T007, T008, T034, T040, T047; T005, T006, T030, T031, T037, T044, T056 | M1 |
| FR-014 | Yes | T034, T036, T042, T048; T032, T035, T038, T045, T054 | M5 |
| FR-015 | Yes | T033, T039; T030, T037 | |
| FR-016 | Yes | T002, T034, T040, T047, T052, T058; T002, T021, T023 | |
| FR-017 | Yes | T003, T036; T050 | |
| FR-018 | Yes | T036, T040, T042; T035, T041 | |
| FR-019 | Yes | T012, T022, T024, T026; T021, T023, T025 | |
| FR-020 | Yes | T022, T024, T026; T021, T023, T025, T032, T038, T044 | |
| FR-021 | Yes | T022, T024, T026; T021, T023, T025 | |
| FR-022 | Yes | T022, T024, T026; T021, T023, T025 | |
| FR-023 | Yes | T012, T022, T024; T012, T021, T023 | Edge case M2 |
| FR-024 | Yes | T022, T024, T052; T021, T023, T025 | L2 |
| FR-025 | Yes | T022, T024, T026; T021, T030, T037, T044 | |
| FR-026 | Yes | T028, T051; T027, T051 | |
| FR-027 | Yes | T029; T029 | |
| FR-028 | Yes | T017, T019; T014 | |
| FR-029 | Yes | T017; T014 | |
| FR-030 | Yes | T017, T019, T061; T014, T016, T021, T023, T025 | |
| FR-031 | Yes | T017, T019; T014 | |
| FR-032 | Yes | T018, T020; T015, T020, T035, T045 | |
| FR-033 | Yes | T019, T061; T016 | |
| FR-034 | Yes | T030, T037, T044 | |
| FR-035 | Yes | T053 | A person runs sandbox (P18); no agent test by design |
| SC-001 | Yes | T035, T041, T045 | Data flow proven under the test-only catalogue view until OI-01 is recorded |
| SC-002 | Yes | T032, T038, T044 | |
| SC-003 | Yes | T014 | |
| SC-004 | Yes | T015 | |
| SC-005 | Yes | T027, T051, T057 | |
| SC-006 | Yes | T030, T037, T044 | |
| SC-007 | Yes | T031, T037, T050 | |
| SC-008 | Yes | T041 | |

Requirements without tasks: **none**. Referenced NFRs (NFR-INT-02 to 13, NFR-SEC-A11, A12, L01, NFR-RF-01, NFR-AVL-11, NFR-ARC-02) each map to tasks. NFR-INT-11 is a review item and NFR-INT-12 is out of scope, both as the spec says.

Acceptance scenarios: each scenario in Stories 1 to 6 maps to a named test, except Story 5 sc. 5's web-app log (M5). Edge cases: seven of ten map to a test. M2, M3 and M4 do not.

## Constitution alignment

No MUST principle is breached. Observations:
- P10: regression-guard reporting (L5).
- P5: contract lint not run (L6, tracked).
- P7: three fail-closed edge cases are not yet tested (M2, M3, M4). They are coverage gaps, not breaches, because the plan's design already fails closed.

Every route, job and mock that F-039 adds is reached through `startSystem()` (T027, T035, T041, T045). Each door that returns records is run by the probe (T049). Answer-key-driven tests fail when they run 0 cases (P10).

## Unmapped tasks

None. Every task carries at least one FR, NFR, SC or baseline ID (traceability **Observed**).

## Metrics

- Total requirements: 43 (FR-001 to FR-035, SC-001 to SC-008)
- Total tasks: 64 (T001 to T064)
- Coverage: 100% (43 of 43 have at least one task)
- Ambiguity count: 2 (M5, L1)
- Duplication count: 0
- Critical Issues Count: 0

## Resolution after tasks feedback 1 (2026-12-18)

The coordinator rejected G4 round 1 (DLG-001) and asked for these changes. `tasks.md` was edited; `spec.md` and `plan.md` were not.

| Finding | Status | Where |
|---|---|---|
| H1 | **Resolved** (option B): T001 now lists `f039-bff.openapi.yaml` in `SERVED_CONTRACTS` and the two vendor slices in `EXCLUDED_CONTRACTS`, adds 501 stubs and a not-built list so the door checks stay green, and `npm test` is green from T001. T003 records the base after that. T001's "`npm test` passes" holds as written | T001, T003, T036, T048 |
| M2 | Resolved: run-time case "no readable sensitivity is most restrictive" | T021, T023 |
| M3 | Resolved: token expires on page 2, no further mock call | T032 |
| M4 | Resolved: zero-visibility user, answer-key value 200 with an empty list; the user is named in the key | T018, T035 |
| M5 | Stated as a PROPOSAL the approver accepts at G4; recorded under "Hand-offs" | T035 |
| M6 | Resolved: `bad_request` is the HTTP form of `bad_data`, one table, tested | T044, T047 |
| L1 | Resolved: `power-app` token on app actions, `web-app` token on Dynamics routes, plus one refusal each way | T049 |
| L2 | Resolved: "SIM §13 additions, owner: SIM owner" hand-off | T060, T064 |
| L5 | Resolved: each regression guard lists its one mutation; reported under "Regression guards" for E06 and G5 | T049, T051, T054, T064 |
| M1, L4 | Open, a person amends at the next spec revision | spec |
| L3, L6 | Unchanged (accepted reading; contract lint `not run`, DEC-F039-17) | |

Also added: the task count (64, against the usual 40) is a product owner decision held by the coordinator; nothing is split and no story is dropped. `tasks.md` lists each story's tasks so a split could be named quickly.

## Next actions

- Critical Issues Count: **0** (the one count; also stated at the top and in Metrics).
- H1 is resolved in `tasks.md`; no decision on it is left for the approver.
- The product owner decides the 64-task size before any build starts.
- M1, L4: next spec revision (a person). L3, L6: accepted as above.

## Metrics note

Task count is 64 after this round; no task was added or removed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 2026-12-05 | `8e0acd978bf1` |
| `specs/039-dynamics-365-power-apps/plan.md` | G3 2026-12-18 | `7ca24e8b5083` |
| `specs/039-dynamics-365-power-apps/tasks.md` | revised 2026-12-18 (tasks feedback 1) | `6fcf385b0069` |
| `specs/039-dynamics-365-power-apps/test-strategy.md` | G3 2026-12-18 | `ed325d7f0d8b` |
| `specs/039-dynamics-365-power-apps/data-model.md` | G3 2026-12-18 | `b917a637e934` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/decisions/DECISIONS.md` | 2026-12-18 | read only (DEC-F039-F042-FAIL-CLOSED row) |
| `prompts/analyze-report.md` | Unversioned | protocol |
