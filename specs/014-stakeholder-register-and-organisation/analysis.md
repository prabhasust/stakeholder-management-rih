Ready for review

# Specification Analysis Report — F-014 Stakeholder register and organisation structure

Stage: analyze (B07, read-only for `spec.md`, `plan.md`, `tasks.md`). Date: 2026-12-05. Protocol:
`prompts/analyze-report.md`.

**Re-checked after tasks feedback 1 (5 Dec 2026).** The first analysis read `tasks.md` `8f726e170351` against
`spec.md` `b6229c14b703` and `plan.md` `f52ff07e23e0`. Tasks feedback 1 (`review/tasks-feedback-1.md`) decided U1 as
DEC-F014-15 and every other finding; the edits it asked for are in `tasks.md`, `spec.md` (Clarifications, FR-029;
SCH-24, SCH-25), `plan.md` (DEC-F014-15 row), `data-model.md` §2 and `test-strategy.md` (TS-37, TS-40). The
findings table below keeps each original finding and states how it was resolved.

Inputs re-checked (SHA-256, first 12): `tasks.md` `08f2fa9d7fc4` (working tree, **not yet committed**); `spec.md`
`1e71128b6969`; `plan.md` `8d33847d4d4f`; `data-model.md` `9255715fe899`; `test-strategy.md` `495fc7706354`;
`traceability.md` `70ce67d7a7de` (regenerated); constitution 1.4.0 `973481983343`.

