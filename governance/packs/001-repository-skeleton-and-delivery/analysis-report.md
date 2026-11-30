# Specification Analysis Report

**Ready for review** — this report does not approve feature F-001.

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | CRITICAL | `AGENTS.md`; `specs/001-repository-skeleton-and-delivery/tasks.md:T033-T036,T043`; `.github/workflows/ci.yml` | Tasks direct implementation toward `.github/workflows/ci.yml`, but repository rules prohibit agents from editing anything under `.github/` and require proposed CI workflows under `pipeline/proposed/`. | Reword T033-T036 and T043 to create `pipeline/proposed/ci.yml` and proposed settings documentation; do not edit or create `.github/workflows/ci.yml`. |
| A1 | MEDIUM | `specs/001-repository-skeleton-and-delivery/plan.md:Developer commands`; `tasks.md:T004,T025-T026,T033-T034` | The plan names lint, type-check, test and local start as developer tasks, while setup and pipeline tasks also introduce a build script/job. The distinction is not stated as clearly as it could be. | State explicitly that build is a pipeline implementation primitive and that the four named developer invocations are lint, type-check, test and local start. |
| U1 | MEDIUM | `specs/001-repository-skeleton-and-delivery/tasks.md:T035` | T035 says to "configure required ... merge checks" but only names documentation and repository settings instructions. | Add an explicit proposed branch-protection handoff and named human owner. |
| U2 | LOW | `specs/001-repository-skeleton-and-delivery/tasks.md:T008,T021` | Validation output shape and failure behavior are underspecified. | Define stable report fields and non-zero exit behavior. |

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T001-T002, T009, T012-T020, T047, T050 | Nine work areas covered. |
| FR-002 | Yes | T001, T003, T005, T010, T012-T017, T019-T021, T050 | Placeholder and exclusion coverage mapped. |
| FR-003 | Yes | T004, T006, T022, T025-T026, T048, T050 | Root lint, type-check and test tasks mapped. |
| FR-004 | Yes | T023-T024, T027-T028, T048, T050 | Local start and failure behavior mapped. |
| FR-005 | Yes | T029-T036, T046, T050 | Pipeline trigger and status work mapped. |
| FR-006 | Yes | T002-T003, T007, T010-T011, T018, T038-T044, T046, T050 | Exclusions and N/A evidence mapped. |
| FR-007 | Yes | T001, T003, T005-T006, T008-T009, T021-T022, T029, T037, T040-T050 | Traceability work mapped. |
| SC-001 | Yes | T002, T005, T009-T021, T050 | Area and foundation-build work mapped. |
| SC-002 | Yes | T004, T022, T025-T026, T048, T050 | Public developer tasks mapped. |
| SC-003 | Yes | T029-T036, T050 | Trigger and visible-check work mapped. |
| SC-004 | Yes | T023-T024, T027-T028, T050 | Tenant-free start work mapped. |
| SC-005 | Yes | T002, T007, T010-T018, T038-T044, T050 | Scope-exclusion evidence mapped. |

## Constitution Alignment Issues

- **C1, CRITICAL:** `AGENTS.md` and Constitution Article 2.4 prohibit agent edits under `.github/`. T033-T036 and T043 violate that rule by naming `.github/workflows/ci.yml`.

## Unmapped Tasks

- None. All task entries have FR, SC, US, AC, NFR or CHK trace IDs.

## Metrics

- Total Requirements: 12
- Total Tasks: 50
- Coverage %: 100%
- Ambiguity Count: 2
- Duplication Count: 0
- Critical Issues Count: 1

Critical Issues Count: 1

## Next Actions

- Resolve C1 before `/speckit.implement`.
- Revise T035 and T008/T021 for explicit settings and output contracts.
- Run `/speckit.tasks` again after remediation edits.
