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
