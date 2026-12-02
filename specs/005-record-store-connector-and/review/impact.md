# Impact of spec gate feedback #1 and #2 on downstream artifacts

**Observed** on 2026-12-01: the feature folder holds `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`. No `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` or `tasks.md` exists yet, so no downstream artifact is invalidated by these changes.

What the plan stage must pick up from this round:

| Spec change | What the plan must reflect |
|---|---|
| FR-014: scope and sensitivity on every record; child records take their parent's | `data-model.md` gives every table a scope and a sensitivity column and names each child table's parent |
| FR-005, Story 5, SC-004: no queue and no copy of an unsaved change | No outbox or retry store in the design; the error passed to the backend-for-frontend is the shared "throttled", "timed out" or "unavailable" |
| FR-006, Story 5 scenario 2: CON-08 time limit shorter than the 10-second slow mode | The connector specification's time-out value |
| FR-011, Story 6 scenario 6: SYS-006 approved for every class the hub holds | The data class filter allows seven classes for CON-08; depends on OI-01 (catalogue edit by a person) |
| Data and classification: every FS §5.2 key field classed; nine "To classify" | `x-data-class` on every contract field; the nine fields wait for OI-02 before they enter a contract |
| FR-037, Story 3 scenario 15, SC-011: every existing seed re-derived from the new pack version | A task that regenerates all 24 seeds in the same change and a check that every mock starts |
| FR-038, Story 3 scenario 17, SC-002: canary minimum | The generator places the canaries; the canary test counts them first |
| Story 1 scenario 10, NFR-001, SC-009: 100 queries, early warning | Performance test size and labelling |
| NFR-003, Q6 | The rate limit the connector enforces; open until Q6 is answered |
| Q7 (NFR-PRV-05 carrier) | None for F-005 under the recommended option |

## Added by spec gate feedback #2 (2026-12-01)

**Observed** on 2026-12-01: still no `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` or `tasks.md`, so nothing downstream is invalidated. The plan stage must pick up:

