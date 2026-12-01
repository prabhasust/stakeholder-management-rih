# Ready for review — G3 pack — F-043 Scenario Engine and Simulation Support — prepared by agent for human review

**Gate**: G3 (plan), second submission after plan feedback 1 (`review/plan-feedback-1.md`, 2026-12-01). **Branch**: `sdd/F-043`. **Baseline hash check**: passed (`check_gate.py --baseline`, observed). **G2**: reports **STALE** (`check_gate.py --feature 043 --gate G2 --no-chain`, observed): `spec.md` changed after G2 approval. That is expected and is the first thing to approve (item 1 below). WVR-001 in force.

"Ready for review". The product owner's decisions are applied (15 of PD-01 to PD-16 decided, 20 checklist decisions applied). What a person must still do: re-approve the spec, decide PD-16 (a proposal), approve the two change requests with this gate, and make four edits to human-owned files (section 5).

## 1. What you are approving (files and their hashes)

**Re-approve the spec first.** G2 approved `d7433a0105185482f31019f4a21f4c16ec952170944621d54016b140d97b1fb5`. The spec now hashes to the value below; 33 edits since G2 are listed in `checklists/spec-changes.md` (13 from the checklist resolve, 20 from plan feedback 1). Part B adds one requirement (NFR-007) and four acceptance scenarios and changes what the probe counts as refused.

