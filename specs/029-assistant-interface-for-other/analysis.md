# Specification Analysis Report — F-029 Assistant interface for other assistants

**Ready for review**

Stage: analyze (role B07). Run 1, 2026-12-21. This step is read-only for `spec.md`, `plan.md` and `tasks.md`; none of them was changed. Protocol: `/speckit-analyze` with `prompts/analyze-report.md`.

Critical Issues Count: 0

## Inputs checked (Observed in this session)

- `check_gate.py --feature 029 --gate G3`: PASSED (WVR-001 note).
- `check-prerequisites.sh --json --require-tasks --include-tasks`: FEATURE_DIR `specs/029-assistant-interface-for-other`; `tasks.md` present.
- `check_traceability.py --feature 029 --stage tasks`: PASSED. Requirements without tasks: none. Tasks without trace IDs: none.
- Hashes: `spec.md` `0e69d7cda069` and `plan.md` `0e94880c5321` match the `tasks.md` "Sources used" table. Every file listed in `G3.yaml` (cost model, data model, plan, quickstart, research, threat model, contract, changes-to-other-features) matches its approved hash.
- `.specify/extensions.yml`: no `before_analyze` or `after_analyze` hook.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| H1 | Coverage gap | HIGH | spec.md SC-001, FR-020; tasks.md T009, T021, T022, T029; test-strategy.md SC-001 row | SC-001 says every CON-18 item, for each of the four users, matches the answer key exactly (20 × 4). No task asserts this. T-ASK-01 covers only `answered` items for users whose key class is `general`/`sensitive`. T-ASK-04 covers the six-week item. T-WRITE-01 covers the write attempts. T-LEAK-01 checks for leaks, not for a match. The 5 out-of-scope items and the 3 `ask-in-hub-*` items × 4 users are never compared with `T-C18-IT119`. T009 writes `T-C18-REFUSE` and `T-C18-FLT` expectations, but no test task reads them. | Add a sweep to T021 or T024: all 20 items × 4 users against `T-C18-IT119`, counting the cases and failing at zero. Make T015/T022 read `T-C18-REFUSE` and T029 read `T-C18-FLT`, or remove those keys from T009. |
| H2 | Constitution alignment (P10) | HIGH | tasks.md T021, T022, T024, T027; plan.md Constitution Check P10 row | P10 says a test that checks seeded records "counts the answer-key cases it ran and fails when that count is zero". The plan's P10 row commits the CON-18 tests to this. Of the tasks, only T-LEAK-03 states it. T-ASK-01 runs over a filtered set ("answered items whose key class is general or sensitive") and would pass on an empty set. The same is true of T-ASK-04, T-AUTH-02, T-CLS-02, T-WRITE-01 and T-LEAK-01/02/04. This is not CRITICAL because the tasks omit the guard rather than contradict it. | Add "counts the answer-key cases it ran and fails at zero" to each answer-key-driven test in T021, T022, T024 and T027, or make it a G4 condition binding all of them. |
| H3 | Inconsistency (test-first ordering) | HIGH | tasks.md T022, T023, T027, T029 | T029 says its tests fail because there is "no `askingAssistant` writing and no refusal entries on the route". But T022 (T-WITH-01: entry with `askingAssistant` set; T-NAME-04: one `ai-query` entry) must already pass at T023. T017/T023 already write refusal entries. After T023, F-019's fault outcomes pass straight through. In T027, `no-outbound.test.ts` (T-OUT-01, its own file) and T-WRITE-01 will pass once T023 is in place. Only the `GET …/operations` part of T-WRITE-02 fails before T028. If these tests are recorded as failing first, the P10 evidence is wrong. | List T-FLT-01, T-LOG-01, T-WRITE-01 and T-OUT-01 (and any other sub-test that passes at its first run) as **regression guards**, each with a named mutation, as T-LEAK-01 to 04 and T-FENCE-02 already are. Alternatively, move their writing before T023. |
| H4 | Governance carry-over | HIGH | plan.md DEC-F029-10; spec.md Governance flags ("review E09 … before G3"); G3.yaml (conditions: []) | DEC-F029-10 lists E04, E07, E09, E12 and E14 as "Open" and due "Before G3 approval". The spec's AI flag asks for E09 before G3 (MS-29). G3 was approved without conditions, and its notes do not mention these reviews. `reviews/` holds no E04/E07/E09/E12/E14 record (**Observed**). A builder does not arrange its own review, so no task carries them. | In the G4 decision, the approver records whether these reviews are waived to G5, are to run before implement, or were held elsewhere. |
| M1 | Coverage gap (G3 carry-ins) | MEDIUM | G3.yaml notes "For the tasks stage"; tasks.md T015, T020, T033 | Three of the G3 approval's tasks-stage items are missing or partial. (a) D-03/T-FLT-03 should state that the only store call before the token check is the one nameless refusal entry, bounded by the per-address limit. T015 does not say this. (b) The tasks should state that a question can take more than 30 s only when the name read is near its 5,000 ms limit, and that the reply is still correct (fail closed). T020 and T033 do not say this. (c) T-AUTH-04 should name an elevation route explicitly. T015 says only "at least one elevation route (authenticator at `server.ts:572-578`)". | Add (a) to T015, (b) to T033 (or T020), and (c) the concrete elevation route path to T015. Or make all three a G4 condition. |
| M2 | Coverage gap | MEDIUM | G3.yaml decision 2 (OI-F029-RATE-KEY); tasks.md T032 | The approver opened OI-F029-RATE-KEY ("revisit through a change request before sandbox mode"). T032's sandbox hand-off lists only OI-02 to OI-04 and DEC-F029-11, so the item can be lost before sandbox. | Add OI-F029-RATE-KEY to T032's list. |
| M3 | Inconsistency | MEDIUM | spec.md FR-008 ("both MUST run in this feature's simulated suite"); tasks.md T026 | T026 lets the `npm run probe` result be recorded as "Observed or `not run`". P10 says a door that returns records is also run by the access probe, and that anything not done is reported as a gap. | State in T026 that a `not run` probe is recorded as a P10/FR-008 gap for G5, never as done. |
| M4 | Ambiguity | MEDIUM | tasks.md T029 (T-FLT-01, `slow`) | The slow fault expects "answered within the budget or `timeout` per F-019". With a 10 s delay inside F-019's 28,000 ms budget, the result is fixed, but the "or" lets either outcome pass. | Fix one expected outcome, taken from the answer key (`T-C18-FLT`), which also helps with H1. |
| M5 | Coverage gap | MEDIUM | spec.md SC-004 ("0 records … across the whole run"); tasks.md T027 | T-WRITE-01 takes store snapshots only around the write attempts. No task compares the record stores before and after a full run. | Add a whole-run before/after snapshot to T-WRITE-01 or T-LOG-03. |
| M6 | Underspecification | MEDIUM | spec.md FR-015, Story 5 sc 3; tasks.md T029 (T-LOG-01) | FR-015 says a Ministerial – restricted **or ring-fenced** source that was read is logged as a read. T-LOG-01 names only "a restricted source". | Add a ring-fenced source case to T-LOG-01. |
| M7 | Inconsistency (check design) | MEDIUM | tasks.md T035 | The check `git diff --stat main -- governance .github prompts AGENTS.md` will always list legitimate branch changes: the G2/G3 approval records and the G2, G3 and G4 packs written by gate steps. It will report a false positive. | List the expected governance paths (`governance/approvals/029-…`, `governance/packs/029-…`) as allowed and fail on anything else. |
| L1 | Inconsistency | LOW | tasks.md line 24 | It cites "spec A-05" for the four fixed users. The spec's A-02 is that decision; A-05 covers seed defaults for write attempts. | Cite A-02. |
| L2 | Terminology drift (IDs) | LOW | tasks.md T018, T022, T027, T011, T024 | The tasks write `BI-013`, `BI-016`, `BI-017`, `BI-018` and `BRU-012`, where the spec writes `BI-13` and `BRU-12`. They also write `F019-FR-031` and `F019-FR-033`, which the traceability script lists as `FR-031` and `FR-033`, IDs that F-029 does not have. | Use the spec's forms; write F-019 IDs so the script does not read them as F-029 FRs. |
| L3 | Inconsistency | LOW | tasks.md T005; architecture/change-requests.md CR-F029-03 | T005 (CR-F029-05) adds the `appid` fallback in `jose-token-verifier.ts`, but the change requests assign that change to CR-F029-03 (T017). | Move it to T017, or note the CR number in T005. |
| L4 | Inconsistency | LOW | plan.md Summary item 1, Project Structure; data-model.md NCK-06/07; tasks.md T020 | The plan says NCK-01 to NCK-05 in two places. The data model and T020 have NCK-01 to NCK-07. | Align at the next plan edit. |
| L5 | Inconsistency | LOW | tasks.md T008, T010; spec.md scope table | The tasks tag SYN-EXT-05, which the spec marks "Not applicable". | Drop the tag, or note why. |
| L6 | Sources | LOW | tasks.md "Sources used" | The table omits the constitution (2.0.0) and `G3.yaml`, which the tasks rely on (DEC-F029-12, the G3 notes). | Add both. |

