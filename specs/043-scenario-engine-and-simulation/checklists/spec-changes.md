# Changes to spec.md

The person re-approves the spec at the plan gate. G2 approved `d7433a01…`. Part A is the first set (checklist resolve, 13 edits); Part B is the second set, made at plan feedback 1 to apply the product owner's decisions of 2026-12-01 (`review/plan-feedback-1.md`). Each change below is traced to a decision or checklist item. Part B adds one requirement (NFR-007) and four acceptance scenarios (Story 1 scenarios 28 to 30, Story 2 scenario 10) that the decisions asked for; it changes what the probe counts as refused. The current spec hash is in every Sources table.

## Part A: checklist resolve (plan stage, 2026-12-01)

| # | Where in `spec.md` | Change | Checklist item | Derived from |
|---|---|---|---|---|
| 1 | Story 2 scenario 8 | "nothing created or changed" now excepts the probe's read entries in request logs and the `access.denied` events FR-024 requires | CHK005 | FR-024; threat TM-08 |
| 2 | FR-023 table, Connector endpoints row | "each connector endpoint" becomes one read at the endpoint the door's adapter names, so seven doors give 28 attempts | CHK007 | SC-004; data model `ProbeReport.attempts`; PD-08 |
| 3 | FR-023 lead-in | probe credentials "work only inside their own run" | CHK034 | Threat TM-09; F-002 run-bound credentials |
| 4 | FR-010 | the word "live" items replaced by "items the pack hands to the engine rather than seeds into a mock" (D-07 reserves "live" for the two settings). `data-model.md` `liveItem` renamed `handedItem` (the cast schema now agrees) | CHK010 | D-07 |
| 5 | FR-014 | request identifiers, real times and report identifiers are not results | CHK043 | NFR plan NV-04; plan NFR-004 row |
| 6 | FR-007 | proxy has three faults; a step naming another fault for the proxy is refused before play | CHK023 | FR-026; data model `ScenarioStep.fault`, `schema-violation` |
| 7 | FR-011 and SC-001 | "target not present" also covers a target whose intake is not yet built | CHK024 | A-02; plan "Missing from F-002 today" |
| 8 | Edge case "A step-mode run is abandoned" | who abandons: an abandon request to the engine; the engine ending leaves the run stopped | CHK022 | `scenario-engine.openapi.yaml` abandon operation; plan reliability table |
| 9 | Integration touchpoints table | the `\|\|` that merged the Test-only target and SYS-013 rows is split | CHK013 | Table defect (`reviews/spec-review.md`) |
| 10 | Assumptions and proposals | identifier key for D-02, D-04 to D-06, D-07 to D-10 and `AGENTS.md` D2 | CHK012 | `reviews/spec-review.md` |
| 11 | SC-004 | until the canary list exists the canary statement is not shown to hold | CHK039 | A-03; Story 2 scenario 4 |
| 12 | A-01 | lists the other additive changes to the shared mock control interface and names PD-12 as the decision | CHK036 | Plan "Cross-feature dependencies"; ADR-002 |
| 13 | New A-04 | F-008 must add request identifier and door to `access.denied`; until then SC-004 is shown only against the test-only reader | CHK035 | Plan research R11; plan "Later features" table |

## Part B: plan feedback 1 (2026-12-01)

