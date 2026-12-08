**Ready for review**

# Specification analysis report: F-052 Theme version 3 (`/speckit.analyze`)

**Stage**: analyze (G4) | **Date**: 2026-12-08 | **Role**: B07 | **Read-only**: `spec.md`, `plan.md` and `tasks.md` were not changed.

**Gate**: `python3 governance/scripts/check_gate.py --feature 052 --gate G3` printed **GATE CHECK PASSED** (Observed; WVR-001 note).
`check-prerequisites.sh` was not run (it needs approval in this session); the three files were found and read by hand.
Extension hooks: `.specify/extensions.yml` has no `before_analyze` or `after_analyze` entry, so none ran.

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| I1 | MEDIUM | spec.md FR-020, SC-004, Story 4 sc. 1; plan.md "Screens" (para. before table); tasks.md T030 | The spec requires 6 screenshots for **every** FR-013 screen. The plan and T030 give the More panel only its 3 phone pictures, because it exists only under 768 px. The exception is sensible but SC-004 ("100% … have 6 screenshots") cannot be met as written. | Coordinator records the More panel exception as a decision at G4 (or a spec change note), so G5 does not read SC-004 as failed. No task change needed. |
| G1 | MEDIUM | `governance/approvals/052-theme-version-3-light/G3.yaml` `artifacts`; tasks.md T008, T009, T013, T015 | G3 pins 7 files. It does not pin `architecture/ADR-F052-01`, `ADR-F052-02`, `CR-F052-01`, `CR-F052-02`, `test-strategy.md`, `design/target.html`, `nfr-verification-plan.md` or `connector-impact.md`. T009 and T015 apply the CR tables "exactly", and every task names a TS-## set, so a later edit to those files would change the build with no stale signal. The G4 pack calls `test-strategy.md` "unchanged since approval", which the G3 record cannot show. | The G4 approver pins these files with the hashes in "Sources used" below (for example in the G4 record). |
| C1 | LOW | spec.md FR-006 ("Secondary buttons stay white and outlined"); tasks.md T016, T019 | No task asserts the secondary button's white fill and outline. T016 and V3-C cover only the primary button. | Add one assertion to T016 during the build (note it in `implementation-notes.md`), or accept that F-051's existing button checks guard it. |
| C2 | LOW | spec.md Story 5 sc. 5; tasks.md T028; test-strategy.md TS-17 | The scenario requires that no section names "a breakpoint the app does not have". T028's test checks that 768 and 1200 px are present, not that no other breakpoint is named. | T028's test also fails on any other px breakpoint named in §4. |
| A1 | LOW | spec.md FR-018 ("The build MUST fail if any pair fails"); package.json `build` | `npm run build` runs `scripts/validate-foundation.ts`, not the contrast report. In practice the failure comes from `npm test` (contrast tests under the Vitest `**/*.test.ts` include) and the non-zero exit of `npm run tokens:contrast` (T012). "The build" is not defined. | T012's failing-run note names the command that fails. No spec change needed. |
| F1 | LOW | tasks.md headers of T001, T014, T016 to T019, T027, T030; traceability.md | Task tags mix this feature's ids with F-013 and F-051 ids written the same way (`FR-037`, `FR-038`, `FR-043`, `FR-044`, `FR-056`, `FR-057`, `FR-063`). Commits use `T### [FR-###]`, so a commit can cite `FR-056` with no feature prefix. The spec writes `BI-02`; `traceability.md` writes `BI-002`. | In commit messages, put F-052 FR ids first; the tasks.md footnote already explains the foreign ids. No edit needed. |
| F2 | LOW | plan.md "Decisions and waivers" (OI-F052-04 "Open, coordinator, G3"); spec.md A-07, Q6 | The plan text still shows OI-F052-04 as open. G3.yaml closed it (option a), and tasks.md carries it. The spec still says Q6 is "pending review"; plan feedback 1 closed it (OI-F052-02). Both texts are out of date, and neither contradicts the tasks. | None now. The implementer notes it if T013 already updates `plan.md`. |
| F3 | LOW | plan.md "Source code (changed or added)"; tasks.md T003, T028, T030, T032 | Tasks add files the plan does not list: `tests/unit/compare-layout.test.ts`, `tests/unit/check-evidence-names.test.ts`, `tests/unit/theme-v3-design-document.test.ts`, the npm scripts, and `docs/release-notes/f052.md`. The G4 pack declares the test files and scripts as proposals. It does not declare the release note. | Add the release note to the G4 pack's proposal list. |
| F4 | LOW | `governance/packs/052-theme-version-3-light/G4-pack.md` §5 | The pack says the base `chore/sdd-factory-setup` has no commit this branch lacks. It now has one, `1ca4c2e8` (DLG-001 extended to 11 Dec; `governance/decisions/agent-delegation.yaml` only). That commit adds no screen, so OI-F052-03 is not triggered. | Updated in the pack. Merge the base before raising the G5 pack (standing practice). |
| U1 | LOW | tasks.md T013 (FR-009 list in `plan.md`, `data-model.md` §1) | If a sampled value fails, T013 edits two G3-approved files. AGENTS.md allows this: G3 will read STALE for those files only, and a person re-approves at G5. | None. Keep the T013 instruction to list both files in `implementation-notes.md`. |

