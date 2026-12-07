Ready for review

# G4 pack — F-050 Design system and modern UI theme — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001). Revision 2, after tasks feedback 1.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/050-design-system-and-modern/tasks.md` (revision 2, 40 tasks) | `9825d229594cf443517f890dac8990f2415cf1ec6ed2746f4058f290f58f2100` |
| `specs/050-design-system-and-modern/analysis.md` (also copied to `analysis-report.md` in this folder) | `ea7de2fc1710fd9a714a0d721f800a3f99c5033ee3bff9cb376ea15fd381942e` |
| `specs/050-design-system-and-modern/review/moved-to-F-051.md` (work carried to the follow-up feature) | see file |
| `specs/050-design-system-and-modern/spec.md` (coverage table only; requirements untouched) | `ea5835680ebf47e74ea4015575176f53ac622820614c5c351869d72bad83f4d5` |

`plan.md` (`70e7e881c8bd`) is the approved version and is unchanged.

## 2. Summary in five lines

- **40 tasks** (T001 to T040), at the project cap (bd04161); revision 1 had 68. Phases: contracts and before-screenshots
  → tokens, contrast report and profile setting → pack 2.7.0 (US9) → trust facts and card view (US2) → primitives,
  motion, density and the shell theme (US1, MVP) → record-page patterns (US10) → people directory (US3) → style guide
  (FR-045, FR-052) → proof (US8) → closing.
- **Moved to F-051** (proposed "Design system families for work items and the feed"): US4 work record, US5 light
  social feed, US6 keyboard shell and Ctrl-K, US7's adoption guide, with T-11 and T-12. Their task text is in
  `review/moved-to-F-051.md`. The roadmap entry is the product owner's to add (`features.yml` is human-owned).
- Every requirement F-050 keeps has a failing-test task before its build task. All seven G3 conditions are still carried
  (table at the top of `tasks.md`). Test-first is kept in joined tasks: the test part is run and seen to fail first.
- Analysis: **0 Critical**; C1, C2, C6 to C10 fixed in `tasks.md`; C4, C5 carried to F-051; C3, C11 to C14 are spec
  wording; C17 and C18 are new (see section 5).
- No new package, service, door, table or field; the three CRs approved at G3 are applied in T002, T010 and T015.

## 3. Trace coverage

Covered with a test task before a build task: every FR, NFR and SC id except those carried to F-051: FR-020, FR-021,
FR-029 to FR-041, FR-044, SC-010 and SC-011, and the shell, board, matrix and feed parts of FR-007, FR-019 and FR-049.
`spec.md`'s scope coverage table marks them "carried to F-051"; `tasks.md` "Coverage" shows them the same way. The
traceability script reads task lines only, so it lists the carried ids as requirements without tasks (analysis C17).

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 050 --gate G3` | not run in this revision (no interpreter available to the session); passed in revision 1 |
| `check_traceability.py --feature 050 --stage tasks` | not run in this revision; expect the carried list of C17 |
| Task count | 40 (**Observed**: `grep -c` of task lines in `tasks.md`) |
| Read against the files | no task id above T040 is referenced; every id in a task line was kept from revision 1 (**Observed** by search) |
| Independent tasks review | pass 1 (before this revision) found 0 blocking issues except the 68-task cap, now met |
| build, test, lint, type check, scan | not run (tasks stage; no code changed) |

## 5. Assumptions and open questions

| ID | Question | Owner | When |
|---|---|---|---|
| F-051 | Add the roadmap entry for F-051 (drafted by the coordinator) | product owner | before F-051 starts |
| C17 | The traceability script will list the carried ids as untraced; accept as the carried list? | tech lead | G4 |
| C18 | `spec.md` changed (coverage table only), so G2 is stale; re-approve G2 with G4? | tech lead | G4 |
| C3, C11–C14 | Spec wording to align at the next spec change | spec owner (product owner) | next G2 change |
| ASSUMPTION | The style guide page and its sample (FR-045, FR-052) stay in F-050 with F-050's sections, because the US10 and US3 patterns, the build-state control (G3 condition 6b) and the motion tests need it; the feedback keeps "the style guide page shows only what F-050 builds". The conversation list (FR-061, a Story 10 pattern) also stays | tech lead | G4 |
| OI-F050-08 | New glossary terms (common theme, family, token tiers, primitive, trust strip, themed screen) | glossary owner | **G4** |
| OI-F050-01 to -07 | Carried from G3, unchanged | as in `checklists/open-items.md` | as listed |
| P5 | Contract lint (Spectral) stays Open for the tech lead before G5 (G3 condition 5) | tech lead | before G5 |
| C16 | `tasks.md` and the new files are not committed by this stage | person or sdd driver | before approving G4 |

## 6. Changes since last revision

`tasks.md` rewritten in place from 68 to 40 tasks (joined: T003 from old T003 and T004; T006 from T007 and T008; T008
from T010 and T011; T013 from T016 and T017; T015 from T019 and T020; T017 from T022, T023 and T024; T024 from T030 and
T031; T025 from T032 and T033; T028 from T036 and T038; T032 from T052 and T053; T033 from T056 and T057; T035 from
T059 and T061; T037 from T062 and T063; T038 from T064 and T065; T040 from T066 and T068), the shell theme (old T050)
kept as T021, the style-guide specs trimmed to F-050's sections, and the closing tasks adjusted. New:
`review/moved-to-F-051.md`. Edited: `spec.md` status column of the coverage table, `analysis.md` and its copy,
this pack.

## 7. Agent self-check

- A1, A4 and A6 followed. No human-owned file was edited: `spec.md` is the feature's own file and only its coverage
  table changed, as the feedback told me to.
- The author self-check for tasks and analyze was applied: tests first, behaviour assertions, no human-owned file
  written by a task, each task names ids, files and test, task numbers match the dependency sections, one critical
  count in one place.
- No stop event. No injection suspect.

## 8. Recommendation (agent's, not a decision)

Approve G4 after `tasks.md`, `moved-to-F-051.md` and the `spec.md` table edit are committed and G2 is re-approved
for the table edit. F-051 should be on the roadmap before F-050 merges.
