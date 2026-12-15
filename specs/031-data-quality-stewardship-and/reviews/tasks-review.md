# Independent review: tasks gate

Pass: 2

Blocking findings: 1

Reviewed: `tasks.md` (133 tasks), `analysis.md` (with its update section), `architecture/ADR-F031-07-no-notice-inputs-in-this-build.md` and the `plan.md` addendum (lines 447-460), against `governance/prompts/reviews/E05-test-adequacy-review.prompt.md`, the tasks section of `prompts/author-self-check.md`, and `review/tasks-feedback-1.md`. I relied on the G3 record (Observed by the author; I did not re-run it). G4 is under review and was not run. No human-owned file was changed by the run: the diff touches only `analysis.md`, `plan.md`, `tasks.md`, `review/impact.md` and the new ADR and feedback files.

## Earlier findings (pass 1)
| Finding | State |
|---|---|
| Blocking 1: no CR task on F-006 and F-034 | Fixed for this build: T132 added, marked blocked, and nothing of the copy is built |
| Blocking 2: no route contract | Fixed for this build: T133 added, marked blocked |
| Blocking 3: P6 listing of the credential use | Fixed: ADR-F031-07 and the `plan.md` addendum say no service credential and option B not approved. Both are listed for re-approval (T004) |
| Blocking 4: T043 cannot go green | Fixed: position create is dropped from T043, tested through T044, carried in T124 and recorded partial in T123 |
| Blocking 5: empty copies after start | Fixed by not building the copies. FR-016 and SC-008 are recorded as not met (header, T123) |
| Worth fixing: T055 cannot fail first | Fixed: it asserts 403 `directory_owned`, which fails until T057 |
| Worth fixing: T099 faults, data class, request id | Fixed in T099 (blocked with the job) |
| Worth fixing: T048 / T064 order | Fixed: T061 and T064 now sit in Phase 5 before T048 |
| Worth fixing: T005 and `plan.md` | Fixed: T005 now covers `plan.md` |
| Worth fixing: Phase 4 checkpoint says Phase 8 | Fixed: it says Phase 7 |
| Worth fixing: tasks "Ready" vs analysis "Blocked" | Not fixed. See Worth fixing 1 |
| Provenance (H1, H2) | Still open for the owner, as intended. Not counted as blocking |

## Blocking
- tasks.md T108, T109 (and T111): these tasks still assume the blocked job, which the header says is not built. T108 expects "five surfaces (… notice)" and "a surface missing from the registry fails the test" (TS-36 line 62 lists the notice as one of the five). T109 adds "the job trigger to the served set" in `scripts/hub-job-triggers.ts` and `scripts/local-system/served-contracts.ts`. No task builds the notice surface, and T101 (blocked) is the only task that registers the job trigger. As written, T108 cannot go green, which invites a weakened test (P10); T109 puts a trigger in for a job that does not exist, which is part of what "nothing of it is built" rules out. T111 has the same problem: it fails when a door is missing from "the fault runs in … T096", and T096 is blocked. Fix: in T108 and T109 say the notice surface and the job trigger are blocked by DEC-F031-01 and left out, and that the test lists four surfaces and fails when one of those four is missing. In T111 drop T096 from the list of fault runs, or state that it applies only to the job's doors once unblocked. Make the matching change to TS-37 and TS-36 in T006, which already edits `test-strategy.md`.

## Worth fixing
1. analysis.md line 1 says "Blocked", and the Metrics section says 131 tasks, while the update section and "Next actions" say 133 tasks, 0 open critical and that implement may start. Make the first line and the metrics say the same as the update section, so there is one current count.
2. tasks.md T123 and the header record only FR-016 and SC-008 as not met. FR-020 (one request a week, retry), FR-022 (notice content), SC-009 and the notice part of NFR-001 have no building task either; the coverage table shows them as "blocked" but SC-009 reads "(T097)" with no marker. Add them to T123(a) and the header so the owner sees the full unmet set, not only two ids.
3. T099 is a build task that carries its own tests. It is blocked, so it is harmless now. When unblocked, split the tests out and put them first (P10).

## Checked and found sound
- Tests come first in the story phases (T034 to T037 before T038 to T042; T043 to T047 and T061 before T064, T048 to T050; T051 to T055 before T056 to T058; T073 to T077 before T078 to T080; T108 before T109; T113 before T114). Test tasks say what a caller observes (a response, a refusal, a count that must not be 0).
- Every task names requirement IDs, files and a test. No task writes a human-owned file: ADR-F031-07 and the addendum are written at the gate in allowed paths; T120 edits `docs/architecture/architecture.md`; no CI workflow is planned.
- Access rules have grant and refusal tests (T012, T036, T045, T059, T077, T085, T108). The hub administrator refusal is tested (T037, T059).
- Fault clause (TS-45) covers the doors; T007 covers the five fault modes on CON-08; T008 covers the data class filter and request id. Data is synthetic from the pack and answer key; sandbox-only checks go to a person (T122).
- The blocked set is listed consistently in the header, ADR-F031-07, the coverage table and the dependency section. The coverage table marks FR-016, FR-020, FR-021 and FR-022 honestly. The Moved gap, position create and carried items are recorded, not claimed (T123, T124).
- The ADR and the `plan.md` addendum agree: no service credential, no copy of the mapping, option B not approved, FR-016 and SC-008 not met.

## Assumed defaults for the approver
| Default | Source | Status |
|---|---|---|
| DEC-F031-01 stays open; the notice machinery is blocked and no notice is sent | Coordinator ruling under DLG-001 (tasks feedback #1) | Owner confirms or overturns; the spec and CR mark it as not delegated |
| FR-009 mover rule, Story 3 scenario 8, SC-005 partial and carried | Same ruling | Owner records it in the spec |
| FR-004 position create partial, carried to F-022 | Same ruling | Owner records it in the spec |
| Task count stays 133; scope not split | Same ruling | Open item for the owner |
| DEC-F031-02 to -19 as Proposal defaults | G3 record | Confirmed at G3 |
