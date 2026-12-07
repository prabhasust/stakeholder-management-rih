# Specification Analysis Report — F-040 Azure Integration Services Connector

**Ready for review (G4).** Run 1, 2026-12-08, by the analyze agent (role B07), read-only for `spec.md`, `plan.md` and `tasks.md` (`prompts/analyze-report.md`).

Critical Issues Count: 0

**Checks behind this report** (all **Observed** in this session):

- `python3 governance/scripts/check_gate.py --feature 040 --gate G3` → `GATE CHECK PASSED` (WVR-001 note). `--gate G2` → `GATE CHECK PASSED`.
- `python3 governance/scripts/check_traceability.py --feature 040 --stage tasks` → `TRACEABILITY PASSED` (requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none).
- Every test ID in `test-strategy.md` (T-OPS-01 … T-OFF-01, 69 IDs) sits on at least one task; checked by reading both files.
- Every control named in the plan's Constitution Check exists in `governance/gates/gate-catalogue.yaml`; SYS-020 is in `integration-catalogue.yaml`.
- Every file that tasks name as existing exists, except `scripts/simulated-messaging-services.ts` (new, like F-019's `simulated-assistant-services.ts`) and `governance/decisions/WVR-E2E-01-full-test-runs.md` (see M2).
- `spec.md`, `plan.md`, `data-model.md`, `contracts/messaging-port.md` hashes equal those in `tasks.md` "Sources used" and in `G3.yaml`.
- Not run: `.specify/scripts/bash/check-prerequisites.sh` (the shell refused execution: permission denied); the feature folder and the three core files were confirmed by listing instead.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| H1 | Constitution (P3 reuse rule) / cross-feature | HIGH | `tasks.md` T009, T011, T012; `plan.md` "Cross-feature dependencies" F-004; `architecture/ADR-F040-04` lines 13, 32, 40 | T009 changes F-004's G3-approved contract `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` (1.0.0 → 1.1.0) and T011–T012 change F-004's identity mock. P3 says a change to an existing shared definition "goes through a change request on the owning feature's artifact"; AGENTS.md says a public interface change needs "an ADR and a G3 change request". F-040 has ADR-F040-04 (accepted with the G3 approval) but no change-request record on F-004's side (F-019 kept one in `architecture/change-requests.md`). F-004's G3 approval goes stale when T009 lands; the plan leaves re-approval to F-040's code gate. Not rated CRITICAL because a person approved this exact change at G3 (ADR-F040-04 names the file, version and content); whether that approval counts as the change request is a decision for the G4 approver | G4 approver decides one of: (a) record in the G4 approval that the G3 acceptance of ADR-F040-04 is the change request on F-004's contract, with F-004's G3 re-approval due at G5; or (b) a person writes a CR record for F-004 before T009 starts. Either way, the implementer should not treat F-004's stale G3 as a stop |
| M1 | Inconsistency (task references) | MEDIUM | `tasks.md` "Required task types" table, lines 32–41 | The table cites task numbers from an earlier numbering: tokens "T016" (is T018, T-MCK-02); record rule "T022" (is T023, T-SCOPE-01); ring-fencing pack "T032" (is T035); "T013 to T021 before T022 onward" (mock work runs to T022; connector starts at T023); connector "T022 to T031" (is T023–T034); request id "T024" (is T026–T027); residency location rule "T022" (is T023–T024); 5-minute ready "T016" (is T022); deployment inventory "T033" (is T036, T-MCK-09). The phases, coverage table and dependencies are correct | The task planner (or a person) corrects the nine references in `tasks.md` before G4 is approved; the implementer may only tick boxes |
| M2 | Underspecification (missing input) | MEDIUM | `tasks.md` line 9 ("Which tests to run"), line 40 | The test-run scope rests on waiver WVR-E2E-01, which `tasks.md` itself says is "not yet in this checkout". **Observed**: `governance/decisions/WVR-E2E-01-full-test-runs.md` is absent here and on `main`; commit `386e6ff` holding it is on `chore/sdd-factory-setup`, `sdd/F-016`, `sdd/F-023` and others. WVR-PERF-01 ("no load run") is named only in `tasks.md`; no file records it. A1 rule 3: a missing input is a stop for the implementer | Before implement: merge the base that carries `386e6ff` into `sdd/F-040`, or name the waiver (path and commit) in the G4 approval. Record WVR-PERF-01's source (owner rule of 7 December 2026) in the G4 record |
| M3 | Inconsistency (stale status in approved plan) | MEDIUM | `plan.md` line 3 (spec "awaiting G2"), line 91 (P18 "E12 review not run"), line 95, lines 354, 357–358 (Spec change **Open**; E09, E12 **Not run**); `spec.md` line 7 ("Draft, for gate G2 again") | `reviews/plan-review.md` pass 2 records E09 and E12 as run (lines 5, 55–58), and `G3.yaml` notes say the G3 approval re-approves `spec.md` as it stands, and G2 passes. The approved plan and spec still say the opposite. A reviewer at G5 reading the plan would see open items that are closed | Do not edit the G3-approved plan for this. The G4 approval (or `implementation-notes.md` at T001) records: spec change re-approved with G3 on 2026-12-08; E09 and E12 run in plan review pass 2 |
| M4 | Inconsistency (spec vs plan) | MEDIUM | `spec.md` Edge Cases line 173 and P-02 (line 441); `plan.md` line 47, DEC-F040-04 (line 339); `data-model.md` line 26, 168; `contracts/messaging-port.md` line 90; `test-strategy.md` T-SIZE-01 | The spec edge case says the connector refuses a message larger than "the real service accepts" and that "the size limit is the one the real service documents". The plan sets `CON22_MAX_MESSAGE_BYTES` = 1,024 bytes (test-only, accepted with DEC-F040-04 at G3); the connector specification records the real limit as 256 KB **[Confirm]**. So the connector refuses messages the real service would accept. A spec statement labelled Proposal, confirmed at G2, is overridden by a lower artifact (A4 rule 1) | The G4 approver records that DEC-F040-04's 1,024-byte value is the test-only value for this build and that the SYS-020 value follows OI-06; the spec wording is aligned at its next revision. No task change |
| L1 | Inconsistency (within spec) | LOW | `spec.md` FR-028 (line 216) vs FR-004 (line 186) and Story 5 scenario 3 (line 136) | FR-028 gives only the test-only-class result for the malformed fixture ("held aside as malformed"); FR-004 and Story 5 scenario 3 also give the catalogue-as-it-stands result (reported, given back, not moved). T016 (T-KEY-01) already asserts both | Align FR-028 at the next spec revision; no task change |
| L2 | Task format | LOW | `tasks.md` T019, T020, T029, T030, T035, T036; "Parallel opportunities" | "Parallel opportunities" lists T019 with T020 and T029 with T030, but none carries `[P]`; T036 carries `[P]` "beside T035" while T035 does not | Add or drop `[P]` so the markers match the parallel list |
| L3 | Terminology drift | LOW | `spec.md` FR-006 ("not signed in", "not allowed"); `contracts/messaging-port.md`, `plan.md` (`unauthorised`, `forbidden`); "held aside" (spec) vs "dead-letter" (plan, data model) | The spec's plain-English error and state names differ from the code names. The mapping is written in the port contract, data model §4.1 and T003 (architecture §15.4 S2). The glossary holds placeholders only, so none of these is an approved term | No change; keep the mapping in `connector-specification.md` §5 and check it at T039 |
| L4 | Ambiguity (open vendor facts) | LOW | `plan.md` (3), `data-model.md` (6), `connector-specification.md` (6), `research.md` (9) **[Confirm]** markers | 24 vendor facts (largest message, delivery count defaults, lock duration, role names and others) are not yet confirmed against Microsoft documentation (DEC-F040-09, open). They do not affect simulated mode; T-SBX-00 requires them before sandbox | No change for G4; T040 carries them to the sandbox hand-off |
| L5 | Scheduling (human dependency) | LOW | `tasks.md` T042, T043 | T043 (full suite with `--maxWorkers=3`, every existing mock start-up test against its re-derived seed: FR-024, NFR-003, SC-011) cannot run until the product owner writes the new seed review records under `governance/`. Implementation will stop there by design | G4 approver plans the seed review records for the round after T042 so G5 is not held |
| L6 | Coverage note | LOW | `tasks.md` T035 | T035's tests T-RFP-01 and TS-F009-RFP-01 are not in `test-strategy.md`; they belong to F-009's existing ring-fencing pack, which T035 extends | No change; T041 lists them in the traceability output |

No CRITICAL finding: no constitution MUST is breached by the artifacts, every requirement has a task, and no task contradicts the plan (the G3 corrections T001–T005 change plan documents as the G3 approval directs).

## Coverage summary

**Functional requirements**

| Requirement key | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 six operations | Yes | T024, T028, T034; T023, T026, T033 | T-OPS-01 |
| FR-002 service identity | Yes | T009, T011, T012, T022, T027; T010, T022, T026 | See H1 |
| FR-003 exactly once | Yes | T019, T028; T018, T026 | T-DUP-01–05 |
| FR-004 held aside | Yes | T005, T019, T031; T018, T029 | T-MAL-01/02, T-HELD-01/02 |
| FR-005 retry, breaker, no state | Yes | T028, T032, T034; T030, T033 | T-FLT-01–06 |
| FR-006 shared interface | Yes | T027, T028; T023, T026 | |
| FR-007 data class filter, fail closed | Yes | T025, T031; T023, T026, T029 | T-DCF-01–04 |
| FR-008 message fields, event kinds | Yes | T014, T025; T013, T023 | T-KIND-01 |
| FR-009 record rule | Yes | T014, T019, T025; T013, T018, T023, T035 | T-SCOPE-01, T-MCK-08 |
| FR-010 modes, no live | Yes | T024; T023 | T-MODE-01/02 |
| FR-011 location | Yes | T024; T023 | T-MODE-03 |
| FR-012 request id | Yes | T020, T027; T018, T026, T033 | T-RID-01 |
| FR-013 connector specification | Yes | T004, T024, T039; T023, T039 | |
| FR-014 one contract file | Yes | T001, T021; T001, T007, T018, T023 | T-CTR-01/02 |
| FR-015 mapping | Yes | T024; T023 | T-MAP-01 |
| FR-016 contract and fault tests | Yes | T032; T030 | Sandbox half: T040 (person) |
| FR-017 no OT / market / customer target | Yes | T024, T034; T023, T033 | T-OUT-01, T-WFL-02 |
| FR-018 messaging mock | Yes | T019, T020, T021; T018 | |
| FR-019 five fault modes | Yes | T020; T018 | T-MCK-06 |
| FR-020 same interface, description | Yes | T001, T021; T018 | T-MCK-03 |
| FR-021 tokens | Yes | T012, T021; T018, T035 | T-MCK-02 |
| FR-022 one command, never deployed | Yes | T021, T022; T022, T036 | T-MCK-01, T-MCK-09 |
| FR-023 seed by script | Yes | T014; T013 | |
| FR-024 access fields, version, re-derive | Yes | T015, T042; T013, T018, T042, T043 | L5 |
| FR-025 exactly 18 + 2 | Yes | T014; T013 | T-SEED-01 |
| FR-026 no restricted content | Yes | T014; T013 | |
| FR-027 two forms, simulated marker | Yes | T015; T013 | |
| FR-028 answer key | Yes | T017; T016, T036 | L1 |
| FR-029 synthetic, not evidence | Yes | T015, T039, T040; T013 | |

**Non-functional requirements**

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| NFR-001 TLS 1.2+ | Yes | T024; T023 | T-TLS-01 |
| NFR-002 request limit | Yes | T008, T032; T008, T023, T030 | Headroom at F-036 (Q7) |
| NFR-003 offline suite | Yes | T043; T036, T043 | T-OFF-01; M2, L5 |
| NFR-004 Australian region | Yes | T024; T023 | T-MODE-03, T037 |

**Success criteria** (all need buildable test work)

| SC | Has task? | Task IDs | Tests |
|---|---|---|---|
| SC-001 | Yes | T026 | T-PUB-01/02, T-REC-01/02 |
| SC-002 | Yes | T026, T029 | T-DUP-01–05, T-MAL-01/02 |
| SC-003 | Yes | T018, T030 | T-FLT-01–06, T-REC-04, T-RET-01, T-MCK-07 |
| SC-004 | Yes | T023, T026, T029 | T-DCF-03/04, T-MAL-02 |
| SC-005 | Yes | T023 | T-MODE-01, T-MODE-03 |
| SC-006 | Yes | T013 | T-SEED-01/02/07 |
| SC-007 | Yes | T016 | T-KEY-01 |
| SC-008 | Yes | T022 | T-MCK-01 |
| SC-009 | Yes | T026 | T-RID-01 |
| SC-010 | Yes | T010, T018, T026 | T-MCK-02, T-ID-01/02 |
| SC-011 | Yes | T042 | T-SEED-05 |
| SC-012 | Yes | T018 | T-MCK-05 |

**Requirements without tasks**: none. **Out-of-scope or partial baseline IDs** (SIM-CON-09, SIM-MCK-02, SIM-M365-03, SIM-M365-06, SIM-SBX-01/02, NFR-INT-02, NFR-INT-12, SYN-SEED-06, SYN-EXT-05, SYN-CHK-08): carried to hand-off notes by T040, as the spec's coverage table says.

**User stories and edge cases**: all 52 acceptance scenarios of Stories 1–6 and the 10 edge cases map to a test ID (for example Story 2 scenario 8 → T-FLT-06; Story 4 scenario 16 → T-MCK-09; Story 5 scenario 4 → T-KEY-02; edge case "person event kind" → T-KIND-01, T-SEED-06; "oversize" → T-SIZE-01, see M4).

## Constitution alignment

No breach found. Checked against P1–P20 and Part B:

- P1: every FR, NFR and SC has a task and a test task (traceability PASSED).
- P3: reuse named in the plan; the one change to another feature's approved artifact is H1. The additions to F-002 (`createRequestRateLimiter`, new beside the unchanged function), F-003 generator and F-013 start path extend, they do not redefine.
- P5: T001 and T007 check the contracts before code; contract lint still not run (Spectral absent) — carried as a G5 item (DEC-F040-10, T001, T040).
- P6, P7, P19: refusals (T023–T025) are built before any send path (T026 onward); `SYS020_APPROVED_DATA_CLASSES = []` held equal to the catalogue (T-DCF-02).
- P10: each phase puts failing tests before code; regression guards name one mutation; served-when-started through `startSystem()` (T022, T-MCK-01).
- P18: mock (T018–T022) before connector (T023 onward); live refused; sandbox for a person (T040).
- Part B Art. 2.4: no task writes a human-owned file; T042 lists seed review records for a person.

## Unmapped tasks

None. T001–T006 carry the six G3 approval corrections and trace to FR IDs; T037–T043 are closing tasks with FR or NFR IDs.

## Metrics

- Total requirements: 45 (FR-001–FR-029, NFR-001–NFR-004, SC-001–SC-012)
- Total tasks: 43 (T001–T043, 10 phases)
- Coverage: 100% (45 of 45 with at least one task)
- Ambiguity count: 1 (L4)
- Duplication count: 0
- Critical issues: 0 (HIGH 1, MEDIUM 4, LOW 6)

## Next actions

- No CRITICAL issue, so `/speckit-implement` may follow once a person approves G4.
- Before approving G4: decide H1 (record the change-request basis for F-004's contract), have M1 corrected in `tasks.md`, and make WVR-E2E-01 readable in this checkout or name it in the approval (M2).
- Record in the G4 approval: M3 (statuses that are closed), M4 (1,024 bytes is DEC-F040-04's test-only value), L5 (seed review records after T042).
- LOW items L1–L3 can wait for the next revision of their files.

Would you like concrete remediation text for H1, M1 and M2? Nothing is applied without a person's go-ahead.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | re-approved with G3, 2026-12-08 | `9975a6e7c998` |
| `specs/040-azure-integration-services-connector/plan.md` | G3 approved 2026-12-08 | `fb6fbbad3d49` |
| `specs/040-azure-integration-services-connector/tasks.md` | tasks stage | `a22961e05455` |
| `specs/040-azure-integration-services-connector/data-model.md` | G3 approved | `7d476d44458b` |
| `specs/040-azure-integration-services-connector/contracts/messaging-port.md` | G3 approved | `5bfeb41691a9` |
| `specs/040-azure-integration-services-connector/connector-specification.md` | plan stage | `4902ac44de61` |
| `specs/040-azure-integration-services-connector/test-strategy.md` | plan stage | read, not hashed |
| `specs/040-azure-integration-services-connector/reviews/plan-review.md` | pass 2 | read, not hashed |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-04-messaging-service-identity.md` | G3 accepted | read, not hashed |
| `governance/approvals/040-azure-integration-services-connector/G3.yaml` | 2026-12-08 | read, not hashed |
| `.specify/memory/constitution.md` | current | `973481983343` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | read, not hashed |
| `prompts/analyze-report.md` | unversioned | read, not hashed |
