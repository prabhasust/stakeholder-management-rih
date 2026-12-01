Ready for review

# G2 pack — F-043 Scenario Engine and Simulation Support — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | `d7433a0105185482f31019f4a21f4c16ec952170944621d54016b140d97b1fb5` |
| `specs/043-scenario-engine-and-simulation/checklists/requirements.md` | `38997e209b7f98503322b9fd9ef614255caf230f7e76e3c02b8d3252f057aae2` |
| `specs/043-scenario-engine-and-simulation/clarifications-pending.md` | `f68d68305c72fe681c8e97bb2826e9c108fccccbc37536b7c17234251b244d6f` |
| `specs/043-scenario-engine-and-simulation/review/impact.md` | `8382612228856552169ed21bc352491930841f4f5eb56b066879f58c1a28791b` |
| `.specify/feature.json` | `2412fd84d7e18e4b3e7501307bd53b26b41a73ec31ba55eb0c79a37849c464f1` |

## 2. Summary in five lines

- **Scenario engine.** It plays timed scenarios into the local mocks: the 12 event types of SIM 7.2, a closed list, in timing modes `live`, `fast` and `step`, and in environment mode `simulated` only. Reply, accept, decline, reschedule, deciding an elevation request, clearing a fault and lodging a submission are actions of existing types (FR-035). Every type is proven against a test-only target; each target mock's own feature adds its intake.
- **Government side.** Invented officials send and reply to email, invite, accept, decline and reschedule meetings, and send restricted letters. Directory changes are played the same way, and lodging steps go into the portal mock that F-037 builds.
- **Retail-side probe.** The probe identity and three probe users each ask, at all seven doors, only for ring-fenced items outside their scope. Only an explicit refusal counts as refused, and a refusal with no matching `access.denied` event is a fail. Canaries are reported by identifier, never by phrase, and every result is labelled early warning.
- **Direct-call proxy.** A local proxy injects errors, HTTP 429 with a retry time, and slow replies. The direct-call list is a setting: with an empty list it fronts the identity service mock and nothing else, and it refuses connector targets.
- **Start, data and limits.** Everything starts from the one command, with no tenant, internet or real credential. The probe's pack content is built by script from the existing cast and name list, with no agent-written prose, so the AI flag is No. Logs hold pack identifiers only, and reports carry the "SIMULATED DATA" marker.

## 3. Trace coverage

**Observed**: the coverage table lists every row and ID of SIM 5.5, 5.6, 5.14 (SIM-DIR-01 to 05), 7.1 (SIM-RT-01 to 08), 7.2 (each event type) and 7.3, and the other IDs the spec relies on (including SIM 5.2 `access.denied`, SIM-MCK-10, SIM-MCK-16, SIM-M365-01, SIM-MCK-09). Every ID is either covered, naming its FR and acceptance scenario, or out of scope with the reason and the carrier. FR-001 to FR-035 and NFR-001 to NFR-006 each have at least one acceptance scenario.

**Out of scope, with carriers**:
- Gov-Sim and Evo-Sim tenant parts (the SIM 5.5 sandbox half, the SIM 5.6 scope rows, cyber checks): they need a real tenant.
- The portal mock itself: F-037 (Q1).
- SIM-DIR-03 (IT-44) and SIM-DIR-05: F-010. SIM-DIR-04 (IT-46) and the web-app half of IT-45: the feature that adds each direct call. F-036 runs them (P-06).
- Manual triggers on scheduled jobs (SIM-RT-04): F-012.
- **No carrier**: SIM-RT-05 and the sandbox half of SIM-RT-08. Recorded as roadmap gap O3 for the product owner.

**The rest of the SIM is not claimed**: F-002 owns the framework, and the per-backend features own their mocks.

## 4. Review results

- **Observed**: the independent E01 review, pass 1 (`specs/043-scenario-engine-and-simulation/reviews/spec-review.md`), found 5 blocking items and 13 worth fixing. Spec feedback 1 (`review/spec-feedback-1.md`) recorded the product owner's decisions. Every item is applied:
  - Blocking 1 (open decisions): Q1 to Q5, P-01, P-05 and P-06 are recorded as decisions with owner and date. All three markers are removed, and SC-001 now requires a pass against the test-only target.
  - Blocking 2 (two meanings of "live"): timing mode and environment mode are named separately everywhere (D-07).
  - Blocking 3 (steps outside the 12 types): FR-035 lists each as an action of an existing type. No event type is added (D-08).
  - Blocking 4 (probe outcomes): "refused" is defined, a missing `access.denied` event is a fail, and the attempt at each door is stated (D-09).
  - Blocking 5 (canary phrases in reports): reports name the identifier only, and FR-034 keeps restricted content out of every report and log (D-10).
  - Worth fixing: all 13 applied. The pack is regenerated. The data table is classified field by field. S1 now covers SYS-003 and SYS-021 and cites SIM-MCK-10. The engine-played mark is held where the hub cannot read it. O3 records the gap with no carrier. The five-minute target is labelled Proposed (O1). File-order tie-break (P-08). Date anchor (O2). The P-04 note is on SC-002. The marker is on reports. Early-warning label in Story 1 scenario 12. The webhook attempt is defined. "The client's cyber team" replaces the organisation name.
