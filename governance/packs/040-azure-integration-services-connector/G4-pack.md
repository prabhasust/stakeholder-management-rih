Ready for review

# G4 pack — 040-azure-integration-services-connector — prepared by agent for human review

Addressed to the tech lead (G4 approver; under WVR-001 the product owner). Prepared 2026-12-08 by the analyze agent (role B07). The approver is a named person, not an agent, and not the author of the tasks.

## 0. Analysis result (run 1)

Critical Issues Count: 0

Full report: `specs/040-azure-integration-services-connector/analysis.md`; summary: `analysis-report.md` in this folder.

| ID | Severity | What a person does before or at G4 |
|---|---|---|
| H1 | HIGH | Decide the change-request basis for F-004's contract change (T009, T011, T012): record that ADR-F040-04's G3 acceptance is the CR and F-004's G3 is re-approved at G5, or have a CR for F-004 written before T009 |
| M1 | MEDIUM | Have the nine stale task numbers in `tasks.md` "Required task types" corrected (the implementer may only tick boxes) |
| M2 | MEDIUM | Make WVR-E2E-01 readable in this checkout (merge the base carrying `386e6ff`) or name it, with its commit, in the G4 approval; record WVR-PERF-01's source |
| M3 | MEDIUM | Record in the G4 approval that the spec change was re-approved with G3 and that E09 and E12 ran in plan review pass 2 (the approved plan still says otherwise) |
| M4 | MEDIUM | Record that 1,024 bytes is DEC-F040-04's test-only message limit; the SYS-020 value follows OI-06 |
| L1–L6 | LOW | No action needed for G4; L5: plan the seed review records for the round after T042 |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/040-azure-integration-services-connector/tasks.md` | `a22961e05455f222ad3e080b5c16fadc9e5d7c023ad69d24a1ad66902a6abc08` |
| `specs/040-azure-integration-services-connector/analysis.md` | `ea96ebcf175f6fe4c8b15aec6132daaf38ff2d066a96115914522066d975671a` |
| `specs/040-azure-integration-services-connector/traceability.md` | `122cd717057cbe85dfeb655ee040801c1248ec230789b4678b1c80f682325bd5` |

If M1 is fixed in `tasks.md`, its hash changes and this table must be refreshed before the approval record is written.

**Confirmed by hash** (**Observed** with `shasum -a 256` in this step; each equals G3-pack §1): the plan-stage files the tasks build from that are not in `G3.yaml`.

| File | SHA-256 (12) |
|---|---|
| `spec.md` | `9975a6e7c998` |
| `test-strategy.md` | `5eb0005bd3d5` |
| `connector-specification.md` | `4902ac44de61` |
| `mock-specification.md` | `4e18bd2dabb2` |
| `docs/architecture/architecture.md` | `ea76b73e31e2` |

The G3-approved files (`plan.md` `fb6fbbad3d49`, `data-model.md` `7d476d44458b`, `contracts/messaging-port.md` `5bfeb41691a9` and the rest of `G3.yaml`) are unchanged: `check_gate.py --gate G3` **Observed** PASSED.

## 2. Summary in five lines

1. 43 tasks in 10 phases: G3 corrections T001–T006; contracts, limiter and CON-22's own identity T007–T012; seed T013–T015; answer key T016–T017; mock T018–T022; refusals T023–T025; publish and receive T026–T028; failures T029–T032; workflow T033–T034; closing T035–T043.
2. The mock and seed come before any connector code (CF-17), and every refusal (no approved class, record rule, mode, location) is built before any send path.
3. Every phase puts failing tests first; regression guards name one mutation each; the mock is reached through `startSystem()` (T-MCK-01).
4. No task edits `spec.md` or a human-owned file; the pack version is raised last (T042) and T043 waits for the product owner's seed review records.
5. The analysis found no CRITICAL issue; one HIGH (F-004 change-request basis) and four MEDIUM items are for the G4 decision or a small `tasks.md` correction.

## 3. Trace coverage

- FR-001–FR-029 and NFR-001–NFR-004: each has a build task and a test task.
- SC-001–SC-012: each mapped to a test task via `test-strategy.md`.
- Every test ID in `test-strategy.md` sits on a task; all 52 acceptance scenarios and 10 edge cases map to a test.
- `check_traceability.py --feature 040 --stage tasks` **Observed** `TRACEABILITY PASSED` (no requirement without a task, no task without an ID, no ID outside the spec).
- Out-of-scope and partial baseline IDs are carried to hand-off notes by T040.

## 4. Review results

- Analyze: 0 CRITICAL, 1 HIGH, 4 MEDIUM, 6 LOW.
- Independent tasks review (E05): **not run** — a builder does not arrange its own review; the coordinator decides whether one is needed before G4.
- Earlier reviews carried in: plan review pass 2 (0 blocking), E09 and E12 run in that pass; contract lint 17 errors recorded at G3 (12 fixed by T001; 5 kept as recorded exceptions pending a ruleset decision).

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| H1: change-request basis for F-004's contract and mock change; F-004 G3 re-approval | Tech lead / architect | G4 (decision); G5 (re-approval) |
| M2: WVR-E2E-01 available to the implementer; WVR-PERF-01 source | Coordinator | Before implement |
| Contract lint (Spectral) and the vendor-contract exception decision (DEC-F040-10) | Tech lead | G5 |
| Seed review records after T042 (DEC-F040-01) | Product owner | Round after T042 |
| OI-02, OI-03, OI-06, OI-04 catalogue entry, DEC-F040-05, DEC-F040-09 | Security lead; person running the sandbox; tech lead; compliance owner | Before any sandbox run |

## 6. Changes since last approval

Not a re-approval. `tasks.md`, `traceability.md` and `analysis.md` are new. No G3-approved file changed.

## 7. Agent self-check

- Rules followed: A1, A4, A6; read-only for `spec.md`, `plan.md`, `tasks.md`. Wrote only `specs/040-azure-integration-services-connector/analysis.md` (as `prompts/analyze-report.md` asks), and in this folder `analysis-report.md` and this pack.
- Checks run: `check_gate.py --gate G3` and `--gate G2` **Observed** PASSED; `check_traceability.py --stage tasks` **Observed** PASSED; hashes **Observed**; existence of every file tasks name as existing **Observed** (absent: WVR-E2E-01, see M2; `scripts/simulated-messaging-services.ts` is new).
- Not run: `.specify/scripts/bash/check-prerequisites.sh` (permission denied in this session; files confirmed by listing); build, test, lint, type check, scan, residency, graph scopes (no code at this stage).
- `.specify/extensions.yml`: no `before_analyze` or `after_analyze` hooks.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve G4 with conditions: (1) the H1 basis written in the approval record; (2) M1 corrected in `tasks.md` and §1 hashes refreshed; (3) WVR-E2E-01 made available to the implementer (M2); (4) M3 and M4 noted in the approval record.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/tasks.md` | tasks stage | `a22961e05455` |
| `specs/040-azure-integration-services-connector/analysis.md` | run 1 | `ea96ebcf175f` |
| `specs/040-azure-integration-services-connector/traceability.md` | tasks stage | `122cd717057c` |
| `specs/040-azure-integration-services-connector/spec.md` | re-approved with G3 | `9975a6e7c998` |
| `specs/040-azure-integration-services-connector/plan.md` | G3 approved | `fb6fbbad3d49` |
| `governance/approvals/040-azure-integration-services-connector/G3.yaml` | 2026-12-08 | not hashed |
| `governance/packs/040-azure-integration-services-connector/G3-pack.md` | current | not hashed |
| `.specify/memory/constitution.md` | current | `973481983343` |
| `prompts/analyze-report.md` | unversioned | not hashed |