| File | SHA-256 |
|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` (**changed since G2: re-approve**) | `cd55dda472eaae7b2f2ac95999f053cc75aa8e76befdcf2f836761e7da5c5d16` |
| `specs/043-scenario-engine-and-simulation/plan.md` | `c316f73c9cb4b7cfc8f86b2266a84a3ccf2e6c3eb369dbd3a02bf6ac5ee0b22b` |
| `specs/043-scenario-engine-and-simulation/research.md` | `a8682dbe8580ffcb925ae540eb42825e6ac1831dfcbf7c415204cdd3272f72ee` |
| `specs/043-scenario-engine-and-simulation/data-model.md` | `9681deeabcc6e07237f10f3ea3b6ce85562aed9f32f8db8c46a58b0c21f1cc22` |
| `specs/043-scenario-engine-and-simulation/quickstart.md` | `680eae79716b3faa09c1e7fc8e8d594f936c66ea1c7fad6cd6c0715dc4dea1ba` |
| `specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json` | `12e0f498d0ba25c51e326def75b4f0a4f9bb409b75c0b3375070a33067501806` |
| `specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml` | `f513c3b50b1673009b814e8eb4a4c0c84476377ee53bf113dd98e49540a628c1` |
| `specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml` | `8e3cba90102418a76392c126e6f84bb286d241a9f67d01b0b13ff4d588c3b706` (unchanged) |
| `specs/043-scenario-engine-and-simulation/contracts/direct-call-proxy.openapi.yaml` | `48268d30d3b523173dc9ec004d37d2a8e4d875cbe86e7da78c5f32a87769fee0` |
| `specs/043-scenario-engine-and-simulation/contracts/simulation-settings.schema.json` | `d4232b1b01d34d93121f816dda4abae1415f9673df3cdac587ddd9cd998641fb` (unchanged) |
| `specs/043-scenario-engine-and-simulation/contracts/simulation-cast.schema.json` | `747b966f21e951ee10533546460494d41530ec23eeb544fa405bc4f648ae7e2e` |
| `specs/043-scenario-engine-and-simulation/architecture/ADR-001-js-yaml-for-scenario-files.md` | `f3069079c7ea38c21a476fef9592cf2cf25fec3fd2be47a31ce8b7786670dcc4` |
| `specs/043-scenario-engine-and-simulation/architecture/ADR-002-extend-shared-mock-control.md` | `e4e80f7aa38ee9665009fcb01268048edf6a4b69159dfd66fb74fae1f46aa919` |
| `specs/043-scenario-engine-and-simulation/architecture/ADR-003-test-only-local-processes-and-registries.md` | `9a05b76d66026c40ff0b86fa88bcb4c4a8e46f28a47dac5d22ddf95bf9adf668` |
| `specs/043-scenario-engine-and-simulation/change-requests.md` (new) | `5d1fbffb49b329f4303b2ee1e88ab4a2878cd994b1ea785e4c1450cc50494398` |
| `specs/043-scenario-engine-and-simulation/threat-model.md` | `c2e1eaf4c6233681c754bc9f85588e96b1c184acc29e7c1c6b47e8f80370464a` |
| `specs/043-scenario-engine-and-simulation/nfr-verification-plan.md` | `dc60e4e1da3f7d008c3c91ac7b38ea732ce98c6b3f1354da3a6c8e20127fe2f3` |
| `specs/043-scenario-engine-and-simulation/test-strategy.md` | `0ca8a67a88824cd4c69f06c421f02a587d5e35d4c292f53d7c7bc27808b482fc` |
| `specs/043-scenario-engine-and-simulation/cost-model.md` | `04e8705b48a9696b623c31360cd31759b9b14c7dceaafb01c45b04b270ae4e50` |
| `specs/043-scenario-engine-and-simulation/ring-fencing-residency.md` | `b88d958b100329487c3083dfecd81e7e69fc0c7c5634f91bceb4f058b73522d1` |
| `specs/043-scenario-engine-and-simulation/clarifications-pending.md` | `bd256c4432bca5d956156a182d2ebb6e4071dac6a4a2a08530368b40cb7ef1c7` |
| `specs/043-scenario-engine-and-simulation/checklists/requirements-quality.md` | `5cee90288f59e04986704ac805a75d1cea387bc843a757f573ac3fdd340ee8d1` |
| `specs/043-scenario-engine-and-simulation/checklists/spec-changes.md` | `189348d50f4180ee7277529016ff1f58470c01a7ab5193ac68519f0c4c0d899b` |
| `specs/043-scenario-engine-and-simulation/checklists/open-items.md` | `05b1942a6d43a89385557dc57141c7e4b574afea8725cd6a1d8aeb6a385d1f1b` |
| `specs/043-scenario-engine-and-simulation/checklists/requirements.md` | `38997e209b7f98503322b9fd9ef614255caf230f7e76e3c02b8d3252f057aae2` (unchanged) |
| `docs/architecture/architecture.md` | `ef6fb8c160a07523ddf0cb9cf0006e73e9874dab30e0e3318af7619f47d853c1` |

Hashes were taken with `sha256sum` after the last edit (**Observed**). This pack's own hash is not listed.

## 2. Summary in five lines

1. Four test-only parts under `mocks/`, all on loopback: the scenario engine (12 SIM 7.2 event types; `live`, `fast` and `step` timing modes; `simulated` environment mode only), the government side as event rules, the retail-side probe (4 identities × 7 doors = 28 attempts: 24 reads and 4 unsigned webhook deliveries), and the direct-call fault proxy (identity plus an empty-by-default list).
2. The probe asks each door for one known item. A 403, or a 404 or an empty result, with no item content counts as refused only with its matching `access.denied` event; no event is a fail; a 401, an error, a timeout or a fault is not tested. The webhook door is checked for refusal and no change only.
3. The proxy fault is keyed by run and selected by an `x-scenario-run-id` header, so one run never changes another run's calls (FR-015 unchanged).
4. The plan extends F-002's mock-control interface to 1.1.0 and F-003's generator; one new direct dev dependency, `js-yaml` 4.3.2 (MIT). Both are raised as change requests CR-F043-01 and CR-F043-02.
5. Run cost is zero, nothing is deployed, rollback is a revert, and every result is labelled "early warning, not evidence".

## 3. Trace coverage

- **Covered**: FR-001 to FR-035, NFR-001 to NFR-007, SC-001 to SC-008. Each maps to a plan component and a named test or NFR check (`plan.md` "Requirement-to-design map", `test-strategy.md`, `nfr-verification-plan.md`).
- **Measurable now**: NFR-001 and SC-002 (PD-03 decided). NFR-002 and SC-006 are reported, not failing, until F-048 (PD-01 option B). SC-008 is a manual check at G5 with a threshold (CHK040).
- **Missing**: none in F-043's scope. Out-of-scope rows are unchanged (sandbox play SIM-RT-05, O3; web-app direct-call tests carried by F-010; hand lodging carried by F-037).

## 4. Review results

- **Independent plan review, pass 1** (`reviews/plan-review.md`): 4 blocking findings and 6 worth-fixing. All applied:
  - Six critical items without a decision (CHK001, CHK003, CHK004, CHK014, CHK018, CHK027): decided by the product owner and carried into the spec, plan, data model, contracts and tests.
  - The pack was stale (spec hash, plan hash, criticals): this pack is regenerated.
  - Spec hash `d7433a010518` cited in the Sources tables: every Sources table now cites `cd55dda472ea`.
  - P7's status: tied to the probe decisions in the Constitution Check table.
  - Worth fixing: the IA-01 touchpoint row now says no clause exempts a test harness (**Observed**) and raises PD-16; one count (7 doors, 28 attempts, 24 reads, 4 webhook) in every file; PD-13 and PD-15 now list options; the five-minute binding at F-048 is an open item for a person; CHK009 is noted for the approval tooling; the `js-yaml` licence (MIT) is named and a change request raised.
- **Requirements checklist**: 41 of 43 items ticked; 2 open by decision (CHK009 tooling, CHK038 owner of sandbox play). All 8 critical items settled.
- **Agent-found risks, all recorded in `plan.md`**:
  - **High**: `access.denied` matching needs the request identifier and the door in each event, and SIM 5.2 has neither. F-008 must add both (A-04). Until then the pass path is proven only against the test-only reader.
  - **Medium**: a door that answers 404 to every item and writes an event for each would pass the probe. Each door feature's own tests show a permitted read works (CHK017 option B); the probe is not widened.
  - **Medium**: the webhook door proves refusal only, not the ring-fence (4 of 28 attempts). The probe report says so.

## 5. Decisions, change requests and actions (with owners)

All decisions below were taken by the product owner on 2026-12-01, who holds the tech lead, test lead, security lead and architect roles under WVR-001. Full tables: `plan.md` "Decisions at G3".

| ID | Decision | Taken | Owner |
|---|---|---|---|
| PD-01 | Five-minute start target | B: measured and reported, binding at F-048 | Product owner |
| PD-02 | Date anchor for `"Mon 09:00"` | A: Monday-to-Sunday week of T; steps before T play at once in fast timing mode | Test lead |
| PD-03 | Fast timing as a rate | Factor 208, ±10% on 60 events | Test lead |
| PD-04, PD-05 | Same-time steps in file order; `lodge-submission` action | Accept | Test lead |
| PD-06 | Names until F-048's list | A: pair cast names; mark `not-screened` | Product owner |
| PD-07 | Scope value and item kinds | Accept | Tech lead |
| PD-08 | Who writes door adapters | A: each door's feature | Product owner |
| PD-09 | ADR-001 `js-yaml` 4.3.2 (MIT) | Approve; **CR-F043-01** | Tech lead |
| PD-10 | Proxy figures; fault keyed by run | Accept; keyed by run via `x-scenario-run-id` | Tech lead |
| PD-11 | Pipeline gate profile | A: gate on `test-only-target` | Test lead |
| PD-12 | ADR-002 mock-control 1.1.0 | Approve; **CR-F043-02** | Tech lead |
| PD-13, PD-14 | Log content; `within_minutes` reference | Accept | Tech lead; Test lead |
| PD-15 | What counts as refused; 15 s timeout | A (CHK001, CHK015) | Security lead |
| **PD-16** | IA-01 and test-harness touchpoints | **Proposed: A. Not decided** | Tech lead, by G3 approval |
| D14 | Confirm surfaces and classes in `ring-fencing-residency.md` | — | Compliance owner |

**Actions for a person (human-owned files)**: (1) re-approve the spec; (2) decide PD-16; (3) approve CR-F043-01 and CR-F043-02 with this gate; (4) edit `features.yml` (door intake sentence, F-008 event fields, F-048 five-minute binding, F-037 hand lodging) and add the retail-side terms to the glossary before G5 (`checklists/open-items.md`). Carried open: **O3** (owner of sandbox play, before F-036 reaches G3), **S1** (catalogue owner, before F-017 reaches G3).

## 6. Changes since last submission

- **Spec**: 20 edits (`checklists/spec-changes.md` Part B). New NFR-007; Story 1 scenarios 28 to 30; Story 2 scenario 10; D-09 amended; FR-004, FR-005, FR-006, FR-008, FR-011, FR-021, FR-023, FR-024, FR-032, FR-034, NFR-001, NFR-002, SC-002, SC-004, SC-006, SC-008 and four edge cases changed.
- **Plan and design**: decisions tables with owner and date; the intake each door feature receives; P7 tied to the probe decisions, P12 and P15 updated; IA-01 note and PD-16; `change-requests.md` added.
- **Contracts**: proxy fault keyed by run (header, `faults` status list, 409 removed); `StepTimeWithWeeks` on `closes_at` and `new_at`; probe reasons `not-found-refusal` and `credential-rejected`; `webhookEventMatch`; `canaryCheckReason`; `accountState`, `itemSensitivity` and `handedItem` in the cast schema.
- **Threat model**: TM-07 and TM-08 reworded; TM-15 added. **Tests**: T-INT-TARGET-REPLY, T-INT-EDGE, T-CON-LIMITS-FILE, T-SEC-PIPELINE-OUT added; NV-07.
- **Architecture**: probe, proxy and flow text and sequences in `docs/architecture/architecture.md`.

## 7. Agent self-check

- **Rules followed**: A1, A4 and A6. No human-owned file was edited except `docs/architecture/architecture.md` (the plan stage updates it). `AGENTS.md`, `CLAUDE.md`, `features.yml`, the glossary, the baseline and the catalogue were not touched. No approval record was written. Facts, assumptions and proposals are labelled; the one open proposal is PD-16.
- **Checks run (observed)**: `check_gate.py --baseline`: PASSED. `check_gate.py --feature 043 --gate G2 --no-chain`: STALE, as expected (spec changed). `sha256sum` of every file listed in section 1.
- **Not run**: Spectral lint and a JSON or YAML parse of the six contract files (the commands needed approval this session did not have); `check_gate.py --gate G3` (not valid until the spec is re-approved); build, test, lint and type-check (no code changed at plan stage). Contract edits were made by hand against the surrounding text and are **Inferred** to be well formed.
- **Stop events**: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (agent's recommendation, not a decision)

Re-approve the spec, decide PD-16 (A), and approve G3 with the two change requests. Then run an independent plan review of this submission if you want a second pass before `/speckit.tasks`. Do not start `/speckit.tasks` before G3 is approved.

Waiting for human decision on G3.