Overflow: none (17 findings).

## Run 2 (after G4 feedback round 1; tasks.md revised, 37 tasks, still within 40)

Re-checked against the revised `tasks.md` (Observed: `check_traceability.py --feature 029 --stage tasks` PASSED, no requirement without a task, no task without an ID, no ID outside the spec). The independent tasks review is not re-run by the author; a reviewer does that.

| Finding | Status | Where |
|---|---|---|
| H1 | Resolved | T021 SC-001 sweep (20 × 4 = 80, fails at zero or short); `T-C18-REFUSE` read by T015, T022; `T-C18-FLT` by T029; T009 lists the reader of each key |
| H2 | Resolved | Prerequisite 7; the count-and-fail-at-zero wording is in T015, T021, T022, T024, T027, T029 |
| H3 | Resolved | Exception paragraph; T024, T027, T029 name each guard and its mutation |
| H4 | Resolved | Prerequisite 6: E04, E07, E09, E12, E14 ran before implement; findings applied; E09 and E12 run again at G5 |
| M1 to M3, M5 to M7 | Resolved | T015, T020, T033 (M1); T032 (M2); T026 (M3); T027 (M5); T029 (M6); T035 (M7) |
| M4 | Resolved | T029 takes one outcome per fault mode from `T-C18-FLT` |
| L1, L3, L6 | Resolved | line 24; T005; Sources table |
| L2 | Partly | `BI-` and `BRU-` forms fixed. `F019-FR-031` and `F019-FR-033` kept: the traceability script requires them as IDs of this feature's spec |
| L4 | Open, by design | Plan wording; recorded for the next plan edit in T035 |
| L5 | Not changed | `SYN-EXT-05` stays on T010: the traceability script lists it as a requirement without a task otherwise |

