Ready for review

# Specification Analysis Report — F-051 Theme across every screen

Stage: analyze (role B07), re-checked after tasks feedback 1. File hashes are in the G4 pack.

Checks run in this session (**Observed**):

- `python3 governance/scripts/check_traceability.py --feature 051 --stage tasks` → `TRACEABILITY PASSED`; requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none.
- Task count: 38, within the cap of 40.
- `python3 governance/scripts/check_gate.py --feature 051 --gate G3` → **FAILED, STALE** for the plan documents edited under tasks feedback 1 (list in the G4 pack). Applying feedback is not a gated stage (`prompts/apply-feedback.md`); a person re-approves them with this gate.
- `.specify/scripts/bash/check-prerequisites.sh` **not run** (no permission); the feature folder was read directly.

## Findings

CRITICAL means: violates the constitution, a requirement has no task, or tasks contradict the plan.

Critical Issues Count: 0

### Open

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| G1 | MEDIUM | spec.md A-11; tasks.md T016, T028 | A-11 (F-016's interaction screens and F-028's Ask pane merge before F-051 reaches G5) is not confirmed. T028 handles both outcomes | Coordinator confirms or rejects A-11 in the G4 record |
| R1 | MEDIUM | tasks.md T012, T033 | Two bounds are not measured yet: how long a count read takes near its cap of 5,000 rows per kind, and how long the full performance run takes over the whole screen list | The pack is far below the cap. T033 raises the run's timeout and measures Home with the pack. A load test at volume is F-036's |
| A1 | LOW | spec.md FR-045; tasks.md T005, T019, T031 | FR-045 wording on which phase holds the dark and contrast values is ambiguous. Tasks set them in T005 and prove them in T031 | Align at the next spec change |
| I4 | LOW | spec.md status lines; plan.md header | Both still say G2 is "to be re-approved" | Update at the next change |
| I5 | LOW | spec.md origin table; plan.md Summary | The origin table omits SC-011; the plan cites a range that includes SC-012 | Align at the next change |
| T1 | LOW | spec.md "Terms used" | "Home card", "type strip" and "design target" are only proposed for the glossary (OI-F051-07) | Glossary owner decides at G5 |
| N1 | LOW | tasks.md T001, T005, T007, T009, T013 | Tasks edit approved contract files, which makes approvals stale, as `tasks.md` states | Re-approve at G5 |

### Closed since the first report

| ID | How |
|---|---|
| C1 (performance on five pages only) | T033 measures every screen of the list; test strategy TS-18 updated |
| C2 (DEC-F051-14 open) | Decided: capped page walk. T012 tests it, including the cap |
| I1 (T001 red until T013) | T001 and "Dependencies" say which block turns green when |
| I2 (no 429 case for Home cards) | Added to T014 |
| I3 (T008 "every route") | T008 says which screens have a shell |
| D1 (screenshots taken twice) | T031 takes none; T035 does |
| U1 (hero button not in the build text) | Named in T015 |
| P1 (no planted failing example) | Named in T029, T031 to T034 and T036 |
| Review B1, B4, B5 (second view toggle; count failure controls untested; screen list incomplete) | T006 and T007; T012 and T036; T016 |

## Coverage summary

Every requirement F-051 keeps has at least one test task before its build task (**Observed**: the script above; the `tasks.md` "Coverage" table read against the spec).

| Requirement key | Task IDs |
|---|---|
| FR-016, FR-035, FR-036, FR-038 | T008, T009 |
| FR-021 | T004–T007, T029, T030 |
| FR-024, FR-053, FR-054 | T004, T005, T031 |
| FR-025 | T032, T033, T035, T036 |
| FR-026, FR-027 | T010, T011, T014, T015, T034 |
| FR-029, FR-030, FR-031 | T001–T003, T026, T027 |
| FR-032, FR-033 | T004, T005 |
| FR-034 | T006–T009 |
| FR-037 | T010, T011 |
| FR-039, FR-040, FR-055 | T014, T015 |
| FR-041, FR-042 | T012–T015, T036 |
| FR-043 | T017–T025, T036 |
| FR-044, FR-045 | T016, T019, T035 |
| FR-046 to FR-052 | T004–T009, T030 |
| FR-056 | T016–T018, T020–T028 |
| FR-057 | T029, T030 |
| FR-058 | T026, T027 |
| NFR-001, NFR-002, NFR-003 | T032; T033; T002, T003, T036 |
| SC-006 to SC-008, SC-010, SC-011, SC-013 to SC-020 | As the `tasks.md` "Coverage" table |

Requirements without tasks: **none**. Moved-out ids appear only in T038's verification-only check; no task builds them.

**Plan agreement**: `plan.md` task rows 1 to 38 match T001 to T038, and phase 1 is 1 to 19 in both. The view toggle, the counting method and the performance scope read the same in `plan.md`, `contracts/families-ui.md`, `test-strategy.md`, ADR-F051-03, CR-F051-04, `connector-impact.md` and architecture §14.

**Constitution alignment issues**: none. P5 contracts precede code (T001); P6 the count read runs as the signed-in user; P7 refusal shows nothing and the new surface joins the ring-fencing pack in the same phase (T012); P10 test before build; P15 no new package (T036 checks `package.json`).

**Unmapped tasks**: none.

## Metrics

- Total requirements: 52 (36 FR, 3 NFR, 13 SC)
- Total tasks: 38
- Coverage: 100%
- Ambiguity count: 1 (A1)
- Duplication count: 0

## Next actions

- G4 may be approved. With it, a person re-approves the stale G3 files, and the coordinator answers G1 (A-11).
- The sdd driver or a person commits the last changes before G4 is recorded.

## Sources used

| Path | Version |
|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 |
| `specs/051-design-system-families-for/plan.md`, `tasks.md`, `test-strategy.md` | revised after tasks feedback 1 |
| `specs/051-design-system-families-for/review/tasks-feedback-1.md` | Tasks feedback 1 |
| `specs/051-design-system-families-for/reviews/tasks-review.md` | pass 1 |
| `.specify/memory/constitution.md` | 1.4.0 |