Gate check before the feedback: `check_gate.py --feature 014 --gate G3` → GATE CHECK PASSED. After the feedback's
edits: GATE CHECK FAILED with G2 STALE (`spec.md`) and G3 STALE (`plan.md`, `data-model.md`) (**Observed**). This is
expected: the feedback directed those edits, and a person re-approves them with G4 (finding P3).
Traceability: `check_traceability.py --feature 014 --stage tasks` → PASSED; requirements without tasks: none; tasks
without trace IDs: none; IDs in tasks not in spec: none (**Observed**, after the edits).

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|
| U1 | Underspecification | HIGH | spec.md FR-029, FR-023, FR-011, SC-007; tasks.md T013, T014; `data/synthetic/local-cast.ts:19-23` | FR-029 and T014 make "one person record per cast person". The cast also holds client staff (`personKind: "evoenergy"`, `isEngager`), who are the hub users that FR-023 says get **exactly one** internal person, **created only by the directory sync** (FR-011: never by hand). Neither the spec, `data-model.md` nor T014 says what person type the seed gives a client-staff cast member, or how the sync's upsert by `hubUser` meets a seeded row. Either reading breaks something: seeded as External → client staff are wrong type; seeded as Internal → a second internal person per account (SC-007 "exactly one") or an internal person not made by the sync (**Inferred**). | Before T013 is written, a person decides: FR-029's "cast" means the government cast only, and internal people come only from the sync (recommended), or another rule. Record the decision in `implementation-notes.md` and make T013 assert it (count of internal persons per account = 1 after a sync on the regenerated seed). |
| O1 | Inconsistency (task order) | MEDIUM | tasks.md T015, T016 | T015 writes TS-03 (probe) and TS-05 (canary sweep) over "every register read door" and T016 says "T015's backend parts pass". But T016 builds only 6 of the 8 read doors; `checkDuplicates` is built in T019 and `getOrganisationTree` in T026. T016 also says only "unwired **write** doors answer 501". The probe and sweep cannot pass over two unbuilt read doors at T016. | Implementer notes in `implementation-notes.md` that TS-03 and TS-05 cover `checkDuplicates` from T019 and `getOrganisationTree` from T026, and that those two read doors answer 501 until then. No change to scope. |
| O2 | Inconsistency (dependencies) | MEDIUM | tasks.md T034, T035, "Dependencies", "Parallel examples" | T034/T035 claim TS-02 passes for all 19 operations, which needs T019, T021, T026, T029 and T033. The Dependencies section says US9 "needs T016" only, and says US9 can be built beside US2 and US3. Built in that order, T035's TS-02 claim fails. | Treat "TS-02 all 19" as met after the last build task (or at T040), or read US9 as after US8 as the story order states. Record which in `implementation-notes.md`. |
| C1 | Coverage (NFR) | MEDIUM | spec.md NFR-002; test-strategy.md TS-40; tasks.md T015 | NFR-002 asks for WCAG 2.1 AA on **every** screen, the FS 9.7 responsive rules and about Year 8 reading level. TS-40 scans the list, both pages, the forms and the duplicate warning only. No task checks the owner picker, the move dialog, the archive and confirm steps, responsive layout or reading level. | Extend the TS-40 suite in T015 to the owner, move, archive and confirm dialogs and the tree, and add a responsive viewport pass. Reading level: record as a reviewer check at G5 or a manual check in T038. |
| C2 | Coverage | MEDIUM | spec.md FR-019, Edge Cases (move across scopes); tasks.md T025 | FR-019 says "Users who may update an organisation MUST be able to move it". TS-23 tests that people and units stay and that an own-ancestor move is refused, but not that a user who may **not** update the organisation is refused. The edge case "a branch moved under an organisation in another scope keeps its own scope and sensitivity" (**Proposal**) has no test. | Add both assertions to `tests/system/register-move.test.ts` in T025 (data from the pack). |
| C3 | Coverage | LOW | spec.md FR-013 last sentence; tasks.md T020 | "A stakeholder with no primary owner (migrated) keeps its responsible person until a primary owner is assigned" is not asserted. T020 checks only the "No primary owner" wording. | Add one assertion to TS-17 in T020: the planted no-owner stakeholder's `responsiblePerson` is unchanged until a primary owner is assigned, then equals it. |
| C4 | Coverage | LOW | spec.md FR-028; tasks.md T004 | FR-028 asks for five fault-mode tests for every directory operation the feature adds or changes. T004 maps the new fields in `listUsers` and `getUserAccount`, but runs fault modes on `listUsers` only. | Run the five fault modes on `getUserAccount` too, or record in `implementation-notes.md` that the sync never calls it. |
| C5 | Coverage | LOW | spec.md SC-010 ("in the pipeline test"); tasks.md T038 | T015 adds `test:perf:register` and T038 runs it locally. No task puts it in CI (workflows are human-owned). | T038's hand-off note proposes the CI step under `pipeline/proposed/` for a person to install. |
| A1 | Ambiguity | LOW | spec.md FR-026, Story 9 sc. 1; tasks.md T034 | "Usable on links at once" / "offered on the next link pick": F-014 adds no link door. T034 can only show it through `listReferenceValues`. | T034 states that the link pick is observed through `listReferenceValues` (the list a link form reads); the link door itself is a later feature's. |
| P1 | Process | LOW | `tasks.md` (working tree), `traceability.md` (untracked) | The analysed `tasks.md` is uncommitted (renumbering since snapshot `2e317c3`), and `traceability.md` is untracked. The G4 pack hashes the working-tree file. | Commit both before approving G4 so the approved hash is in history. |
| P2 | Process (expected) | LOW | tasks.md T002 | T002 edits `plan.md`, `test-strategy.md`, `threat-model.md` and `architecture/CR-F014-01-…md` as the G3 record asks, so G3 will report STALE for them during implement. AGENTS.md allows this; a person re-approves at the code gate. | None now. Reviewer checks T002's list in `implementation-notes.md` at G5. |
| P3 | Process (expected) | LOW | `spec.md`, `plan.md`, `data-model.md` | Tasks feedback 1 directed DEC-F014-15 into the spec Clarifications and FR-029, the plan's "Decisions and waivers" and data-model §2, so G2 and G3 now report STALE for those files (**Observed**). | A person re-approves `spec.md`, `plan.md` and `data-model.md` with G4 (see the G4 pack §6). |

### Status after tasks feedback 1

