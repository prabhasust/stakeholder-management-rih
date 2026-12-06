# Specification Analysis Report — 010-web-app-shell

**Ready for review.** Stage: analyze, re-run 2026-12-03 after tasks feedback 1 (`review/tasks-feedback-1.md`). `spec.md` and `plan.md` were not changed; `tasks.md` was edited in place to apply the feedback.
Protocol: `prompts/analyze-report.md`.

Critical Issues Count: 0

Evidence labels: **Observed** = run or read in this session; **Inferred** = reasoned from the text.

## Findings

Findings I1, I2, I3, C1, U1, I4, U2 and G1 of the first run are **resolved in `tasks.md`** (row "Resolution"). X1 remains open: it is a state of the repository, not a task defect.

| ID | Severity | Location | Summary | Resolution / recommendation |
|---|---|---|---|---|
| X1 | HIGH | tasks.md H1, T037; `data/synthetic/directory/generation-log.json` | Prerequisite H1 is not met. **Observed** at the first run: the generation log ends at GEN-003, pack 2.2.0; there is no `governance/approvals/008-*` folder. Implement will stop at T037; the end-to-end tests are blocked until F-008 merges and H2 is done. Phases 1 and 2 can run | Open. Tech lead decides whether to approve G4 now and run Phases 1–2, or wait for F-008 to merge. T037 is the correct stop point |
| I1 | resolved (was HIGH) | tasks.md T064, T068, T107; Dependencies; Phase 6, 7, 8 and 11 checkpoints | T064 and T068 tested the hub-unavailable page, 375/320 px and the dark and contrast themes, which Phases 8, 9 and 11 build | **Resolved (feedback 1, item 1).** Those cases moved to one closing task, T107, after T092. T064 and T068 now cover only the Phase 5 page kinds at 1280 and 1000 px in the light theme. Dependencies and the Phase 4, 6, 7 and 8 checkpoints claim only what those phases reach. **Observed** by reading the edited text |
| I2 | resolved (was HIGH) | tasks.md T102 | T102 would have described the wrong rollback target (plan.md says pack 2.2.0 / GEN-003) | **Resolved (item 4).** T102 states rollback returns to F-008's seed (pack 2.3.0, F-008's generation) and that G3 carry-in 2 supersedes plan.md "Rollback". plan.md itself is amended at its next change |
| I3 | resolved (was MEDIUM) | tasks.md T045, T046 | The Phase 4 end-to-end tests needed the Phase 5 shell | **Resolved (item 1).** T045 and T046 sit after T061 in Phase 5, with their dependencies stated. The failing-first tests for the same requirements are T019, T021, T043 and T044 (T044 now also tests `RefusedPage`) |
| C1 | resolved (was MEDIUM) | tasks.md T036, T055, T093, T094, T045, T046, T107, T104 | Guard tests cannot fail first | **Resolved (item 3).** T036, T055, T093 and T094 are worded as guard tests; T045, T046 and T107 are worded as after-the-code verifications. T104 records all seven as P10 gaps and claims failing-then-passing only for tasks seen to fail first |
| U1 | resolved (was MEDIUM) | tasks.md T034, T035, T037 | Literal counts 70 and 45 | **Resolved (item 2).** T034 and T035 read expected counts from the seed and `data/synthetic/config/pack.json`; T037 stops for a G3 change request if F-008's cast conflicts with FR-026 |
| I4 | resolved (was MEDIUM) | tasks.md T083, T084, T085, T024 | Escape on the privacy notice | **Resolved (item 5, decided).** Escape closes the dialog and records no acceptance; only a "Read the notice to continue." panel with an action that reopens it is shown, and no hub content until acceptance. Tested in T083 and T084; built in T085. The panel sentence is not in data-model.md section 4; T023 and T024 test and build it, and `implementation-notes.md` records it for the next plan change |
| U2 | resolved (was MEDIUM) | tasks.md T009, T018, T020, T040, T058, T093 | Backend and generator imported web-app source | **Resolved (item 6, decided).** The catalogue, role labels and `allowedItemKeys` live in `packages/navigation-catalogue/`, imported by relative path (no new npm dependency). T093 scans that nothing under `services/`, `data/`, `connectors/` or `packages/` imports from `apps/web/src`. plan.md, data-model.md 1.2 and `contracts/shell-ui.md` still name `apps/web/src/shared/shell/`; listed in `review/impact.md` for the next plan change |
| G1 | resolved (was LOW) | tasks.md T075 | Hover not tested | **Resolved (item 7).** T075 tests the label on hover as well as focus |
| I5 | LOW | spec.md edge case L218, FR-012; plan.md DG-14 | The spec says the next **page move** shows "hub unavailable"; the plan calls `/api/me` at sign-in, on focus (at most once a minute) and after a 401 or 403. G3 accepted this (DG-14) | Reword the spec at its next change |
| I6 | LOW | spec.md Story 2 scenario 4, FR-030 vs tasks.md T021 | The spec gives only the single-role refusal text; T021 adds a several-roles form per G2 note 2 and data-model.md 4 | Align the spec at its next change |
| D1 | LOW | spec.md FR-007/FR-030; FR-010/FR-031 | Overlapping requirement pairs | Merge at the next spec change. No effect on tasks |
| I7 | LOW | spec.md FR-028; tasks.md T086, T027 | The light theme has three names (`light`, `default`, `light` set) | T090 states the mapping `default` → `light` in a comment and a test |
| I8 | LOW | tasks.md Coverage, T055 | NFR-INT-06 and FE-33 are cited by the plan, not the spec. **Observed**: the traceability tool does not flag them | Leave as is |
| A1 | LOW | spec.md FR-016 | "About a Year 8 reading level" cannot be checked by machine | H7 assigns a human review |
| G2 | LOW | spec.md FR-024; tasks.md T097, H5 | The performance test runs in CI only after a person installs `pipeline/proposed/` (H5) | H5 blocks G5 |
| I9 | LOW | spec.md header; FR order FR-028–FR-031 before FR-025 | The spec header still says Draft; DG-13 decided not to reorder | T104 records the DG-13 note |

