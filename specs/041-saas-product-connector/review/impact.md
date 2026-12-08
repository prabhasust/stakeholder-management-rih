# Impact of spec feedback 1 on downstream artifacts — F-041

Written 2026-12-04 after applying `review/spec-feedback-1.md` to `spec.md` and `clarifications-pending.md`.

## Downstream artifacts that exist now

None. **Observed**: the feature folder holds only `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`. No `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` or `tasks.md` exists, so nothing downstream is invalidated.

## What the plan stage must carry from this round

| Spec change | What the plan must reflect |
|---|---|
| Q1 decided option C (FR-010, Story 1 scenarios 1, 4, 5, SC-001) | The send path refuses every send while SYS-017's list is empty. The filter test and IT-48 supply a test-only approved list held only in test code, never in settings, seed or catalogue. IT-64 send half is Partial (OI-01, to G7) |
| Linked stakeholder reference never sent (FR-010, data table) | The mapping keeps the reference out of any outbound payload until OI-01 is decided |
| "Named user acting" (FR-012, Story 1 scenario 7, Send request entity, Actors) | The send request records the requesting user's identity and the request identifier; tests act as a named seeded user |
| Result value `superseded` (FR-008, FR-023, Story 2 scenario 6, SC-004) | Webhook outcome states: `processed`, `not found`, `rejected`, `superseded`; same spelling in data model and contracts |
| Filter and location re-check at delivery (FR-013, Story 3 scenario 1, SC-005) | Held items store only filtered fields; delivery re-runs FR-010 and FR-011 against current settings |
| FR-014 health check message (Story 3 scenario 6, NFR-AVL-10 Partial) | Health check response names the affected function; console display is F-047 |
| Sandbox refused with no target or placeholder location (Story 6 scenario 4) | Mode-setting validation refuses sandbox in that state |
| Q8 default (Story 4 scenario 3, FR-019, SIM-MCK-16 Covered) | The SaaS mock applies seed scope and sensitivity rules to the service identity and refuses ring-fenced or restricted items |
| Governance flags name the privacy-impact assessment (DC-14) and the compliance owner's REG-001, 002, 003, 009 applicability decision | Both are inputs to G3 |
| A-06 (test-only list for IT-79, IT-80 sends) | The approver confirms A-06 as written (G2 record, 2026-12-05); the plan uses the test-only list for the send parts of IT-79 and IT-80 |

## Spec feedback 2 (2026-12-05)

`review/spec-feedback-2.md` has the same text as spec feedback 1; all 11 points were already applied and were checked again in this round. The author self-check then tightened traceability in `spec.md`. Downstream artifacts are still **Observed** absent, so nothing is invalidated. The plan must also carry:

| Spec change | What the plan must reflect |
|---|---|
| FR-017 and Story 6 scenario 11: CF-11 telemetry | One span and metrics per connector call (target, operation, outcome, duration, retry count); no payload in telemetry |
| FR-016: each contract field carries its data class (DC-03) | The contract file marks every field with `x-data-class`, matching the Data and classification table |
| FR-022 and Story 4 scenario 17: SIM-PRN-07, SIM-DAT-04 | The generator change keeps the seed rebuildable exactly from a fixed seed and one configuration file; a test builds twice and compares |
| Coverage: CF-06 out of scope; NFR-AVL-10 applied through IA-10; SAAS-10 Partial | No delegated-identity path; the health check names the affected function and console display stays with F-047 |

## Gate pack

`governance/packs/041-saas-product-connector/G2-pack.md` refreshed to match the files as left.

# Impact of plan feedback 1 (2026-12-08)

| Artifact | Effect |
|---|---|
| `tasks.md` | Does not exist yet; nothing to invalidate |
| `reviews/plan-review.md` (pass 1) | Describes the plan before these changes; a new pass is needed, with E09 |
| `governance/packs/041-saas-product-connector/G3-pack.md` | Refreshed: status, hashes, decisions, reviews |
| `spec.md` | Not changed. It still lists OI-03 as open and reads "Default Q8"; SC-011's wording is wider than the design for a run with no backend (`checklists/open-items.md` OPEN-07) |
| F-012 (merged): `job-events.schema.json`, `job.ts`, `job-runner.ts`, `held-aside.ts`, FR-005's alert rule | Additive changes planned as CR-F041-04; not made at this stage |
| F-043 and F-013 (merged): probe options, started-system options and plan file | Additive changes planned as CR-F041-02; not made at this stage |

# Impact of tasks feedback 1 (2026-12-08)

| Artifact | Effect |
|---|---|
| `test-strategy.md` | Changed with the tasks: T-SEND-03, T-AUTH-01, T-DCF-04, T-WH-03, T-WH-04, T-MCK-03, T-KEY-02, T-SEED-01; new T-WH-12. Not hashed by G3 |
| `data-model.md` §3 | Does not yet say that an unreadable ring-fenced setting or unknown sensitivity is `restricted`; T003 writes it at implement |
| `mock-specifications/saas-mock.md` SM-04 | Names ring-fenced scopes the seed does not hold; T010 corrects it |
| `threat-model.md` EP-01 | Its test column names only T-WEB-01; T046 maps the secret clause to T-WH-12. Not edited (hashed by G3) |
| `analysis.md`, G4 pack, analysis summary | Re-checked and refreshed |
| `traceability.md` | Unchanged; check passes |
| `reviews/tasks-review.md` (pass 1) | Describes the list before these changes; a new pass is needed |

# Impact of convergence feedback 1 (2026-12-08)

| Artifact | Effect |
|---|---|
| `tasks.md` | T045 and T050 to T057 built; ticks only |
| `contracts/saas-ports.md`, `data-model.md` §7, `connector-specifications/CON-23.md`, `mock-specifications/saas-mock.md` | Changed with the code; G3 stale for them until re-approved |
| `spec.md` FR-009, `plan.md` and DEC-F041-14 | Still ask for the webhook address in the simulation settings. The product owner decided on the plan file (T053, `implementation-notes.md`). Not edited: they are approved text |
| `test-strategy.md` T-SEED-01 and T-SEED-06 | Pack version 2.11.0 corrected to 2.14.0 |
| `quickstart.md` step 1 | Still names pack 2.11.0; it is 2.14.0. Not edited: G3 hashes it |
| `docs/architecture/architecture.md` §16 | Sequences S2 and S3 updated |
| `governance/packs/041-saas-product-connector/G5-pack.md`, `traceability.md` | Refreshed |
| `governance/packs/041-saas-product-connector/G6-pack.md`, `uat.md` | Describe the code before Phase 10; converge runs again after the code gate |
| F-006 and F-009 contract schemas | Pack version raised to 2.14.0, as each earlier pack raise did |

# Impact of convergence feedback 2 (2026-12-08)

| Artifact | Effect |
|---|---|
| `tasks.md` | T045 ticked; no other change |
| `data/synthetic/directory/generation-log.json` | Records both seed reviews as approved; no seed changed |
| `implementation-notes.md` | The record-store-down decision, with a note that no send-back exists for it; test evidence |
| `tests/integration/saas-held-aside.test.ts` | One T-HLD-02 case for that decision |
| `docs/runbook-f041.md` | Names the record-store case; says it cannot be sent back |
| `uat.md` | UAT-041-01 expects `422 not_sent` only |
| `data-model.md`, `spec.md`, `plan.md` | Not changed; the decision matches data-model §4.2 and §4.3 |
| `traceability.md` | Check re-run and passed; same content |
| `governance/packs/041-saas-product-connector/G5-pack.md`, `G6-pack.md` | Refreshed |
