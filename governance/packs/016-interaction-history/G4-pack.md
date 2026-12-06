Ready for review

# G4 pack — F-016 Interaction history — task list

## 1. What you are approving

SHA-256 of each file as it is now (**Observed**: `shasum -a 256`, this session).

| File | SHA-256 |
|---|---|
| `specs/016-interaction-history/tasks.md` | `73e7b3ac1c2e388b8c67ab7293a5eac3aad74e254df3212f896c0a7dd369fc08` |
| `specs/016-interaction-history/analysis.md` (report, not approved content) | `e4e1a5848a733658bd6a3c5518226b792ad9bdfd50241747360f0114a6857e4d` |

G3 was valid at the start of this step (**Observed**: `check_gate.py --feature 016 --gate G3` → `GATE CHECK PASSED`,
with the WVR-001 single-approver notice).

## 2. Summary in five lines

- 40 tasks (the G3 cap) in 14 phases. TS-01 (the contract parse, T001) comes first and its fixes (T002) come second, as G3 requires.
- Phases follow dependency, not story number: Foundational CRs (mock before connector) → pack 2.8.0 (US10) → timeline block (US8) → US1, US2, US3, US4, US5, US6, US7, US9, US11 → closing tasks.
- Every build task has a test task before it, and the first failing run is recorded as Observed (P10). Each of the seven G3 items has its own test-first task.
- No task writes a human-owned file. CI goes to `pipeline/proposed/`, and the Graph register change (OI-F016-08) is handed to a person.
- Analysis: **Critical Issues Count: 0**. Three HIGH, five MEDIUM and five LOW findings. All of them can be fixed inside existing tasks.

## 3. Trace coverage

- **Observed**: `check_traceability.py --feature 016 --stage tasks` → `TRACEABILITY PASSED`. No requirement is without a task, no task is without a trace ID, and no task ID is missing from the spec.
- **Inferred** (analysis): 51 of 51 requirements (FR-001 to FR-035, NFR-001 to NFR-003, SC-001 to SC-013) have at least one task, so coverage is 100%. The full table is in `analysis.md`.
- **Not run**: build, test, lint, type check, scan, residency and Graph-scope checks. This stage writes no code.
- **Not run**: `.specify/scripts/bash/check-prerequisites.sh`. It is not executable here, and running it through `bash` needed an approval this session did not have. The feature folder was read directly.

## 4. Review results

The analysis is in `analysis.md`, with a copy at `governance/packs/016-interaction-history/analysis-report.md`. No independent E-review was run in this step.

| ID | Severity | Finding |
|---|---|---|
| I1 | HIGH | `tasks.md` says DEC-F016-09 (CR-F016-06) was approved at G3. The G3 record says it is open. T007 still changes F-017's calendar mock and connector. |
| I2 | HIGH | `tasks.md` says Q6 is "built as the restrictive default and tested both ways". Option A, the G3 interim choice, is the broader reading, and only option A is tested. |
| C1 | HIGH | Constitution P7 kept-reply rule: there is no test that a repeated `Idempotency-Key` from a caller who is now refused gets no kept reply and is logged. |
| I3 | MEDIUM | T015 says the filters are wired in T029. They are wired in T027. |
| C2 | MEDIUM | No task adds the F-016 surface rows to `ring-fencing-surfaces.ts`. T008 only widens the `builtBy` type. |
| C3 | MEDIUM | No task writes TS-02's "no extra interaction or timeline route" assertion. |
| U1 | MEDIUM | T013's `git diff` check has no defined baseline. |
| I4 | MEDIUM | The plan still lists DEC-F016-01 to -08 and -10 to -12 as "Open, G3". The G3 record does not name them. |
| I5 to I7, U2, A1 | LOW | ID forms (BRU-003 against BRU-03), one wrong SC citation, spec ordering (OI-F016-07), indirect SC table, spec status header. |

## 5. Assumptions and open questions

| ID | Item | Owner |
|---|---|---|
| DEC-F016-09 | Calendar-event sources (CR-F016-06). Until it is approved, the restrictive `source_unavailable` default applies. Decide whether T007 may build the CR now (see I1). | Privacy and compliance owner |
| Q6 | Relationship Owner "owned stakeholders": option A is interim. Confirm or change it before G5 (see I2). | Product owner |
| DEC-F016-01 to -08, -10 to -12 | Confirm they were approved with G3 (see I4). | Product owner, architect, security lead |
| OI-F016-01 to -11 | As in `checklists/open-items.md` | As listed |

## 6. Changes since last approval

This is the first G4 for F-016. The analyze step changed no artifact.

## 7. Agent self-check

- **Followed:** A1, A4 and A6, and role B07. The analyze step was read-only for `spec.md`, `plan.md` and `tasks.md`.
- **Files written:** `specs/016-interaction-history/analysis.md`, `governance/packs/016-interaction-history/analysis-report.md` and this pack. No human-owned file was edited.
- **Extension hooks:** `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hook.
- **Stop events:** none.
- **INJECTION-SUSPECT:** none.

## 8. Recommendation

**This is the agent's recommendation, not a decision.** There is no critical finding, so G4 is not blocked. The agent recommends approving G4.

**Update after tasks feedback 1 (6 Dec 2026)**: the findings in section 4 (I1, I2, C1, I3, C2, C3, U1, I4, I5, I6, U2) are resolved in `tasks.md` (still 40 tasks). T007 builds only the `source_unavailable` default and does not change F-017; DEC-F016-09 and CR-F016-06 are "Open, product owner, before G5" (the calendar read is in `review/carried-after-CR-F016-06.md`); kept-reply repeat cases are in T021 and T034 and TS-13; Q6 option A is stated as the broader reading, with one option B test behind a rule switch in T021. See the "Resolved" table in `analysis.md`. The hashes in this pack are those of the files as left.

Waiting for human decision on G4.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | G3-approved | `0981013fa7a1` |
| `specs/016-interaction-history/tasks.md` | for G4, after tasks feedback 1 | `73e7b3ac1c2e` |
| `specs/016-interaction-history/test-strategy.md` | as on this branch | `a891dc698cd9` |
| `specs/016-interaction-history/analysis.md` | after tasks feedback 1 | `a960ff589e4e` |
| `governance/approvals/016-interaction-history/G3.yaml` | 2026-12-06 | `b5a2c4d4b6ef` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed (read only) |