| # | Where in `spec.md` | Change | Decision | Derived from |
|---|---|---|---|---|
| 14 | Clarifications D-09; new "Plan-gate decisions" line | D-09 amended: the probe asks for one known item by identifier; 403, or 404 or empty result with no item content, is a refusal reply and counts as "refused" only with the matching `access.denied` event; no event is a fail; 401 is not tested. The new line lists where each plan-gate decision is applied | CHK001, CHK015 (option A), PD-15 | `review/plan-feedback-1.md`; Data Classification and Privacy Standard (not findable by any route) |
| 15 | Story 2 scenarios 2 and 3; FR-023 closing paragraph | Scenarios and the "refused / reached / not tested" paragraph restated with the refusal reply, the event requirement and the 401 rule. FR-023 adds that each door's own feature receives the rule | CHK001, CHK015 | As change 14 |
| 16 | FR-023 lead-in | One fixed answer-key item per door, ring-fenced, `sensitive`, outside the Retail-facing scope; the seven doors give 28 attempts (24 reads, 4 webhook deliveries) | CHK016 (option A), CHK007 | Plan `ProbeTarget` |
| 17 | FR-024; Story 2 scenario 5; SC-004 | The `access.denied` match applies to the six read doors; the webhook door is checked for refusal and no change only, with no match, and the report says so. A canary list that is empty or unreadable gives `incomplete` with the reason named. SC-004 counts 24 matched read-door refusals and 4 refused webhook deliveries | CHK014 (option A), CHK030 | `ProbeReport.webhookEventMatch`, `canaryCheckReason` |
| 18 | Story 2 scenario 8 | States 24 of the 28 attempts are reads and 4 are webhook deliveries | CHK007 | As above |
| 19 | New Story 2 scenario 10 | A rejected probe credential gives `not tested` with the reason; an empty or unreadable canary list gives `not run` with the reason; a door address outside the local environment stops the engine starting | CHK030 (option A) | TM-02; FR-017 |
| 20 | Clarifications P-01; FR-032; Story 2 scenario 9; assumptions P-01 | "the invented name list" replaced by names formed from the cast's given and family names, with the pack marked "not screened" until F-048's list exists; records that this satisfies manifest decision 5 | CHK003 (option A), PD-06 | `research.md` R13 |
| 21 | FR-005; Story 1 scenario 27; coverage row SIM-RT-08; assumption O2 | O2 decided: a Monday-to-Sunday week of T for any weekday of T; a step before T plays at once in fast timing mode; `closes_at` and `new_at` (only) take a `+1w` to `+26w` offset; weekend steps play at their time outside the compressed window | PD-02 (option A), CHK018 (option A), CHK019 | `scenario.schema.json` `StepTimeWithWeeks` |
| 22 | FR-004; NFR-001; Story 1 scenario 3; SC-002; assumption P-04 | Fast timing mode stated as a rate (factor 208); ±10% on the 60-event reference week; a shorter scenario takes proportionally less | PD-03, CHK021, CHK025 | `research.md` R5 |
| 23 | Story 5 scenario 1; NFR-002; SC-006; assumption O1; coverage row SIM-MCK-14 | The start command reports the time taken; the five minutes is the target it is reported against and becomes binding at F-048 | PD-01 (option B), CHK006, CHK041 | Plan NFR-002 row |
| 24 | FR-011; new Story 1 scenario 28 | A present target that refuses is "target refused" (run fails); one that errors or does not answer is "target error" (run incomplete) | CHK027 (option A) | Data model `EventOutcome` |
| 25 | FR-006; new Story 1 scenario 29 | An unknown job in a `tick` step fails at play time as "target not present"; the file is not refused | CHK029 (option A) | `RefusalRule` note |
| 26 | New NFR-007; new Story 1 scenario 30; coverage table | The 64 KB, 500-step and 200-expectation limits, control-token authentication (401, 403), the 100-calls-a-minute limit and the 4 KB, 1 KB and 256 KB body limits become one requirement | CHK028 (option A) | Threat model TM-01, TM-03, TM-11 |
| 27 | FR-008; Story 1 scenario 9 | A joiner is a pack user whose identity-mock account starts inactive | CHK020 (option A) | `SimulationPerson.accountState` |
| 28 | FR-021; Story 3 scenario 5 | Hand lodging by a person is F-037's requirement and test; F-043 keeps the engine's lodging step | CHK026 (option A) | F-037 builds the portal |
| 29 | FR-034 | Console and pipeline output carry only the overall result, report path and pack identifiers | CHK033 (option A) | Data Classification and Privacy Standard |
| 30 | Edge cases | Four added: file edited during a run; event time earlier than a mock's simulated time; reply after abandon; two engines on one port | CHK031 (option A) | Plan reliability table |
| 31 | Story 3 scenario 3; assumption S1 | While S1 is open the restricted-letter check is "not checked" and the run is not a pass | CHK037 | Plan decisions table |
| 32 | SC-008 | Passes when all six of steps, times, events, people, expected results and trace IDs are correct for all three sampled files | CHK040 (option A) | Test strategy manual check |
| 33 | Assumptions and proposals; Terms used; Sources used | P-02, P-03, P-04, P-08, P-09 become decisions (PD-13, PD-10, PD-03, PD-04, PD-05); P-07 terms accepted with the glossary edit left to a person; O3 states that FR-003's "later in sandbox" is a design intent until an owner is named; the plan-feedback file is added to Sources | PD-04, PD-05, PD-10, PD-13, CHK011, CHK038 | `review/plan-feedback-1.md` |

**Not changed in the spec** (decided at plan feedback 1, no spec text needed): CHK004 (FR-015 stands unchanged; the proxy fault is keyed by run), CHK017 (left to each door feature's tests), CHK009 (the approval tooling fills the status lines), PD-06 to PD-09, PD-11, PD-12, PD-14 (plan-level), PD-09 and PD-12 (change requests in `../change-requests.md`).

**`plan.md` changes (not spec)**: the decisions tables; the intake each door feature receives; the 14 sample files and the 28 attempts counted once; P7 tied to the probe decisions; the IA-01 note (PD-16); Scale/Scope limits.