Critical Issues Count after run 2: 0 (the single current count; the line at the top).

## Coverage summary

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T007, T021, T023 | |
| FR-002 | Yes | T021, T023 | |
| FR-003 | Yes | T021, T023 | |
| FR-004 | Yes | T021, T023 | |
| FR-005 | Yes | T015, T017, T022, T023 | |
| FR-006 | Yes | T022, T023, T024 | |
| FR-007 | Yes | T007, T019, T020, T022, T023 | |
| FR-008 | Yes | T025, T026 | M3 |
| FR-009 | Yes | T027, T028 | H3 |
| FR-010 | Yes | T004, T015, T017, T018, T022, T023 | |
| FR-011 | Yes | T027, T028 | H3 (T-OUT-01 cannot fail first) |
| FR-012 | Yes | T016, T018 | |
| FR-013 | Yes | T007, T021, T023 | |
| FR-014 | Yes | T029, T030 | M4, H3 |
| FR-015 | Yes | T006, T029, T030 | M6, H3 |
| FR-016 | Yes | T005, T012, T013, T014 | |
| FR-017 | Yes | T008, T010 | |
| FR-018 | Yes | T008, T010, T011 | |
| FR-019 | Yes | T008, T010 | |
| FR-020 | Yes | T008, T009 | H1 (REFUSE/FLT keys unused) |
| FR-021 | Yes | T008, T011 | |
| FR-022 | Yes | T031, T032 | M2 |
| FR-023 | Yes | T003, T004, T005, T015, T017 | M1 (c) |
| FR-024 | Yes | T002, T012, T013, T014, T021, T023 | |
| FR-025 | Yes | T024 | |
| FR-026 | Yes | T016, T018, T034 | |
| FR-027 | Yes | T016, T018 | |
| FR-028 | Yes | T024 | |
| FR-029 | Yes | T022, T023 | |
| FR-030 | Yes | T021, T023 | |
| NFR-001 | Yes | T012, T033 | |
| NFR-002 | Yes | T016, T018, T034 | |
| NFR-003 | Yes | T031, T032 | Sandbox half by a person |
| NFR-004 | Yes | T033 | Deferred (P-01; WVR-PERF-01 record pending); M1 (b) |
| SC-001 | Partial | T021, T024 | H1 |
| SC-002 | Yes | T021, T022 | |
| SC-003 | Yes | T024 | |
| SC-004 | Partial | T027 | M5 |
| SC-005 | Yes | T015, T022, T027 | |
| SC-006 | Yes | T027 | |
| SC-007 | Yes | T029 | |
| SC-008 | Yes | T029 | |
| SC-009 | Yes | T008 | |
| SC-010 | Yes | T031 | |
| SC-011 | Yes | T024 | |
| SC-012 | Yes | T024 | |
| SC-013 | Yes | T015 | |

