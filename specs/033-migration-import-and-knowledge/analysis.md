# Specification Analysis Report — F-033 Migration, Import and Knowledge Capture

**Needs input.** Prepared 2026-12-10 by the analyze agent (role B07). This is a read-only analysis of `spec.md`, `plan.md` and `tasks.md`; none of them was changed. Statements are **Observed** (checked in this checkout in this session) or **Inferred** (reasoned from the text).

Critical Issues Count: 0

## Inputs checked

| Check | Result |
|---|---|
| `check_gate.py --feature 033 --gate G3` | **Observed** GATE CHECK PASSED (waiver WVR-001 noted) |
| `check_traceability.py --feature 033 --stage tasks` | **Observed** TRACEABILITY PASSED: no requirement without a task, no task without a trace id, no unknown id |
| Plan-stage hashes against `G3.yaml` | **Observed** equal: `plan.md` `03a5fb34c638`, `data-model.md` `cf073fa3f123`, `research.md` `3b7a1714d3de`, `threat-model.md` `347d95bc6202`, `quickstart.md` `1530a1ad6041`, `cost-model.md` `df2933b08de0`, `contracts/notes-workbooks-ports.md` `927e56389552`, `contracts/migration-bff.openapi.yaml` `3049fccc4184`, `contracts/migration-screens-ui.md` `483290dc2c9c` |
| `spec.md` (G2-approved) | **Observed** `92cc668ae574` |
| Test ids TS-01 to TS-41 in `test-strategy.md` against `tasks.md` | **Observed** every id is on a task |
| `.specify/extensions.yml` | no `before_analyze` or `after_analyze` hook |

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| H1 | Inconsistency | HIGH | `governance/approvals/033-…/G3.yaml` notes; `features.yml` F-033 `depends_on`; `tasks.md:31`, `:453` | The G3 approval note says "OI-02: the product owner is adding F-007, F-018, F-019 and F-020 to depends_on; **the build waits for F-020**". **Observed**: `features.yml` still lists only `[F-014, F-016]`, and `specs/020-*` does not exist. `tasks.md` builds the feature now, with the AI part held behind the `ProposalSource` seam (DEC-F033-01). The plan supports the held approach, so the tasks do not contradict the plan. They do contradict the G3 note. | The G4 approver states in writing which applies: (a) build now with the AI part held, as the plan and tasks say; or (b) wait for F-020. If (a), record that the G3 note is superseded. |
| H2 | Governance / authority | HIGH | `tasks.md:18`; `architecture/change-requests.md` (CR-F033-02 part E, CR-F033-05); `ADR-F033-01` to `07`; `governance/decisions/agent-delegation.yaml` `not_delegated` | `tasks.md` says the seven change requests "are Proposed and decided at G3 (the G3 approval is the decision to build them)". **Observed**: every CR and ADR still reads **Proposed**. `change-requests.md` and the ADRs are not among the files hashed in `G3.yaml`. G3 was recorded by the coordinator under DLG-001, and DLG-001 does not delegate "any change to security controls, data handling, residency or cost". CR-F033-02 adds new access conditions to F-006 and narrows a security control. CR-F033-05 changes BFF body limits. Both are security-control changes. | A person (the security lead, with the product owner as owner of F-006 and F-018) records acceptance of CR-F033-01 to 07 and ADR-F033-01 to 07, bound to their hashes, before implement. The alternative is a G4 condition that blocks T009 to T014, T032, T053, T063, T065, T075 and T077 until that record exists. |
| H3 | Governance / data handling | HIGH | `tasks.md:30`; `spec.md:25`, FR-030, OI-05; `review/plan-feedback-1.md:5` | `tasks.md` treats Q5 as "the owner's decision, option A, final (10 Dec 2026)". The spec says Q5 is owned by the product owner with the catalogue and compliance owners and is "not delegated". **Observed**: the only record is in the coordinator's own text (plan-feedback-1, G3 notes). `governance/decisions/` holds no Q5 decision. Option A is the most restrictive option, so the build would be the same either way. The risk is that "final" gets recorded without a person's decision. | Either point to a person's Q5 decision record, or have T002 and T106 record Q5 as "interim A, owner to decide A or B", as the spec and DLG-001 require. |
| H4 | Cost | HIGH | `cost-model.md` ("build ≤ 40 tasks"); `tasks.md:32`, T106 | The approved cost model estimates at most 40 build tasks. `tasks.md` has 107, about 2.7 times that. The task list records the gap for the cost owner (T106) but goes ahead anyway. DLG-001 does not delegate cost changes. | The cost owner (product owner) accepts the 107-task build in writing at G4, or asks for a re-estimate in `cost-model.md` through the plan's change path. |
| H5 | Constitution P10 (served when started) | HIGH | T079, T085, T086; plan P10 row | The tests for proposal decisions (FR-024, FR-029 participant rule; TS-18) use a test-only `ProposalSource`. In the started system the seam is unbound, so `requestSessionProposals` always answers `ai_unavailable` and no proposal ever reaches `decideSessionProposal` through the start path. P10 says such a part is reported as a gap, never as done. `tasks.md` does not say this for T086 or FR-024, and the journey T099 skips the decision path. | Add a G4 condition, or a note in T106, that the proposal-decision path is reported as a P10 start-path gap (held with DEC-F033-01) until F-020 is bound, and is not reported as built. |
| M1 | Inconsistency | MEDIUM | `plan.md:43` vs `spec.md` FR-052 | The plan's Scale/Scope says "pilot counts 40 organisations, 55 people, 30 interactions, 20 links, 14 unverified (FR-052)". FR-052 gives 40 duplicate people, 55 leavers, 30 disagreements, 20 missing or misspelt organisations and 14 unverified. The tasks (T019) follow the spec correctly. | Correct the line when the plan is next re-approved. T002 already edits `plan.md`, but it says "change nothing else", so this needs the approver's say-so. |
| M2 | Inconsistency | MEDIUM | `tasks.md:20`, `:21`, T002 | The stale-approval note lists the plan documents T002 changes (`research.md`, `data-model.md`, `threat-model.md`, `plan.md`). It leaves out `contracts/notes-workbooks-ports.md`, which T002 also changes and which `G3.yaml` hashes. The "Approved contracts" rule on line 21 allows only parse fixes. T002 calls the ports file "not an approved OpenAPI operation", but G3 lists it. | The approver confirms that T002's ports-document sentence (which G3 itself asked for) is allowed, and that G3 STALE for that file is expected. |
| M3 | Inconsistency | MEDIUM | T063; `tasks.md:21`; `plan.md:117` | T063 changes another feature's approved contract (`specs/018-capture/contracts/capture-bff.openapi.yaml`, a new `CaptureSourceType` enum value). The general rule says any change to a field of an approved contract is a stop. CR-F033-03 is the stated authority, but it is still Proposed (H2). | Settle this with H2. Once CR-F033-03 is accepted, name it in the G4 record as the exception to line 21, and ask the F-018 code owner to accept it at G5. |
| M4 | Ambiguity | MEDIUM | `spec.md` NFR-003 | "the alert MUST be raised in near real time": no number is given. T069 checks that the alert is raised (above 500 rows, not at 500) but not when. | Accept as written (the timing is F-008's existing path), or give a number in the next spec change. |
| L1 | Inconsistency | LOW | `plan.md:309`; T017; `spec.md` FR-050, US6-s20 | The plan maps FR-050 to "content types 17 to 19" and T017 asserts 17, 18 and 19. The spec lists 17 to 20. Content type 20 (the transcript) is built by T023 and is checked only indirectly, through T019's "transcript trap" and "in no mock seed". | Make TS-30 (T019) assert that the type-20 transcript is in the pack. |
| L2 | Coverage (edge case) | LOW | `spec.md` edge "same person in ARIA twice with different organisations"; T036 | TS-08 maps this edge to `duplicate-ambiguous`. T036 also says "two duplicates inside one batch end as one Loaded and one Merged". The answer key must tell the two cases apart. | The implementer makes sure the key has one row of each kind and T036 names both. |
| L3 | Coverage (edge case) | LOW | `spec.md` edge "staged file is empty"; T035 | T035 tests a missing column but not an empty file. | Add an empty-file case to T035. |
| L4 | Terminology | LOW | `spec.md` Story 8 sc. 6 vs T056, T088 | The spec uses "not signed in" and "timed out". The tasks use the codes `unauthorised` and `timeout`. **Inferred**: these are the shared error list's code names (CF-08). | No change needed if CF-08 maps them. The implementer cites the mapping in `implementation-notes.md`. |
| L5 | Coverage (sandbox) | LOW | `spec.md` Story 8 sc. 13; T089, T104 | Only the simulated half of sc. 13 is tested (no tenant credential). Getting credentials from the key vault through a managed identity in sandbox is not listed in the T104 hand-off. | Add it to T104's list. |
| L6 | Dependency text | LOW | `tasks.md:453` | Phase 9 "needs … Phase 4 for the documents mock". The documents mock is F-007's existing mock. Phase 4 builds the notes and workbooks mocks. | Wording only. |
| L7 | Ordering | LOW | T032, T039, T062 | T032, T039 and T062 all edit `scripts/simulated-access-services.ts`, but Phase 7 is marked as able to run beside Phase 5. | Run T039 and T062 one after the other, or note the shared file. |
| L8 | Spec premise | LOW | `spec.md` FR-013 | FR-013 says F-014 has no `source` field. The plan **Observed** that F-014 already holds `source` and `verified`. This is recorded in `checklists/spec-changes.md`, and T002 adds the note. | No action at G4. Carry to the next spec change. |

## Coverage summary

| Requirement | Has task? | Task ids (test → build) | Notes |
|---|---|---|---|
| FR-001 to FR-021 | Yes | see `tasks.md` traceability table | — |
| FR-022 | Test only (held) | T082 (skipped) | Held, DEC-F033-01; no build task by design |
| FR-023 | Test only (held) | T082 (skipped) | Held, DEC-F033-01 |
| FR-024 | Yes | T079 → T085, T086 | Start-path gap until F-020 (H5) |
| FR-025 | Partial | T059, T081 → T064, T086; AI part T082 held | Non-AI part built |
| FR-026 to FR-054 | Yes | see `tasks.md` traceability table | FR-029 decision path as H5 |
| FR-055 | Test only (held) | T082 (skipped); key `extractions[]` by T021 | Held with F-020 |
| NFR-001 to NFR-005 | Yes | T046/T052, T045, T069/T074, T029/T032, T047…T098 | NFR-003 timing unmeasured (M4) |
| SC-001 to SC-012 | Yes | see `tasks.md` traceability table | — |
| SC-013 | Test only (held) | T082 (skipped); T026 non-AI part | Held |

Requirements with no task at all: **none**. Requirements whose only task is a held, skipped test, with no build task: FR-022, FR-023, FR-055, SC-013. The plan and DEC-F033-01 hold them on purpose.

## Constitution alignment

No principle is breached by the artifacts as written. Points for the approver:
- P10: H5, the proposal-decision path is not served when started.
- P14: H4, the task count is well above the cost estimate.
- P5: still Open until T001 passes (the plan says so; T001 runs first).
- P6 and P9: conditions OI-01 (scopes not registered) and OI-03 (residency) are carried. No scope string is written in code (T089, T102).

## Unmapped tasks

None (**Observed**, `check_traceability.py`).

## Metrics

- Total requirements: 73 (FR 55, NFR 5, SC 13)
- Total tasks: 107
- Coverage (requirements with at least one task): 100% (73/73). With a build task or a deliberate record-only task: 69/73. The four held ones are listed above.
- Ambiguity count: 1 (M4)
- Duplication count: 0
- Critical issues count: 0

## Next actions

- No CRITICAL issue. G4 may proceed, but H1 to H4 need a person's written decision, because DLG-001 does not delegate security controls, data handling or cost. H5 needs a written condition.
- The M and L items can be G4 conditions or notes to the implementer. None of them needs `/speckit-specify` or `/speckit-plan` to run again. M1 and L1 can go into the next plan re-approval at G5.

Would you like me to suggest concrete remediation edits for the top 5 issues? (Nothing will be applied without your approval.)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `specs/033-migration-import-and-knowledge/plan.md` | G3-approved | `03a5fb34c638` |
| `specs/033-migration-import-and-knowledge/tasks.md` | tasks stage | `fe6ad5a3ee86` |
| `specs/033-migration-import-and-knowledge/test-strategy.md` | G3 | `5f8e5640db99` |
| `specs/033-migration-import-and-knowledge/cost-model.md` | G3-approved | `df2933b08de0` |
| `governance/approvals/033-migration-import-and-knowledge/G3.yaml` | 2026-12-10 | `afb600087655` |
| `governance/decisions/agent-delegation.yaml` | DLG-001 | not hashed |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `prompts/analyze-report.md` | Unversioned | not hashed |