| Spec change | What the plan must reflect |
|---|---|
| N1, FR-014, Story 2 scenarios 14 to 17, SC-012: one rule for scope and sensitivity | `data-model.md` marks each table as "no parent" (scope and sensitivity required, refused when missing) or "child" (takes the parent's, refuses a differing value); a link takes the stricter of its artefact's and person's sensitivity; the contract's error body names the field |
| Link scope across two ring-fenced scopes: open question Q8 | Not designed until Q8 is answered; the plan names it as a decision with an owner and the gate (G3) |
| N2, FR-038, Story 3 scenario 17, SC-002: canary minimum per record kind with a free-text field and per ring-fenced scope (Network, Retail-facing), plus a link to a canary-bearing restricted artefact | The generator places six kinds of canary, one per ring-fenced scope, and one canary-bearing link; the canary test counts them before it checks any user, and checks that the link is not returned |
| Story 3 scenario 12 | The size test counts links at each scope and sensitivity combination as before; the canary link is one of them |

Human-owned files that need a person's change before G3: `governance/semantics/integration-catalogue.yaml` (OI-01, and Q6 option A). F-028's backlog entry in `features.yml` needs NFR-DAT-10 (P-03).

## Added by plan gate feedback #1 (2026-12-01)

**Observed** on 2026-12-01: this time the plan, research, data model, contracts, checklists and gate pack all exist, so the spec changes below invalidated them and each was edited in place. `tasks.md` and `analysis.md` do not exist yet, so no task is invalidated; the tasks stage must pick up the rows in the last table.

| Spec change (`checklists/spec-changes.md` rows 4 to 15) | Files edited to agree |
|---|---|
| FR-014 (hub-wide, assessment as child, part (d)); Story 2 scenarios 14, 15, 18; SC-012 | `data-model.md` §1, §2, §5 (RS-13), §6, §8; `contracts/record-store-webapi.openapi.yaml` (`x-immutable-after-create`, Assessment, `x-scope-rule`); `contracts/record-store-port.md`; `mock-specification.md` §4; `threat-model.md` S-18; `ring-fencing-residency.md` RF-01, RF-02; `test-strategy.md` T-SCP-02, T-SCP-06, T-SCP-07; `plan.md` Access design |
| FR-024 and the nine classified fields; class fixed by field | `data-model.md` §1, §4, §6; the contract (nine fields, `by-target-field`); `connector-specification.md` §5; `research.md` R-11; `privacy-assessment.md`; `test-strategy.md` T-CLS-01, T-CLS-02, T-CAN-01 |
| FR-005, SC-004 (never reported saved unless saved, never saved twice); FR-006 per attempt | `connector-specification.md` §6; `research.md` R-06, R-07; `contracts/record-store-port.md`; `test-strategy.md` T-FLT-02, T-FLT-07; `docs/architecture/architecture.md` sequence 4 |
| FR-001 (no call without a user) | `contracts/record-store-port.md` caller context |
| FR-041, Story 3 scenario 12 (a plant may count in both) | `data-model.md` §6; `contracts/records-seed.schema.json`; `test-strategy.md` T-SEED-05 |
| NFR-003, Story 6 scenario 10, OI-03 (Q6 before G4; F-036 fallback) | `plan.md` DEC-F005-05; `connector-specification.md` §6; `test-strategy.md` P-RATE-01; `nfr-verification-plan.md`; `clarifications-pending.md` |
| OI-01, OI-04, P-04 | `plan.md` decisions table; `clarifications-pending.md`; `quickstart.md`; `review/replanning-items.md`; `checklists/open-items.md` |
| Review fixes (history and count tests; contract answer for history; delete in the mock) | `test-strategy.md` T-ACC-05, T-ACC-06, T-OPS-04, T-MCK-07; contract `/audits` 404 and delete 503; `mock-specification.md` §2; `ring-fencing-residency.md` §1 and §2 |

## Added by tasks gate feedback #1 (2026-12-01)

**Observed**: `tasks.md`, `analysis.md` and the G4 pack exist. The decisions DEC-F005-05 (request limit moves to F-036) and DEC-F005-15 (vendor facts confirmed before the first sandbox run) changed upstream files, each edited in place. The spec changed (`checklists/spec-changes.md` row 16), so the G2 hash recorded in `G2.yaml` (`00f0192541f6`) is stale and the plan's G3 hash (`7abee37f5942`) is stale too; a person re-approves both with this gate (AGENTS.md, stale approvals).

| Change | Files edited to agree |
|---|---|
| DEC-F005-05: Story 6 scenario 10 and P-RATE-01 move to F-036; T086 builds the limiter only | `spec.md` (Clarifications line, Story 6 scenario 10, NFR-003, OI-03); `plan.md` (P12 row, NFR-003 rows, Q6 note, DEC-F005-05); `test-strategy.md` P-RATE-01 and "Expected open results"; `nfr-verification-plan.md` NFR-003; `connector-specification.md` §6; `clarifications-pending.md` Q6; `research.md` R-08; `threat-model.md`; `quickstart.md`; `checklists/open-items.md`, `requirements.md`, `spec-changes.md` row 16 |
| DEC-F005-15: vendor facts confirmed before the first sandbox run | `plan.md` DEC-F005-15; `connector-specification.md` §11a; `research.md`; `threat-model.md`; `ring-fencing-residency.md` RF-04; `contracts/record-store-webapi.openapi.yaml` header comment; `checklists/open-items.md` |
| Base branch merged; packages already installed | `plan.md` DEC-F005-09, DEC-F005-14, Structure decision; `spec.md` OI-01 and two coverage rows; `connector-specification.md` §5; `clarifications-pending.md` Q4; `quickstart.md`; `checklists/open-items.md` |
| SC-006 count equality (T016) | `test-strategy.md` T-SEED-09 |

**Needs a decision (Reviewer note)**: T086 first said F-002 has no rate limiter. **Observed**: `connectors/shared/types.ts` has `TargetRateLimiter`, and `createTargetRateLimiter` refuses a connector with no rate limit. T086 now reuses them per user at 50%. With no catalogue value, the setting needs a labelled simulation-only value in simulated mode and a refusal to start in sandbox mode; that is a **PROPOSAL** the reviewer can reverse.

**What the tasks stage must pick up**: tests for RS-13 (T-SCP-06, T-SCP-07), for the history and count of a hidden record (T-ACC-05, T-ACC-06), for search paging and exclusions (T-OPS-09), for single-record calls (T-OPS-10), for the late-commit reading (T-FLT-02, T-FLT-07), for AI suggestion class (T-CLS-02) and for delete in the mock (T-MCK-07); a seed task that places all six canary kinds and derives an assessment's scope from its stakeholder; a first task that checks the feature branch holds `bdacbb6` and `d08acd0` and stops if not; the three exact package pins and the lock file at G5.

## Added by code gate feedback #3 (2026-12-03)

**Observed**: the build is finished (T001 to T098). Nothing upstream (spec, plan, data model, contract, G1 to G4) was changed by this round; only the documents below changed to match what was built. Differences between the build and the connector specification are listed in `implementation-notes.md`, "Differences from the specification".

| Change | Files edited to agree | Downstream artefact a person should re-read |
|---|---|---|
| Sequence 1, sequence 5 and the seed version in the container drawing | `docs/architecture/architecture.md` | G5 pack, section 4 |
| Run book and release notes (drafts) | `docs/runbook-f005.md`, `docs/release-notes/F-005.md` | G5 pack; G7 uses the release notes |
| Pointers | `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md` | `connector-specification.md`, `mock-specification.md` (both unchanged) |
| New shared module and small additions | `connectors/shared/rate-limiter.ts`; `retry.ts`, `circuit-breaker.ts`, `result.ts`, `openapi-contract.ts` (options with F-002 defaults) | F-002's connector tests (all still pass) |
| Pack 2.2.0 regenerated, internal people carry a hub user | `data/synthetic/**` (generated) | F-003 and F-048 consumers of `pack.json` |
| Mock option `retryAfterSeconds`; the mock applies nothing for an abandoned slow change | `mocks/record-store/server.ts`, `faults.ts`, `description.ts` | `mock-specification.md` section 6 ("what it leaves out") |
| The offline run | `vitest.offline.config.ts`, `tests/support/block-outbound-network.ts`, `tests/support/offline-setup.ts` | `test-strategy.md` T-OFF-01 |

Needs a person: the Proposals in `implementation-notes.md` ("Proposals the code gate confirms"), the **[Confirm]** fact about an `ETag` on a 204, and re-approval of G3 and G4 (stale because `tasks.md` was ticked and plan documents were updated).