Requirements with no task: **none**.

## Constitution alignment

- No violation found. H2 (P10 zero-count guard) and H3 (P10 first-failing-run evidence) are places where the tasks underspecify P10. They do not conflict with it, and each closes with a wording change or a G4 condition.
- P13 and P21 are not applicable (no screen); the plan states the reason. P5 contract parse and lint are carried as DEC-F029-08 → T002, as the plan says.
- Tasks against plan: no contradiction found. The task file list, the CR mapping (except L3), the phase order and the 40-task limit (37 tasks) match the plan and DEC-F029-12.

## Unmapped tasks

None. Every task carries at least one requirement ID. T001 and T036 are record-only (no test), by design.

## Metrics

- Total requirements: 34 (FR-001–FR-030, NFR-001–NFR-004); success criteria: 13 (all buildable).
- Total tasks: 37.
- Coverage: 34 of 34 requirements have at least one task (100%). 11 of 13 SCs are fully covered; 2 are partial (SC-001, SC-004).
- Ambiguity count: 1 (M4).
- Duplication count: 0.
- Critical issues count: 0.
- By severity: CRITICAL 0, HIGH 4, MEDIUM 7, LOW 6.

## Next actions

- No CRITICAL issue, so G4 is not blocked by rule. H1 to H3 are wording changes to `tasks.md` (to tick boxes only after approval, so make them before G4 or as written G4 conditions). H4 needs the approver's written decision.
- To fix H1–H3, M1–M7 and L1–L6 in the tasks, re-run `/speckit-tasks` with this report as input, or edit `tasks.md` by hand. Then re-run `/speckit-analyze`.
- L4 is a plan wording fix for the next plan edit; it does not need a G3 re-approval now.

Would you like me to suggest concrete remediation edits for the top 7 issues (H1–H4, M1–M3)? Nothing is changed until a person says so.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/plan.md` | G3-approved | `0e94880c5321` |
| `specs/029-assistant-interface-for-other/tasks.md` | tasks stage | `a2ad6ae99ea7` |
| `specs/029-assistant-interface-for-other/test-strategy.md` | G3 stage | `3c22b980a1d3` |
| `specs/029-assistant-interface-for-other/data-model.md` | G3-approved | `ac040c5488dd` |
| `specs/029-assistant-interface-for-other/architecture/change-requests.md` | G3 stage | `f423b3f90916` |
| `governance/approvals/029-assistant-interface-for-other/G3.yaml` | 2026-12-21 | `87226f4d4bc2` |
| `.specify/memory/constitution.md` | 2.0.0 | `afe2b91f4295` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
