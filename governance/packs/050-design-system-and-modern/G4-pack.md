Ready for review

# G4 pack — F-050 Design system and modern UI theme — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001). Revision 1.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/050-design-system-and-modern/tasks.md` (working tree, **untracked**) | `95eb92c4e045c06116c4983c19a9353263c536bdff461754e951c44edf86bb85` |
| `specs/050-design-system-and-modern/analysis.md` (also copied to `analysis-report.md` in this folder) | `6a007495df4fe0e66020dccc4631723f9777d19322899eda77641680b548ffa5` |

Nothing else changed in this stage. `spec.md` (`4a1df4f60cc9`) and `plan.md` (`70e7e881c8bd`) are the approved
versions. The G3 check passed (**Observed**).

## 2. Summary in five lines

- 68 tasks in 13 phases, in dependency order: contract parse and before-screenshots → tokens and contrast report → pack
  2.7.0 (US9) → trust facts (US2) → primitives (US1, MVP) → patterns (US10) → people directory (US3) → work record,
  feed, shell (US4–US6) → style guide (US7) → evidence (US8) → closing.
- Every FR, NFR and SC has a failing-test task before its build task. Traceability PASSED (**Observed**).
- Analysis: **0 Critical**, 0 High, 7 Medium (C1 to C7), 9 Low (C8 to C16).
- All seven G3 conditions are carried to named tasks (`tasks.md` table at the top).
- No new package, service, door, table or field; three CRs (CR-F050-01 to -03) were approved at G3 and are applied in
  T002, T013, T019 and T020.

## 3. Trace coverage

81 of 81 requirements (FR-001 to FR-063, NFR-001 to NFR-003, SC-001 to SC-015) have at least one task. Unmapped tasks:
none. IDs in tasks that are not in the spec: none. Detail: `analysis.md` "Coverage summary".

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 050 --gate G3` | GATE CHECK PASSED (WVR-001 note) (**Observed**) |
| `check_traceability.py --feature 050 --stage tasks` | TRACEABILITY PASSED; no gaps (**Observed**) |
| `/speckit-analyze` | `analysis.md`: Critical 0. Medium: C1 (lint mode wording), C2 (CR-driven assertion changes labelled as locator changes), C3 (FR-017 fourth checked state not in spec), C4 (position highlight facts undefined), C5 ("rating" word scan versus risk rating), C6 (strip for unreadable sensitivity untested, P7), C7 (T053 changes F-010 `route-decision.ts`) |
| File paths named in tasks | Every existing file a task names exists (**Observed**) |
| Independent tasks review | not run in this stage |
| build, test, lint, type check, scan | not run (analyze stage; no code changed) |

## 5. Assumptions and open questions

| ID | Question | Owner | When |
|---|---|---|---|
| C1, C2, C5 | Fix the `tasks.md` wording before implement (rule on lint mode; a third change class for CR-driven reply-shape changes; an allow-list for risk "rating" strings)? Analyze may not edit `tasks.md` | tech lead | G4 |
| C6 | Add the fail-closed sensitivity assertion (unreadable sensitivity → most restrictive badge, never "General") to T016 and T018? | tech lead, security lead | G4 |
| C4 | Position highlight facts: F-022's to set, or `[NEEDS CLARIFICATION]` now? | product owner | before F-022 G2 |
| C7 | May T053 change F-010's `route-decision.ts`, or only register a route? | tech lead | G4 or at T053 |
| C3, C11–C14 | Spec wording to align at the next spec change (fourth checked state, live-mode wording, "panel" versus tab, scenario quote, stale status lines) | spec owner (product owner) | next G2 change |
| OI-F050-08 | New glossary terms (common theme, family, token tiers, primitive, trust strip, themed screen) | glossary owner | **G4** |
| OI-F050-01 to -07 | Carried from G3, unchanged | as in `checklists/open-items.md` | as listed |
| P5 | Contract lint (Spectral) stays Open for the tech lead before G5 (G3 condition 5) | tech lead | before G5 |
| C16 | `tasks.md` is untracked; this stage does not commit | person or sdd driver | before approving G4 |

## 6. Changes since last approval

First G4 revision. No approved artifact was changed by this stage. The only files written are `analysis.md`, this pack
and `analysis-report.md`.

## 7. Agent self-check

- A1, A4 and A6 followed. Analyze was read-only for `spec.md`, `plan.md` and `tasks.md`. No human-owned file was edited.
- The prerequisite script `.specify/scripts/bash/check-prerequisites.sh` could not run (no execute permission, and the
  `bash` form needed an approval this run did not have). The feature folder was taken from `.specify/feature.json`
  (`specs/050-design-system-and-modern`) and all three files were confirmed present.
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hook.
- No stop event. No injection suspect.

## 8. Recommendation (agent's, not a decision)

Approve G4 after `tasks.md` is committed. If the approver wants C1, C2, C5 and C6 fixed first, record them as tasks
feedback and re-run analyze. None of them is Critical.
