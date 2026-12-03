# Specification Analysis Report — F-007 Document Store Connector

**Ready for review.** No CRITICAL finding is left. The earlier run's C1 is decided and applied, and H1 to H3 are closed. What remains is two MEDIUM reviewer notes and the LOW items the approver accepts.

This is run 2, after tasks feedback 1 and 2 (2026-12-03). It replaces run 1, which found 1 CRITICAL (C1). Run 1's findings and how each was closed are listed under "Run 1 findings".

- Stage: analyze, re-run after the feedback was applied.
- Gate check: `check_gate.py --feature 007 --gate G3` **Observed** FAILED with STALE only. G2 is stale for `spec.md`; G3 is stale for `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `threat-model.md`, `contracts/document-store-graph.openapi.yaml` and `contracts/document-store-port.md`. All of these changed under the feedback, which re-approves them at G4 (preamble), so this does not stop the stage. Nothing else is stale.
- `check_traceability.py --feature 007 --stage tasks`: **Observed** PASSED. No requirement is without a task, no task is without an ID, and no ID is missing from the spec.
- Artifacts analysed (SHA-256, first 12 characters): `spec.md` `faeba7bbea25`, `plan.md` `6f7c9c20abd2`, `tasks.md` (see the G4 pack), `test-strategy.md` `be52ed41c00b`, `data-model.md` `0086f10db2c7`, port contract `acd5392bc786`, `mock-specification.md` `560f503f8ede`, ADR-003 `790889980d73`, and constitution 1.1.1.

## Run 1 findings and how each was closed

| ID | Run 1 severity | Closed by | Evidence |
|---|---|---|---|
| C1 | CRITICAL | **Decision** (tasks feedback item 1): the baseline wins. The old item is removed as the signed-in user, and the service identity does folder set-up only. A user who may not remove from the old folder is refused before any copy (DS-10, `remove_not_permitted`). The prefix check stays as a second guard. | spec FR-001, FR-006, FR-008, D3, Story 2 s6/s7; plan P6; ADR-003; port contract "Remove check"; OpenAPI `deleteItem` security `userDelegated`; threat model T-03, T-04, E-04; tasks T047, T053, T058, T062, T064, T078, new T095 (T-MOV-13, T-ID-04) |
| H1 | HIGH | FR-011 and Story 7 s7 now say "service for folder set-up only", which matches FR-001, FR-006, FR-008, the touchpoints row and ADR-003 | spec |
| H2 | HIGH | **Decision** (item 2): the documents mock records audit events in the SYS-010 per-run store, in F-008's `AuditLogRecord` shape. New tasks T093 (failing test, T-MCK-09) and T094 (recorder) come before T071. T075 no longer says "fix the gateway wiring". | `mock-specification.md` "Audit events"; plan DEC-F007-18; T071, T075, T093, T094 |
| H3 | HIGH | **Decision** (item 3): the Spectral deadline is G5 | plan P5; tasks "Required task types", T088, "Expected open results" |
| M1 | MEDIUM | T002 records the seed count (24 files **Observed** after the F-008 merge). T019 and T-SEED-06 count the files instead of using a literal. | T002, T019, test-strategy |
| M2 | MEDIUM | **Decision** (item 4): the G4 pack confirms the named plan-stage files by hash | G4 pack §1 |
| M3 | MEDIUM | **Decision** (item 5): the SC-013 clause is a hand-off check in T089 | T089; tasks SC line |
| M4 | MEDIUM | **Decision** (item 6): Story 4 s20 and FR-020 now say the mock sends no change notifications (DEC-F007-09) | spec |
| L1 | LOW | Plan text now says T002, not T001 | plan |
| L2 | LOW | The `test-strategy.md` sources were updated by the feedback edits, and the G4 pack holds the current hash | test-strategy, G4 pack |
| L3 | LOW | SC-004 now lists T054 | tasks |
| L5 | LOW | Encryption at rest added to T088 | T088 |
| L4, L6, L7 | LOW | Unchanged and informational. The approver accepts them. | — |

## Findings (run 2)

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| N1 | Underspecification (vendor fact) | MEDIUM | DS-10; port contract "Remove check"; ADR-003; T047; T088 | **Proposal**: the remove check reads the old folder's permissions as the user and matches them against the token's `groups` claim. Whether real SharePoint exposes a user's remove right this way (nested groups, group overage) is a [Confirm] fact under DEC-F007-11. The simulated tests prove only the mock's copy of the rule. | The architect confirms the mechanism at G4, or names a different read, before the first sandbox run (T088 lists it). It does not block implementation in simulated mode. |
| N2 | Cross-feature dependency | MEDIUM | tasks feedback item 9; plan DEC-F007-05; data-model §1; T002, T009, T060 | The held-move field names must follow F-006's approved plan (DEC-F006-21, `srih_incompletemove`). F-006's plan is not in this checkout (**Observed**: `sdd/F-006` holds no F-006 commit, and `git grep` finds neither name), so the names could not be copied. T002 reads them from the base branch and T009 renames to match, with every rename listed in the notes. | Reviewer note: the approver says whether F-006's plan will be on the base branch before implement. If it will not, the data-model names stand until it is. |
| N3 | Design detail | LOW | `mock-specification.md` "Audit events"; T093, T071 | F-008's `AuditLogRecord` has no request-id field. The request id travels in the event `id` (`DOC-{client-request-id}-{nn}`), so F-008's contract does not change. Moves and label changes map to `FileModified`, because F-008's operation list has no `FileMoved` or `SensitivityLabelApplied`. | Accept, or ask F-008 (replanning) for `auditData.CorrelationId` and a wider operation list. Recorded in `review/impact.md`. |
| N4 | Ordering convention | LOW | tasks T093–T095 | The new tasks use numbers above T092 so existing references do not change. T095 (a test) has a higher number than T057 and T058, the build tasks it proves, but it sits before them in Phase 6. | Accept. The "Required task types" row now states the rule by position. |

## Coverage summary

All 37 FRs and 4 NFRs have at least one task and at least one test task. All 14 SCs map to tests; SC-013's F-018/F-024 clause is a hand-off check in T089.

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T008–T010, T037, T045, T053, T095, T058, T064, T078 | C1 applied |
| FR-006 | Yes | T021, T028, T047, T052–T056, T095, T057–T060, T089 | DS-10 remove check |
| FR-008 | Yes | T012, T037, T061–T064, T078, T095 | Service: set-up only |
| FR-011 | Yes | T065, T067, T076, T080, T087, T091 | H1 closed |
| FR-020 | Yes | T020, T023, T024, T028–T030 | M4 closed |
| FR-024 | Yes | T023, T031, T093, T094 | Audit recorder |
| FR-027 | Yes | T002, T003, T014, T016, T017, T019, T026, T027, T090 | M1 closed |
| FR-034 | Yes | T002, T093, T094, T071, T075, T088 | H2 closed |
| All other FRs and NFRs | Yes | as the tasks.md Coverage table | unchanged from run 1 |
| SC-001 … SC-014 | Yes | as the tasks.md SC line | SC-013's F-018/F-024 clause in T089 |

Requirements **without** tasks: none.

## Constitution alignment issues

- **P6 Identity and security by default**: no conflict left. The only service calls are folder set-up, which SIM §3.2 lists. Every user-present call, the removal included, acts as the user (NFR-SEC-A11). T078 checks the whole run, and T095 checks that no service removal happens.
- **P5 Contracts before implementation**: contracts exist before code. Lint is not run, with a decided G5 deadline.
- **P10 Test first**: every behaviour task has a test task placed before it, including T093 before T094 and T095 before T057 and T058. T009, T046, T047 and T048 each have a first-failing-run row that points to the test task covering them (T003).
- No other principle conflict found.

## Unmapped tasks

None.

## Metrics

- Total Requirements: 55 (37 FR, 4 NFR, 14 SC)
- Total Tasks: 95
- Coverage % (FR and NFR with ≥ 1 task): 100% (41/41); SCs with ≥ 1 test: 100% (14/14)
- Ambiguity Count: 1 (L6, deliberate)
- Duplication Count: 0
- Critical Issues Count: 0

Critical Issues Count: 0

## Next actions

1. The approver reviews the G4 pack and re-approves the changed spec and plan documents listed there by hash (feedback preamble).
2. The approver decides on N1 (confirm the remove-check mechanism, or name another) and N2 (where F-006's plan comes from). Neither blocks simulated-mode implementation.
3. Accept N3 and N4, or say otherwise.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After tasks feedback 2 | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | After tasks feedback 2 | `6f7c9c20abd2` |
| `specs/007-document-store-connector/tasks.md` | G4 candidate | see G4 pack |
| `specs/007-document-store-connector/test-strategy.md` | After tasks feedback 2 | `be52ed41c00b` |
| `specs/007-document-store-connector/data-model.md` | After tasks feedback 2 | `0086f10db2c7` |
| `specs/007-document-store-connector/review/tasks-feedback-1.md` | Tasks feedback 1 | `db7a4afe4fed` |
| `specs/007-document-store-connector/review/tasks-feedback-2.md` | Tasks feedback 2 | `66d37c28f95a` |
| `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` | F-008, merged | `6be0cbb9cad4` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` (as cited; not recomputed) |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