**Overflow**: none. Each finding was checked against the file text (Observed). None needed a guess.

## Coverage summary

| Requirement | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T010, T011, T016, T017 | |
| FR-002 | Yes | T010, T011, T016, T017, T019, T020, T031 | no-font check T031 |
| FR-003 | Yes | T004, T005, T007, T010, T011, T016, T017 | |
| FR-004 | Yes | T003, T004, T005, T016, T017, T029 | |
| FR-005 | Yes | T014, T015, T019, T020 | |
| FR-006 | Yes | T010, T011, T016, T017, T019, T020 | secondary button not asserted (C1) |
| FR-007 | Yes | T008, T009, T010, T011 | version 2 check T010 |
| FR-008 | Yes | T006, T007, T012, T013, T019 | |
| FR-009 | Yes | T012, T013 | |
| FR-010 | Yes | T010, T011, T012, T013 | |
| FR-011 | Yes | T003, T004, T005, T014, T015, T017, T029 | |
| FR-012 | Yes | T003, T014, T015, T029 | |
| FR-013 | Yes | T001, T002, T020, T021, T022 | rebase screens: T029 (OI-F052-03) |
| FR-014 | Yes | T019, T021, T022, T023, T024 | |
| FR-015 | Yes | T010 to T015, T026 | |
| FR-016 | Yes | T028 (target drawn at plan) | C2 |
| FR-017 | Yes | T027, T033 (look updates also in T008, T009, T014, T016) | |
| FR-018 | Yes | T008, T009, T012, T013 | A1 |
| FR-019 | Yes | T025 | |
| FR-020 | Yes | T030 | I1 |
| FR-021 | Yes | T003, T019, T020, T029 | |
| FR-022 | Yes | T006, T007, T019, T020 | |
| FR-023 | Yes | T027, T031, T033 | |
| FR-024 | Yes | T018 (STOP) | |
| FR-025 | Yes | T030 | |
| FR-026 | Yes | T016, T017, T019, T020 | |
| FR-027 | Yes | T008 to T011, T032 | |
| NFR-001 | Yes | T014, T025 | |
| NFR-002 | Yes | T031 | |
| SC-001 | Yes | T019, T031 | |
| SC-002 | Yes | T029 | |
| SC-003 | Yes | T010, T012 | |
| SC-004 | Yes | T018, T030 | I1 |
| SC-005 | n/a (not buildable) | T033 lists it | the owner's record at G5 |
| SC-006 | Yes | T027 | |
| SC-007 | Yes | T025 | |
| SC-008 | Yes | T024 | |
| SC-009 | Yes | T026 | |
| SC-010 | Yes | T027, T033 | |
| SC-011 | Yes | T008, T019 | |

