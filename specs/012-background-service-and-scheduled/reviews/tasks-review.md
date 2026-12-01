# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` and `analysis.md` against E05 and the Tasks and analyze list in `prompts/author-self-check.md`, and checked each finding of pass 1 against the current files. `tasks.md` hashes to `c0d211e3b59c`, the hash `analysis.md` cites (**Observed**). `check_traceability.py --feature 012` passes (**Observed**). `check_gate.py --gate G3` reports only `plan.md` and `data-model.md` as STALE (**Observed**). That is expected: tasks feedback 1 told the author to change them. The person re-approves them with G4. `test-strategy.md` (TS-03, TS-39) also changed in the same feedback; list it with them.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| Blocking: unset-profile start-up refusal and `kind` field missing (T009, T055, T062) | **Fixed.** T009 adds `kind`; T055 has cases (1a) and (3a); T062 refuses on `kind`; `data-model.md` lines 19, 150-156 and TS-39 match. |
| Blocking: OI-01 rebase timing differs between plan and tasks | **Fixed.** `bdacbb6` is an ancestor of `HEAD` and SYS-011 lists `general` (**Observed**). Plan lines 77, 287 and 349, `tasks.md` line 5 and T008 agree: T008 only confirms. |
| T001 downloads at run time | Fixed: offline parse, `spectral: not run`. |
| T061 cites T078 | Fixed: T077. |
| Phase 9 range omits T098 | Fixed. |
| T047, T063, T083, T085 test and code together | Fixed: failing run recorded first; T085 names the expected gaps. |
| T050 "or" reason | Fixed: exact reason per caller kind. |
| T061 hard-coded rate limit | Fixed: `JOB_CONTROL_RATE_LIMIT_PER_MINUTE`. |
| ID collisions (OI-02, P-01/P-02) | Fixed: "plan OI-02", "TM P-0n", "spec P-02". |
| T086 repeats the T047 timing; T088/T089 trace IDs; `BRU-012`; Sources hashes | Fixed (T088/T089 keep FR-001 and NFR-INT-09 for the traceability script; analysis note 2 says so). |
| P20 condition | Fixed: T095 and G4 pack section 6 carry it. |
| T071 counts by reference | Fixed: asserts the three counts in its own code. |

## Blocking
None.

## Worth fixing
- `tasks.md` T050 and `data-model.md` line 158: the mapping of refusal reasons to caller kinds (scenario-engine and test-runner give `caller-kind-not-allowed`; hub-user and ust-support give `not-hub-administrator`) is a **Proposal** that no approved source states. The analysis flags it as R1. The approver confirms it by approving G4. It is a decision for a person, not a defect.
- `tasks.md` T088 and T089 carry trace IDs (FR-001, NFR-INT-09) only to satisfy `check_traceability.py`. Harmless, and disclosed in the analysis.

## Assumed defaults for the approver

| Item | Default | Where |
|---|---|---|
| Refusal reason by caller kind | As in T050 | `data-model.md` line 158, analysis R1 |
| Re-approve with G4 | `plan.md`, `data-model.md`, `test-strategy.md` | changed by tasks feedback 1 |
| P20 condition | No business job uses hold-aside until DEC-F012-02 closes | G4 pack section 6 |

## Checked and found sound
- **Coverage**: all 19 FR, 4 NFR and 8 SC have at least one build task and one test task; the coverage table and `analysis.md` agree (31 of 31). Baseline IDs without a task each have a reason and a carrying feature (T097).
- **Tests first**: in every story the test tasks come before the build tasks. Each states what a caller observes (a status code, a refusal, a count, a log search).
- **E05-3 and 4**: the down, slow, throttled, bad-data and duplicate faults are covered (T040, T041, T067, T068). A down audit log gives 503 (T050, T070). Each access rule has a grant and a refusal (T050, T070, T026, T027, T084).
- **E05-5**: the connector has contract tests, one per fault, a data-class filter test (T037) and a request-identifier test (T024, T051). Loss on failure is covered by T065, T068 and T071.
- **E05-6 and 7**: fixtures are synthetic. T090 lists what a person must run in sandbox mode. Simulated results are labelled early warning, and restart evidence is labelled Inferred (T069).
- **Human-owned files**: no task writes under `governance/`, `prompts/`, `.github/`, `AGENTS.md` or `CLAUDE.md`. T002, T057 and T094 route needed changes to `implementation-notes.md`. No new dependency.
- **Safety defaults**: the live mode is refused (T027, T045). A client or unset profile with the mock-token verifier is refused (T055, T062). Nothing imports `mocks/` or `tests/stand-ins/` (T057). Nothing leaves the client (T079).
- **Analysis report**: one critical count (0), in one place, consistent with the findings table and the traceability result.
