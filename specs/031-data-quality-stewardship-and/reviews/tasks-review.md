# Independent review: tasks gate

Pass: 1

Blocking findings: 5

Reviewed: `tasks.md` (131 tasks) and `analysis.md`, against `governance/prompts/reviews/E05-test-adequacy-review.prompt.md` and the tasks section of `prompts/author-self-check.md`. G3 check: passed (Observed, `check_gate.py --feature F-031 --gate G3`). I relied on the G3 record for DEC-F031-01 (option A). Not run: G4 (under review).

## Blocking
- tasks.md T004, T086, T088, T089 (analysis C1): Option A keeps a second copy of the group-to-role mapping on the background service and changes F-006's and F-034's settings doors. Constitution P3 requires a change request on the owning features. The plan and CR-F031-01 both say option A needs its own CR on F-006 and F-034. No task writes it; T004 writes an ADR only. Fix: add a task before T086 that writes the CR on F-006 and F-034 (doors changed, copy kept, why P3 allows it), and make T089 depend on it.
- tasks.md T086, T088, T102 (analysis C2): The notice-inputs route is a new interface (method, caller check, four keys, refusals, replies) and no contract file defines it. P5 and AGENTS.md ("public API changes need an ADR and a G3 change request") require one before the build. Fix: add a task after T004 that writes the route contract under `contracts/` with a parse test in the style of T001, and lists it for re-approval.
- tasks.md T086, T102, plan.md Constitution Check P6 (analysis C3): The forward uses a service credential, which is a service-identity use. The plan's P6 row still lists the superseded option B use and not this one. No task records the listing. Fix: record the use (who, what it may write, refused to user tokens, T102 as the test) in ADR-F031-07 and a dated plan addendum; list it for re-approval.
- tasks.md T043, T048, T124 (analysis H4): T043 expects a position created with no review date to get today plus 3 months. No position create door exists (Observed: `grep -rln createPosition services/bff/src` gives nothing), and T048 builds person and organisation only. T043 cannot go green, which invites a weakened test (P10). Fix: test the position period through recertify (T044), move position-at-create into T124's carried list, and have the owner record FR-004's position create as partial.
- tasks.md T088, T092, T096, T110 (analysis H3): The notice inputs are held in memory and are empty after every start. Until an administrator saves again, every run hits "copy missing: no request, one alert", so the started system sends 0 notices. That breaks FR-016 and SC-008. T092 hides it by replaying saves through the doors. Fix: ADR-F031-07 must say how the copies are filled at start, or state that they are not and record this as a known gap for the owner. Add a T110 assertion for what the started system does with no saves.

## Worth fixing
- tasks.md header ("Ready for review") vs `analysis.md` ("Blocked", 3 critical): the two documents disagree. After the fixes above, re-run analyze so there is one current critical count.
- tasks.md T055 (E05 check 1): the test only proves that nothing marks a mover. It passes with no code, so it cannot be seen to fail first (P10). Add an assertion that fails today, such as a user write to `personStatus` getting 403 `directory_owned` before T057, which the task already lists.
- tasks.md T099, T096 (E05 check 5): the new CON-01 hub-group read has tests for recipients and for a directory that cannot be read. It has no test under each of the five fault modes, no data class filter test and no request identifier test. Add them, or say why CON-01's existing contract tests cover this read.
- tasks.md T048 (Phase 5) vs T061, T064 (Phase 7) (analysis M2): T048 needs `data-quality-settings.ts`, but T064 builds it two phases later. Build it once, before T048, with T061 first, or reword T064 as "extend".
- tasks.md T005 (analysis M1): the superseded notes cover three contract files but not `plan.md`, which still reads as option B in several places. Add the note there and list it for re-approval.
- tasks.md Phase 4 checkpoint says "The screens come in Phase 8"; they are in Phase 7 (analysis L1).
- Provenance (analysis H1, H2): DEC-F031-01 was ruled by the coordinator under DLG-001, while the spec and CR mark it as not delegated. FR-009's mover rule, Story 3 scenario 8 and SC-005 are not met. The tasks report this honestly (T055, T123) and the G3 record stands. The approver should confirm both before implement; I do not count them as blocking.

## Checked and found sound
- Tests come first in the story phases (T034 to T037 before T038 to T042, T043 to T047 before T048 to T050, T073 to T077 before T078 to T080, T108 before T109, T113 before T114). Test tasks name what a caller observes.
- Every task names requirement IDs, files and a test. `check_traceability.py` passes (per analysis, Observed there).
- No task writes a human-owned file. T120 edits `docs/architecture/architecture.md`, which is not on the list. No CI workflow is planned.
- Access rules have refusal and grant tests (T012, T036, T045, T059, T077, T085, T102).
- The fault clause (TS-45) covers the nine doors, with a count that must not be 0 (T111). T007 covers the five fault modes on the CON-08 shapes. Data class filter and request id tests are in T008.
- Data is synthetic and comes from the pack and answer key (T024 to T033). The tasks assert counts and fail on 0. Sandbox-only checks are handed to a person (T122).
- The Moved gap and the carried items are recorded, not claimed (T123, T124, T126). WVR-PERF-01 is applied honestly.

## Assumed defaults for the approver
| Default | Source | Status |
|---|---|---|
| Option A for DEC-F031-01 | G3 record | Confirm; see provenance note |
| DEC-F031-02 to -19 as Proposal defaults | G3 record | Confirmed at G3 |
| Notice-input copies empty until a person saves (T092 ASSUMPTION) | tasks.md | Decide under blocking finding 5 |