Requirements without tasks: **none**. Tasks without a requirement: **none**. T032 traces to FR-014, FR-027 and constitution P17.

## Constitution alignment

No conflict with a MUST principle (constitution 1.5.0). These were checked:

- **P10, test first**: every build task has a failing-test task before it. T001→T002, T003 (test inside), T004→T005, T006→T007, T008→T009, T010→T011, T012→T013, T014→T015, T016→T017, T019→T020 to T022, T023→T024, T028 and T030 (test inside). T027 and T031 are guards.
- **P12, performance**: no speed run. This is covered by WVR-PERF-01, which is in force, and the owner's decision of 8 Dec 2026. The bundle size check still runs (T031).
- **P21, a screen is built when it is seen**: the plan lists screens, states, viewports and themes. The phase-1 comparison is T018, and the side-by-side comparison of every screen is T030.
- **P5 and the AGENTS.md ADR rule**: ADR-F052-01, ADR-F052-02, CR-F052-01 and CR-F052-02 exist, but G3 does not pin them (G1).

## Task order and dependencies

No contradiction found:

- T003 (`before.json`) comes before every stylesheet change.
- T013 waits for T007.
- T029 comes after T005 to T026.
- T014 to T017 need T011.
- The STOP after T018 matches FR-024.
- The three `[P]` tasks (T008, T023, T028) touch separate files.

## Metrics

- Total requirements: 29 (FR-001 to FR-027, NFR-001, NFR-002), plus 11 success criteria (10 buildable)
- Total tasks: 33
- Coverage: 100% (29 of 29 requirements and 10 of 10 buildable success criteria have at least one task)
- Ambiguity count: 1 (A1)
- Duplication count: 0
- High issues count: 0
- Medium issues count: 2 (I1, G1)
- Low issues count: 8

Critical Issues Count: 0

## Next actions

- No CRITICAL or HIGH finding. G4 may be approved, and `/speckit-implement` may follow.
- At G4, the approver should:
  - settle I1 by recording the More panel 3-picture exception;
  - settle G1 by pinning the ADR, CR, test-strategy and target hashes below.
- The LOW findings can be handled during the build: C1 and C2 by adding the assertions to T016 and T028, and A1 in T012's note. Each goes in `implementation-notes.md`, and `tasks.md` is not edited.

Would you like me to suggest concrete remediation edits for the top 2 issues (I1, G1)? Nothing is applied automatically.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
| `specs/052-theme-version-3-light/plan.md` | G3 approved | `da6822c0957f` |
| `specs/052-theme-version-3-light/tasks.md` | for G4 | `97c7f357d9dd` |
| `specs/052-theme-version-3-light/traceability.md` | tasks stage | `84f386f065bf` |
| `specs/052-theme-version-3-light/test-strategy.md` | plan (not pinned by G3) | `8aa9481ab87f` |
| `specs/052-theme-version-3-light/architecture/ADR-F052-01-version-3-theme-as-token-values.md` | Proposed (G3) | `c3d34e271d15` |
| `specs/052-theme-version-3-light/architecture/ADR-F052-02-text-size-is-not-a-profile-setting.md` | Proposed (G3) | `57d5ecf48a71` |
| `specs/052-theme-version-3-light/architecture/CR-F052-01-token-profile-and-contrast-contracts.md` | Proposed (G3) | `6cc5a54853cc` |
| `specs/052-theme-version-3-light/architecture/CR-F052-02-ui-contracts-current-item-and-theme-text.md` | Proposed (G3) | `b495e5e43245` |
| `governance/approvals/052-theme-version-3-light/G3.yaml` | 8 Dec 2026 | see G4 pack |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `.specify/extensions.yml` | govgates hooks | not hashed (read only) |
| `prompts/analyze-report.md` | analysis protocol | not hashed (read only) |