## Coverage summary

**Observed** (this run): `python3 governance/scripts/check_traceability.py --feature 010 --stage tasks` → TRACEABILITY PASSED. No requirement is without a task, no task is without a trace ID, no task ID is missing from the spec. `check_gate.py --feature 010 --gate G3` and `check_gate.py --baseline` both passed. The SC rows were mapped by hand from tasks.md "Coverage" and the task text.

| Requirement | Has task? | Task IDs (build / test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T057, T061 / T052, T053 | |
| FR-002 | Yes | T018, T057 / T017, T051 | |
| FR-003 | Yes | T057 / T052, T053 | |
| FR-004 | Yes | T011, T013, T015, T016, T047–T049, T061 / T006, T010, T012, T014, T043, T044, T045, T056 | T045 after T061 |
| FR-005 | Yes | T011, T020, T048 / T010, T019, T044, T045 | |
| FR-006 | Yes | T005, T009, T018, T020, T058 / T008, T017, T019, T045, T052 | |
| FR-007 | Yes | T022, T050 / T021, T044, T046 | T046 after T061 |
| FR-008 | Yes | T022, T024, T060 / T021, T053 | |
| FR-009 | Yes | T057, T076 / T051, T053, T074 | |
| FR-010 | Yes | T015, T018, T026, T066, T067, T082 / T025, T063, T064, T065, T107 | closing cases in T107 |
| FR-011 | Yes | T005, T026, T066 / T004, T025, T063 | |
| FR-012 | Yes | T080–T082 / T077–T079 | I5 |
| FR-013 | Yes | T022, T060 / T021, T053 | |
| FR-014 | Yes | T080, T082 / T077, T079 | |
| FR-015 | Yes | T080, T082 / T077 | |
| FR-016 | Yes | T024, T080 / T023, T079 | A1, H7 |
| FR-017 | Yes | T030, T032, T033 / T007, T027, T029, T069 | |
| FR-018 | Yes | T005, T030 / T004, T027 | |
| FR-019 | Yes | T030, T031, T073 / T028, T069 | |
| FR-020 | Yes | T049, T071 / T043, T068, T070, T107 | closing cases in T107 |
| FR-021 | Yes | T033, T058, T072 / T052, T063, T064, T069, T107 | |
| FR-022 | Yes | T005, T018, T059, T085 / T004, T017, T051, T083, T084 | I4 decided |
| FR-023 | Yes | T076 / T074, T075, T107 | |
| FR-024 | Yes | T003, T062 / T054, T055 | C1 (T055 guard), G2 |
| FR-025 | Yes | T039–T041 / T034, T045 | X1 |
| FR-026 | Yes | T037–T039, T041 / T035 | X1 |
| FR-027 | Yes | T040, T042 / T036, T045 | C1 (T036 guard) |
| FR-028 | Yes | T090, T092 / T086, T088, T089 | I7 |
| FR-029 | Yes | T091 / T087, T088 | |
| FR-030 | Yes | T022, T050 / T021, T044, T046 | I6 |
| FR-031 | Yes | T066, T090 / T063, T088 | |
| SC-001 | Yes | T045 | |
| SC-002 | Yes | T045 | |
| SC-003 | Yes | T064, T107 | |
| SC-004 | Yes | T068, T107 | |
| SC-005 | Yes | T028, T073 | |
| SC-006 | Yes | T079 (with T053, T023) | |
| SC-007 | Yes | T054 | |
| SC-008 | Yes | T034, T041 | |

Requirements without a task: **none**.

Out of scope, carried by other features: FS-ROL-01 to FS-ROL-04 go to F-015 (T052 and T057 keep the place), FS-ACC-10 to F-008, SIM-DAT-09 to F-003.

**Constitution alignment**: no MUST principle is broken. P10 (test first): the guard tests (T036, T055, T093, T094) and the after-the-code verifications (T045, T046, T107) are reported as P10 gaps for the code gate, not claimed as failing-then-passing. P4 (boundaries): the catalogue is now a shared `packages/` module, so no component imports from another component's source.

**Unmapped tasks**: none (Observed).

**Task order and numbering**: task numbers were not renumbered. T045 and T046 are listed after T061 and T107 after T092, so file order differs from number order in those places; "Dependencies" states the order.

## Metrics

- Total requirements: 39 (31 FR + 8 SC)
- Total tasks: 107 (T001 to T107), plus 9 human prerequisites (H1 to H9)
- Coverage (requirements with at least one task): 100% (39 of 39)
- Ambiguity count: 1 (A1)
- Duplication count: 1 (D1)
- Critical issues count: 0
- Open findings by severity: HIGH 1 (X1); MEDIUM 0; LOW 8 (I5, I6, D1, I7, I8, A1, G2, I9; all spec wording or human-owned)

## Next actions

- No CRITICAL finding, so G4 is not blocked by this analysis.
- X1: decide whether to approve G4 now and run Phases 1–2, or wait for F-008 to merge.
- At the next plan change: amend plan.md "Seed and answer-key generation" step 6 and "Rollback"; move the catalogue path in plan.md, data-model.md 1.2 and `contracts/shell-ui.md` to `packages/navigation-catalogue/`; add the notice-panel sentence to data-model.md section 4. Reword the spec (edge case L218, FR-030, the status header) at its next refinement.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` | G3-approved | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` | Awaiting G4 (after feedback 1) | `749a4ee4df08` |
| `specs/010-web-app-shell/data-model.md` | G3-approved | `f894eed7d926` |
| `specs/010-web-app-shell/test-strategy.md` | G3 | `4a9076ebfec3` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/approvals/010-web-app-shell/G3.yaml` | 2026-12-03 | `dfc590decfa8` |
| `data/synthetic/directory/generation-log.json` | Pack 2.2.0, GEN-003 (X1) | `ddd608732a77` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