| ID | Status | How (where) |
|---|---|---|
| U1 | **Resolved** | DEC-F014-15 (product owner, 5 Dec 2026): FR-029's cast is the government cast (40, SYN 9.1); client staff are internal people only from the sync. Spec Clarifications and FR-029, plan "Decisions and waivers", data-model §2, TS-37; T013 asserts external persons = government cast, no seeded internal person, Local people count over the government population, and (`register-pack-internal-people.test.ts`, passes at T031) one internal person per identity-seed account after a sync |
| O1 | **Resolved** | T016: `checkDuplicates` and `getOrganisationTree` answer 501 until T019 and T026, which add them to the probe's door registry; T015's TS-03 and TS-05 name them; T019 and T026 "passes" lines include TS-03 and TS-05 |
| O2 | **Resolved** | "All 19 operations" TS-02 claim moved from T034/T035 to T040; US9 still depends on T016 only; Polish follows every build task |
| C1 | **Resolved** | T015 TS-40 covers the owner picker and owner flows, tree and move dialog, archive confirm and "Confirm record", each open, plus a responsive pass at 1280, 1024 and 375 px (FS 9.7 bands); TS-40 row updated; T022, T026, T029, T033 "passes" lines; Year 8 reading level by the named G5 reviewer check RC-F014-RL, recorded in T038 |
| C2 | **Resolved** | T025: move refused 403 for a user F-006 refuses `edit`; a branch moved into the other scope keeps its own scope and sensitivity |
| C3 | **Resolved** | T020 (TS-17): the no-owner stakeholder keeps its responsible person until a primary owner is assigned, then equals it |
| C4 | **Resolved** | T004: five fault modes on `getUserAccount` as well as `listUsers` |
| C5 | **Resolved** | T038 writes `pipeline/proposed/ci-f014-additions.yml` and `pipeline/proposed/F-014-handoff.md` |
| A1 | **Resolved** | T034: the link pick is observed through `listReferenceValues` (most restrictive reading; ASSUMPTION recorded in `review/impact.md`) |
| E05 check 5 | **Resolved** | T003 and T004: request id reaches the mock for every new CON-08 operation and each changed CON-01 call (review "worth fixing") |
| Review item 9 | **Resolved** | T015: F-013's door-inventory test is confirmed unchanged; edited only if it fails, with the reason in `implementation-notes.md` |
| P1 | **Open** | `prompts/apply-feedback.md` rule 4 forbids this step to commit; a person commits `tasks.md` and `traceability.md` before approving G4 (Reviewer note in `tasks.md`) |
| P2 | Open (expected) | Unchanged |
| P3 | Open (expected) | New; re-approval with G4 |

No duplication and no constitution conflict was found. No task contradicts the plan: the 19 operations (8 read, 11
write), the 40-task cap, one CR per task, TS-01 first, DEC-F014-12, DEC-F014-13 and the audit-call-context design
match the plan and the G3 record.

## Coverage summary

| Requirement | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T012, T016, T017, T027; T011, T015, T025 | |
| FR-002 | Yes | T016, T019, T026, T040; T001, T015 | O1 resolved: two read doors join the probe and sweep at T019 and T026; TS-02 all 19 at T040 |
| FR-003 | Yes | T012, T016, T017; T011, T015 | |
| FR-004 | Yes | T012, T016, T017; T011, T015 | |
| FR-005 | Yes | T017; T015 (TS-08) | |
| FR-006 | Yes | T019; T018 | |
| FR-007 | Yes | T019, T035; T018, T034 | |
| FR-008 | Yes | T019; T018 | |
| FR-009 | Yes | T019; T018 | |
| FR-010 | Yes | T007, T019; T003, T018 | |
| FR-011 | Yes | T009, T019, T029; T005, T018, T028 | U1 |
| FR-012 | Yes | T002, T007, T021, T022; T003, T020 | |
| FR-013 | Yes | T021; T020 | C3 |
| FR-014 | Yes | T019, T021, T022; T018, T020, T030 | |
| FR-015 | Yes | T021; T020 | |
| FR-016 | Yes | T016, T024; T015, T023 | |
| FR-017 | Yes | T024; T023 | |
| FR-018 | Yes | T026; T025 | |
| FR-019 | Yes | T026; T025 | C2 |
| FR-020 | Yes | T007, T016, T026, T027; T003, T015, T025 | D14 confirmation recorded in G3 (OI-F014-10 closed) |
| FR-021 | Yes | T002, T007, T026; T003, T025 | |
| FR-022 | Yes | T029; T028 | |
| FR-023 | Yes | T007, T008, T009, T031; T003, T004, T005, T030 | U1 |
| FR-024 | Yes | T007, T017, T033; T003, T015, T032 | |
| FR-025 | Yes | T002, T007, T010, T033; T003, T006, T032 | |
| FR-026 | Yes | T035; T034 | A1 |
| FR-027 | Yes | T017, T019, T022; T015, T018 | |
| FR-028 | Yes | T002, T007, T008, T016, T036, T038; T001, T003, T004, T015 | C4 |
| FR-029 | Yes | T014, T031; T013 | U1 resolved (DEC-F014-15) |
| FR-030 | Yes | T014; T013 | |
| FR-031 | Yes | T014; T013 | |
| FR-032 | Yes | T014; T013 | |
| FR-033 | Yes | T014; T013 | |
| NFR-001 | Yes | T017, T038; T015 (TS-39) | |
| NFR-002 | Yes | T017, T019, T022, T026, T029, T033, T038; T015 (TS-40), T018 (TS-30) | C1 resolved (dialogs, responsive pass, RC-F014-RL at G5) |
| NFR-003 | Yes | T037, T040; T013, T037 (TS-41) | |
| SC-001 | Yes | T016; T015, T025 | |
| SC-002 | Yes | T019; T018 | |
| SC-003 | Yes | T021; T020 | |
| SC-004 | Yes | T016, T024; T015, T023 | |
| SC-005 | Yes | T026, T027; T025 | |
| SC-006 | Yes | T029; T028 | |
| SC-007 | Yes | T009, T031; T005, T018, T030 | U1 |
| SC-008 | Yes | T033; T032 | |
| SC-009 | Yes | T035; T034 | |
| SC-010 | Yes | T038; T015 (TS-39) | C5 |
| SC-011 | Yes | T014; T013 | |
| SC-012 | Yes | T007, T008, T016; T003, T004, T015 | |

