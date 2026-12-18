# Impact of spec feedback 1 on downstream artifacts — F-042

**Observed** (2026-12-04): no `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `tasks.md` or `analysis.md` exists in this feature folder yet. No downstream artifact is invalidated.

What the plan stage must carry from this revision:

| Spec change | What the plan must reflect |
|---|---|
| Q1 fail closed in simulated mode; reason "blocked: no approved data class (OI-01)" | The refusal reason in the connector error body and in what F-047 (integration console) reads; test-only `general` list and test-only Australian location (A-04) held in test configuration only |
| Q6 reference rows ring-fenced (FR-007a, US2-9, US2-10, SC-012) | The backend-for-frontend filter on each reference row; scope and sensitivity on each database seed row (A-06); the reference read in the ring-fencing test pack (FR-030) |
| Q7 act as the signed-in user (FR-007b, FR-015, A-05) | On-behalf-of token flow from the mock identity service to all three mocks; no service identity; D11 specification states OI-03 |
| P-05 response budget (FR-007, SC-005) | 1.5-second backend-for-frontend budget and its own 1-second limit on the database call, separate from FR-014's per-call limit |
| Dropped-field log content (FR-012, SC-013) | Log entry of field name, data class and record identifier; a test that searches the log for planted values |
| Q4 warehouse seed by scope and sensitivity (FR-026) | The seed generator and count test use the kind × scope × sensitivity definition |

## Spec feedback 2 (same decision as feedback 1) and independent review pass 2

**Observed** (2026-12-04): still no plan-stage artifact in this folder; nothing downstream is invalidated.

| Spec change | What the plan must reflect |
|---|---|
| A-07: a load or push is limited by the access of the person who asks for it (FR-001, FR-009, US1-10, US3-7, SC-014) | The load and push are built from the requesting person's visible records (the push from their intersection with the report's audience); test users are the seeded executive cleared to Sensitive in both scopes and a person with less access; the answer key is keyed by test and requesting person (FR-029) |
| A-08: the warehouse seed holds Network and Retail-facing records only (FR-026, US4-13) | The seed generator and count test exclude Network-and-Retail-facing and hub-wide records |
| A-09: backend-for-frontend filter test with the database mock's own filter off (FR-007a, US2-12) | A test-only scenario in the database mock, available in simulated mode only |
| SYS-001 touchpoint corrected | Mock identity issues user tokens only |

## Plan feedback 1 and 2 (2026-12-08): spec change and what it invalidates

**Observed**: `plan.md` and the design files exist and are updated in the same change. No `tasks.md` or `analysis.md` exists, so nothing later is invalidated.

| Spec change (`checklists/spec-changes.md` rows 6 to 12) | Downstream, all updated |
|---|---|
| Ring-fenced records are not sent (Q4, FR-026) | data-model §3.3, §8; seed profile schema; mock rules; test strategy; ring-fencing assessment |
| Loads and pushes are exports (FR-001, FR-009) | ports §5; ADR-F042-02; CR-F042-03; threat model; NFR plan |
| Opinion-holding records left out whole (FR-012) | data-model §3.3; T-WH-03, T-RP-02 |
| Push is a full snapshot (FR-009, US3-7) | reporting contract; ports §5; reporting mock |
| Content checksum (FR-029) | data-model §9.2; T-KEY-02 |

**Approvals**: the spec goes to the product owner at **G2** again with this plan.

Outside this feature:

- **F-006 Access model**: CR-F042-03 adds export read functions and two optional logging inputs.
- **F-047 Integration console**: OI-01 is now a named dependency; until it is done, the console shows CON-24, CON-25 and CON-26 as "blocked: no approved data class (OI-01)". Manifest decision 3 is not met for them (OI-04, product owner).
- **`governance/harness/glossary.yaml`** (human-owned): eight proposed terms listed in the spec's Key Entities, owner product owner.

## Plan feedback 3 (2026-12-08): what it changes and what it invalidates

**Observed**: `tasks.md` and `analysis.md` do not exist, so nothing later is invalidated. The spec changed again (`checklists/spec-changes.md` row 13), so the product owner re-approves it at **G2** with this plan.

| Change | Files updated |
|---|---|
| N1: OI-01 decided as "nothing approved yet" (DEC-F042-OI01); the connectors stay `blocked`; due before any sandbox run | `checklists/open-items.md` (OI-01, OI-04), `plan.md` (DEC-F042-10, OI-01 row, gate state), `spec.md` (OI-01 row), `clarifications-pending.md`, `ring-fencing-residency.md` RF-F042-02, the G3 pack. T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 are unchanged |
| N2: a push is refused when the export right removes any record inside the audience (`EXPORT-PARTIAL`, DEC-F042-26) | `spec.md` FR-009 and US3-8, `data-model.md` sections 1, 2 and 5, `contracts/wider-backend-ports.md` section 5, ADR-F042-02, `threat-model.md` T-05, `test-strategy.md` T-RP-09, `research.md`, `ring-fencing-residency.md`, `docs/architecture/architecture.md` section 32 (S3), `plan.md` |
| Worth fixing: T-WH-11 injection, T-EXP-02 and T-KEY-02 exemption, RF-F042-04 omission, WVR-PERF-01 recorded, lint wording | `test-strategy.md`, `research.md`, `ring-fencing-residency.md`, `plan.md`, `checklists/open-items.md`, `quickstart.md` |

Outside this feature: F-006's `access-exports.ts` (CR-F042-03) now also takes the audience in `readSnapshotForExport`. F-047 reads `readiness()` and shows the blocked text until a person records the catalogue.

## Tasks feedback 1 (2026-12-18): G3 change request and what it invalidates

**Observed**: `plan.md` and its design files were edited, so the G3 approval is stale until a person re-approves it. List these in the G3 pack. `tasks.md` and `analysis.md` were revised in the same change. Nothing was committed.

| Change | Files updated |
|---|---|
| CR-F042-01 routing: new rules are R17 (`reference-row` to SYS-025), R18 (SYS-016), R19 (SYS-026); R1 to R16 stay (R12 to R16 already exist) | `plan.md`, `data-model.md` §8, `research.md` R-12, ADR-F042-04, `test-strategy.md` (T-SEED-06 text kept, R18 in the seed-routing test line), `tasks.md` T001, T007, T008 |
| DEC-F042-09 ports: 3455 (warehouse), 3456 (database), 3457 (reporting); 3443 to 3454 are taken | `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `ring-fencing-residency.md`, the three contracts' server lines, CON-24/25/26, the three mock specifications, ADR-F042-01, `docs/architecture/architecture.md` §33, `tasks.md` T001, T012, T014, T016, T031 |
| DEC-F042-01 kept as decided; T035 moved early in `tasks.md` | `tasks.md` (T035, phases, dependencies, parallel section) |
| Pack version observed as 2.31.0, giving 2.32.0 | `plan.md`, `research.md` R-21, `tasks.md` T001, T035 |
| Constitution Check re-run against 1.6.0 (P10 answer-key rule, new P21 not applicable) | `plan.md` Constitution Check and Sources |
| P10 answer-key rule; `own-G` commitment and eight-class item seeded through the generator, no exemption | `plan.md` P10 row, `test-strategy.md` (T-KEY-02, T-EXP-02, T-RP-09, T-DCF-01), `data-model.md` §8, `research.md` §own-G, `tasks.md` L7, T008 to T010, T039 and the answer-key test tasks |

Not changed: `spec.md` (FR-007a, FR-029 and the rest stand). The spec's observations at pack 2.5.0 are stale text (analysis I4) and are left for the next spec change. The three files that still carry old survey counts at pack 2.10.0 (`plan.md` Scale/Scope, `data-model.md` §8 illustration, `research.md` counts) are labelled illustrations; the count tests compute the real numbers.
