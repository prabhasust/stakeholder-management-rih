<!-- id: F15 | version: 2.0.0 | owner: tech-lead | stage: analyze | status: draft -->
# G4 pack — 020-ai-capture-inbound — prepared by agent for human review

**Ready for review.** The analysis found no Critical or High issue (`Critical Issues Count: 0`). Five Medium findings are short fixes to `tasks.md` that the approver may want made first.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/020-ai-capture-inbound/tasks.md` | `5f3318c572d0` (hash again before approving; any fix for C1 to C5 changes it) |
| `specs/020-ai-capture-inbound/analysis.md` | `31540e92db6b` (copy in `governance/packs/020-ai-capture-inbound/analysis-report.md`) |

G3 was valid when this stage started: `check_gate.py --feature 020 --gate G3` printed GATE CHECK PASSED (**Observed**), with single-approver waiver WVR-001 noted.

## 2. Summary in five lines

1. 82 tasks in 13 phases. Every behaviour task comes after the task that writes its failing test (P10).
2. Coverage is 43 of 43 requirements (FR-001 to FR-039, NFR-001 to NFR-004) and 9 of 9 success criteria. Traceability passed (**Observed**).
3. Findings: 0 Critical, 0 High, 5 Medium (C1 to C5), 8 Low (C6 to C13).
4. No constitution breach. The P6 departure has waiver WVR-F020-01 (owner, controls, expiry 2027-03-31), filed in `d64ed02a`. That commit is on `chore/sdd-factory-setup`, not on `sdd/F-020` (**Observed**), and tasks.md still calls it "not yet filed" (C1).
5. The other Medium findings: bare F-018 IDs used as trace IDs (C2); the mover edge case has no test (C3); seed-schema order between T017 and T021 (C4, Inferred); the list of plan documents the tasks update is incomplete (C5).

## 3. Trace coverage

`python3 governance/scripts/check_traceability.py --feature 020 --stage tasks` printed **TRACEABILITY PASSED** (**Observed**). There are no requirements without tasks and no tasks without trace IDs. The script accepts `FR-040`, `FR-041` and `FR-044` only because F-018's IDs appear in the spec text (C2).

## 4. Review results

`/speckit-analyze` has run. The full table is in `analysis.md`. No E-review was run in this stage.

## 5. Assumptions and open questions

- **Inferred**: C4 depends on whether `npm run validate` checks the assistant seed against its schema. This was not run.
- **Open question for a person**: should the waiver commit `d64ed02a` be brought onto `sdd/F-020` before implementation (C1)?
- Open items are carried and not built: DEC-F020-16 to -18, OI-08, PA-01 to PA-05, E09 at G5. Owners are named in `plan.md` and `tasks.md`.

## 6. Changes since last approval

None to `spec.md`, `plan.md` or `tasks.md` in this stage. New files: `analysis.md` and `analysis-report.md`. This pack replaces the tasks-stage draft.

## 7. Agent self-check

- Read-only for spec, plan and tasks: kept.
- Checks run this session: G3 gate (passed) and traceability (passed). Build, test, lint, type check and scan were not run, because no code is written at this stage.
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hooks. `check-prerequisites.sh` was not run: it is not executable and running it with `bash` needed approval. Paths came from `.specify/feature.json`.
- Injection suspects: none. `AGENTS.md` and `CLAUDE.md` were not touched.

## 8. Recommendation

Agent's recommendation, not a decision: approve G4, best after fixing C1, C2, C4 and C5 in `tasks.md`, plus C3 if wanted. Then re-hash `tasks.md`.