Requirements without a task: **none**. Out-of-scope IDs carried only by T039 (release notes): FS-INT-04, FS-ACC-05,
BRU-06, NFR-DAT-09, FS-NOT-07, FS-ADM-01, NFR-PERF-01, NFR-PERF-09, FS-R2-03, SYN-SAF-05, FS-DM-02.

## Constitution alignment issues

None. The plan's Constitution Check (P1–P20) is carried into tasks: P5 by T001/T002 first; P10 by test-first pairs and
`startSystem()`; P7 by T015 (TS-03, TS-05), T018 (TS-12) and T025 (TS-24); P6 by T003 (RS-18, RS-19, TS-44) and T030;
P15 by "no new package". No task writes a human-owned file.

## Unmapped tasks

None. Every task T001–T040 names at least one FR, NFR or baseline ID.

## Metrics

- Total requirements: 48 (FR 33, NFR 3, SC 12)
- Total tasks: 40
- Coverage: 100% (48 of 48 with at least one task)
- Ambiguity count: 0 (A1 resolved)
- Duplication count: 0
- Findings raised: HIGH 1, MEDIUM 4, LOW 7 (P3 added at the re-check). Open after tasks feedback 1: HIGH 0,
  MEDIUM 0, LOW 3 (P1, P2, P3; all process)

Critical Issues Count: 0

## Next actions

- No CRITICAL or HIGH finding is open, so G4 is not blocked by this report.
- Re-approve `spec.md`, `plan.md` and `data-model.md` with G4 (P3), and commit `tasks.md` and `traceability.md`
  before approving (P1).
- P2 stays expected: T002's plan-document edits are re-approved at the code gate.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/014-stakeholder-register-and-organisation/spec.md` | after tasks feedback 1 (SCH-24, SCH-25) | `1e71128b6969` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | after tasks feedback 1 (DEC-F014-15) | `8d33847d4d4f` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | after tasks feedback 1 (§2 note) | `9255715fe899` |
| `specs/014-stakeholder-register-and-organisation/tasks.md` | working tree, after tasks feedback 1 | `08f2fa9d7fc4` |
| `specs/014-stakeholder-register-and-organisation/test-strategy.md` | after tasks feedback 1 (TS-37, TS-40) | `495fc7706354` |
| `specs/014-stakeholder-register-and-organisation/traceability.md` | regenerated, untracked | `70ce67d7a7de` |
| `specs/014-stakeholder-register-and-organisation/review/tasks-feedback-1.md` | 5 Dec 2026 | see G4 pack |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `data/synthetic/local-cast.ts` | pack 2.5.0 (read to check U1) | not hashed |
| `prompts/analyze-report.md` | unversioned | not hashed |
