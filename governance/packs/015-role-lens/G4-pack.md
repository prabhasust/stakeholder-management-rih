Blocked

# G4 pack — F-015 Role lens — prepared by agent for human review

**Gate G4 is blocked by one Critical finding (C1).** Do not approve G4 until `tasks.md` has been fixed and analyze run
again. The agent does not approve and has not edited `tasks.md`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/015-role-lens/tasks.md` (not committed) | `b7512db788d3319c79a27ee39d8df784d99f81309497e281ce291095c92471a4` |
| `specs/015-role-lens/analysis.md` (copy: `governance/packs/015-role-lens/analysis-report.md`) | `65728ac1ca3759db899a1890def79776c635d9fd27c665e4c663c87df5442a36` |
| `specs/015-role-lens/spec.md` (unchanged since G2) | `f6ce17843085fe0127385148f779349dbd1d990e24ac8b7d9a4a19cd7fec085a` |
| `specs/015-role-lens/plan.md` (unchanged since G3) | `b84c204d8ea309bdbb1ba578d78bc27b7cc8554c81a9000b58e6827f0aa956d1` |

Hashes from `sha256sum` on the files as they are now (**Observed**).

## 2. Summary in five lines

- 48 tasks in 10 phases: contract check first, then the store/mock/connector, the pack and key, then US1, US3, US2, US5, US4, the door proof and the closing tasks.
- Every FR, NFR and SC has a task, and every task has trace IDs (traceability check passed, **Observed**).
- G3 notes W1 to W4 are applied (T002, T003, T014, T018, T024, T031, T033, T037).
- One Critical finding: constitution 1.6.0 P10 (answer-key cases counted, fail on 0; expected results from the key, not from rules) is missing from the tasks.
- One High finding: the interaction-count rule of FR-020 (≤ 157, seed equals pack) is ambiguous in T009 against research R-14.

## 3. Trace coverage

- Covered: FR-001 to FR-022, NFR-001 to NFR-003, SC-001 to SC-009 (34 of 34). Baseline IDs cited by the spec are carried on tasks (check output, **Observed**).
- Missing: none. SC-007's acceptance is the owner's action before G5; T028 produces the pictures.
- Weak spots (LOW): role renamed while chosen (G1); AI setting switched back on (G2); date format and reading level (G3).

## 4. Review results

| ID | Severity | Finding |
|---|---|---|
| C1 | CRITICAL | Constitution 1.6.0 P10 (amended 2026-12-08, checked at G4) requires seeded-record tests to take expected results from the answer key and to fail when they ran 0 answer-key cases. Neither `tasks.md` nor `test-strategy.md` says so. T036 ("every pack draft meeting the rules confirms"), T031 and T014 take expected results from rules. The plan's Constitution Check is against 1.5.0. |
| F1 | HIGH | FR-020 / SC-008 vs R-14: T009 asserts "≤ 157 interactions" and "seed counts equal the pack's" but does not say which set each count covers. Seed steps add rows that the reconcile does not count. |
| I1 | MEDIUM | The plan says architecture §16; the file and T045 use §23. |
| I2 to I5, G1 to G3, O1 | LOW | Other features' FR IDs used without a prefix, a wrong dependency on T008, a misused [P] marker, an over-claimed Phase 5 checkpoint, three small test gaps, and a G3 record dated 2026-12-11. |

There is no E-review verdict for this stage. Full table: `specs/015-role-lens/analysis.md`.

## 5. Assumptions and open questions

| Item | Owner |
|---|---|
| C1 fix: add the 1.6.0 P10 rule to `tasks.md` (rules section and T014, T022, T029, T031, T032, T036) | Tasks author; then re-run analyze |
| F1: which interaction set the ≤ 157 cap and the "seed equals pack" check apply to. If FR-020 meant the whole seed, this is a spec question (G02) | Product owner |
| The plan's Constitution Check is at 1.5.0, not 1.6.0. Re-approve at G5 | Architect |
| DEC-F015-02, DEC-F015-03 (real Dataverse rules before any sandbox build) | Security lead |
| SC-007 (screenshots accepted before G5) | Product owner |
| OI-F015-01 to 03, 06 to 08 (carried; none is decided by the tasks) | As in `plan.md` |
| G3 record date 2026-12-11, one day after this run (O1) | G3 approver |

## 6. Changes since last approval

This is the first G4 pack. `spec.md` and `plan.md` are unchanged since G2 and G3. The constitution moved from 1.5.0 to 1.6.0 after the plan was written (2026-12-08). That change causes C1.

## 7. Agent self-check

- Role B07. A1, A4 and A6 were followed. This stage was read-only for `spec.md`, `plan.md` and `tasks.md`. The agent wrote only `specs/015-role-lens/analysis.md` (required by `prompts/analyze-report.md`), `governance/packs/015-role-lens/analysis-report.md` and this pack.
- Checks run (**Observed**): `check_gate.py --feature 015 --gate G3` passed; `check-prerequisites.sh --json --require-tasks --include-tasks` passed; `check_traceability.py --feature 015 --stage tasks` passed.
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hook.
- No stop event. No human-owned file was edited.
- Injection suspects: none.

## 8. Recommendation (agent's recommendation, not a decision)

**Reject G4 for now.** Fix C1 and F1 in `tasks.md`: the change is small and needs no edit to the spec or plan. If you wish, also fix I1 to I5 and G1 to G3 in the same edit. Then re-run `/speckit-analyze` and approve G4 when it reports `Critical Issues Count: 0`.