- **Observed**: the requirements checklist has 16 of 16 items ticked. Its notes name the one measurability limit (SC-002, until P-04).
- **Observed**: the author self-check for specify (`prompts/author-self-check.md`) was applied after the feedback.
- **Not run**: a second independent review of this version. No Critical or High findings are claimed.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1 to Q5: portal mock with F-037; intake by each mock's own feature; direct-call list as a setting; timing mode in the file is the default; time limits in simulated time | Product owner (also security lead, compliance owner and tech lead under WVR-001) | Decided 2026-12-01 |
| P-01 (script-built probe content, no agent prose, WVR-002 not extended), P-05 (sample scenarios), P-06 (direct-call test carriers) | Product owner | Decided 2026-12-01 |
| D-07 to D-10: two mode names; non-event steps as actions; probe outcome rules; canaries by identifier | Product owner | Decided 2026-12-01 |
| O1: confirm the five-minute start target (SIM-MCK-14, Proposed). Recommended: a measured goal until F-048 | Product owner | Open; by G3 |
| O2: how `"Mon 09:00"` maps to a date relative to T. Recommended: the working week that contains T | Test lead | Open; by G3 |
| O3: no roadmap feature builds sandbox play for the engine. Recommended: add it to F-036 | Product owner | Open; before F-036 reaches G3 |
| S1: higher data classes into SYS-002, SYS-003 and SYS-021, against SIM-MCK-10. Recommended: update the catalogue | Architect (catalogue owner) | Open; before F-017 reaches G3 |
| P-02, P-03, P-04, P-08, P-09: metadata-only logs; proxy slow and error replies; tolerance for "about 30 minutes"; same-time steps in file order; lodging as a `user.action` | Tech lead, test lead | Decide at G3 |
| A-01: F-043 adds simulated-time setting to the F-002 mock framework. **Observed**: F-002 does not offer it today | Tech lead | Confirm at G3 |
| D14 ring-fencing and residency assessment (run and probe reports are new surfaces) | Compliance owner | Required before G3 |
| E09 AI feature-safety assessment | Product owner | Not triggered: the AI flag is No (P-01 decision) |
| `REG-001`, `REG-002` and `REG-010` are touched. The agent does not decide how they apply | Compliance owner | Open |
| Roadmap edits for Q1, Q2, P-06 and O3 (listed in `review/impact.md`) | Product owner | A person edits `features.yml` |

## 6. Changes since last pack

The first G2 pack was rejected (spec feedback 1). Since then:
- `spec.md`: the decisions are recorded and the markers removed. FR-032 to FR-035 are added, and FR-004, FR-005, FR-011, FR-012, FR-013, FR-014, FR-016, FR-017, FR-021, FR-023 to FR-028 and NFR-001, NFR-002, NFR-004 and NFR-005 are changed. Story 1 scenarios 24 to 27 and Story 2 scenario 9 are added. SC-001, SC-002, SC-004, SC-005 and SC-006 are changed. The data table, touchpoints, coverage table, governance flags and proposals are updated.
- `clarifications-pending.md`: Q1 to Q5 are decided; O1, O2 and O3 are added; S1 is extended.
- `checklists/requirements.md`: regenerated.
- `review/impact.md`: new.

## 7. Agent self-check

- **Observed**: `python3 governance/scripts/check_gate.py --gate G0 --gate G1` passed. The output notes waiver WVR-001, in force until 2027-03-31.
- **Observed**: `python3 governance/scripts/check_gate.py --baseline` passed.
- **Observed**: the hashes in section 1 come from `shasum -a 256`, run on the final files.
- **Observed**: `spec.md` has no `[NEEDS CLARIFICATION]` marker and no real organisation name.
- **Not run / not applicable**: build, test, lint, type check, security scan, residency scan and Graph-scope scan. This stage changes no code, connector or Graph permission.
- **Not edited**: no human-owned file (`features.yml`, the catalogue, the glossary, `governance/baseline/**`).
- **`INJECTION-SUSPECT`**: none.

## 8. Recommendation

**Agent recommendation, not a decision**: G2 can be reviewed. The open items O1, O2, P-02 to P-04, P-08 and P-09 are decided by G3; O3 and S1 have later decide-by points. Before planning starts, a person makes the roadmap edits listed in `review/impact.md`. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | Template |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `features.yml` | Backlog, 1 Dec 2026 | `9dd2af7a712e` |
| `specs/043-scenario-engine-and-simulation/review/spec-feedback-1.md` | Spec feedback 1, 2026-12-01 | `243ab24e2a9e` |
| `specs/043-scenario-engine-and-simulation/reviews/spec-review.md` | Independent review, pass 1 | `c10eaca9aff8` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 draft, 2026-12-01, after spec feedback 1 | `d7433a010518` |

Waiting for human decision on G2.
