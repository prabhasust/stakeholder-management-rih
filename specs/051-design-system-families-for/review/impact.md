# Impact of spec feedback 1 on other artifacts

Feedback: `review/spec-feedback-1.md` (7 Dec 2026). Story 0 and FR-032 to FR-045 were added; no earlier id moved.

| Artifact | Effect | Action |
|---|---|---|
| `checklists/requirements.md` | Notes gain iteration 3 | Done in this round |
| `clarifications-pending.md` | Q6, Q7 added; counter now `assumed=7 open=0`; P-01 renamed P-03 | Done in this round |
| `governance/packs/051-design-system-families-for/G2-pack.md` | Counts, hashes, assumptions and changes sections out of date | Updated in this round; hashes to be re-taken by the pack step |
| `plan.md`, `tasks.md` | None exist yet | The plan must put every Story 0 task in the first phase and stop after it (FR-045). The plan must name the features that supply Home counts (A-06) |
| Task count | Spec grew from 31 to 45 FRs. The plan may exceed the 40-task cap | If the plan estimates more than 40 tasks, move FR-004 (board) and FR-005 (matrix) with their pack cases to F-021 and F-023 and write `review/moved-out.md` (FR-045). Not written now: no estimate exists |
| F-010 tests | Tests that assert "There is nothing on your Home page yet" change (FR-042) | List each changed test for the code owners; access assertions stay |
| Pack generator and answer key | New Story 0 cases (FR-029, FR-030) | Plan and tasks |
| F-013 framework | Home card registration (A-08) | ADR and G3 change request if the plan finds a public interface change |
| `features.yml`, F-028 | Record search carrier now "the feature the product owner names" | Roadmap owner; not edited here |
