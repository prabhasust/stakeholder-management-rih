# Impact of review feedback (F-043)

This file keeps the impact of each rejected gate. The first section is the spec gate; the second is the plan gate.

## Pr feedback 1 (F-043, pr gate, 2026-12-01)

**Needs input**: re-approve G3 and G4 with this gate (stale by the edits below), and run T135 and T136.

| Artifact | State | Effect |
|---|---|---|
| `plan.md` | Changed | Amendment paragraph (yaml, path, pack, probe rule); settings path in the layout and diagram |
| `data-model.md` | Changed | Settings file path only. The "Result rule" is unchanged and is now followed in code |
| `quickstart.md` | Changed | Path, pack version, simulated-today scripts, the 14 of 14 scope and the probe rule |
| `tasks.md` | Changed | T013 and T028 path text (decision 3); T132 to T134 ticked |
| `change-requests.md` | Changed | CR-F043-03 to 07 added |
| `architecture/ADR-001-js-yaml-for-scenario-files.md` | Changed | Change record: `yaml` replaces `js-yaml` |
| `contracts/simulation-settings.schema.json` | Changed | Title names the path |
| `contracts/simulation-cast.schema.json` | Changed | `packId` is `srih-local-pack` (F-048's pack) |
| `research.md`, `cost-model.md`, `threat-model.md` | Not edited | They still say `js-yaml` (research R4 and cost line 3, TM-01); the ADR-001 change record and the plan amendment say to read `yaml`. A person may want them reworded at the next plan revision. The TM-01 control (size cap, no custom tags, no aliases) is unchanged and tested |
| `docs/architecture/architecture.md` | Changed | Merge of F-012, F-043 and F-048 sections; F-043 rollback no longer mentions `js-yaml` |
| `governance/packs/043-scenario-engine-and-simulation/G5-pack.md` | Updated | Checks, open items and the probe wording |

## Plan feedback 1 (F-043, plan gate, 2026-12-01)

**Needs input**: re-approve the spec, and four edits outside this feature for a person.

### Artifacts in this feature

| Artifact | State | Effect |
|---|---|---|
| `spec.md` | Changed (20 more edits, `checklists/spec-changes.md` Part B) | D-09 amended; NFR-007 and Story 1 scenarios 28 to 30 and Story 2 scenario 10 added; FR-004, FR-005, FR-006, FR-008, FR-011, FR-021, FR-023, FR-024, FR-032, FR-034 and the success criteria changed. The spec is re-approved at this gate |
| `plan.md` | Changed | Decisions and checklist decisions tables; intake each door feature receives; P7 tied to the probe decisions; IA-01 note (PD-16); counts |
| `research.md` | Changed | R5 (time), R9, R10 (what counts as refused), R11, R12 (fault keyed by run), R13 (names, joiner) |
| `data-model.md` | Changed | `StepTimeWithWeeks`, `proxyFault`, attempt classification table, `ProbeTarget`, `accountState`, `webhookEventMatch`, `canaryCheckReason`, outcome notes |
| `contracts/direct-call-proxy.openapi.yaml` | Changed | `x-scenario-run-id` header; fault keyed by run; 409 and `conflict` removed; `faults` list in status; `scenarioRunId` in the log |
| `contracts/scenario.schema.json` | Changed | `StepTimeWithWeeks` for `closes_at` and `new_at` |
| `contracts/scenario-engine.openapi.yaml` | Changed | Probe reasons `not-found-refusal` and `credential-rejected`; `webhookEventMatch`; `canaryCheckReason`; the 24 and 4 split |
| `contracts/simulation-cast.schema.json` | Changed | `accountState`; `itemSensitivity` on probe targets; `handedItem` (matches the data model) |
| `contracts/mock-control-extensions.openapi.yaml`, `simulation-settings.schema.json` | Unchanged | None |
| `threat-model.md`, `test-strategy.md`, `nfr-verification-plan.md`, `quickstart.md`, `ring-fencing-residency.md` | Changed | TM-07 and TM-08 reworded, TM-15 added; tests T-INT-TARGET-REPLY, T-INT-EDGE, T-CON-LIMITS-FILE, T-SEC-PIPELINE-OUT added; NV-07; hash citations |
| `change-requests.md` | New | CR-F043-01 (`js-yaml`, MIT) and CR-F043-02 (mock-control 1.1.0) |
| ADR-001, ADR-002, ADR-003 | Changed | Status lines |
| `checklists/*` | Changed | Ticked, spec-changes and open-items regenerated |
| `docs/architecture/architecture.md` | Changed | Probe, proxy and flow text and sequences |
| `governance/packs/043-scenario-engine-and-simulation/G3-pack.md` | Regenerated | Current hashes, counts and open items |
| `tasks.md` | Does not exist yet | None. The task author must use the classification table, the 28-attempt split, the run-keyed proxy fault and the time forms as written |

### Outside this feature (a person edits; the agent does not)

| Where | Change needed | Why | Owner |
|---|---|---|---|
| `features.yml`, briefs of F-005, F-007, F-010, F-019, F-027, the connector-endpoint and webhook features | The probe door intake sentence (`checklists/open-items.md`) | CHK001, CHK015, CHK017 | Product owner |
| `features.yml`, F-008 brief | `access.denied` carries the request identifier and the door | A-04 | Product owner |
| `features.yml`, F-048 brief | The five-minute start target (NFR-002) becomes binding | PD-01 option B | Product owner |
| `features.yml`, F-037 brief | A person can lodge a submission by hand at the portal mock | CHK026 | Product owner |
| `governance/harness/glossary.yaml` | Add the retail-side terms | CHK011, P-07 | Glossary term owners, before G5 |

## Impact of spec feedback 1 (F-043, spec gate)

**Needs input**: three roadmap edits for a person. Nothing inside this feature needed to be redone at the time: no plan, data model, contract, checklist other than `checklists/requirements.md`, or task list existed yet for F-043.

### Outside this feature (a person edits; the agent does not)

| Where | Change needed | Why | Owner |
|---|---|---|---|
| `features.yml`, briefs of F-004, F-005, F-007, F-008, F-012, F-017, F-019, F-027, F-032, F-037 | Add one sentence: "Adds this mock's intake for scenario engine events, and a sample scenario that proves it." | Q2 option A | Product owner |
| `features.yml`, F-037 brief | Confirm F-037 builds the consultation and submissions portal mock (SYS-023) with CON-16, and that its intake accepts F-043's lodge-submission step | Q1 option A | Product owner |
| `features.yml`, F-010 brief and each feature that adds a direct call; F-036 brief | F-010 carries SIM-DIR-03 (IT-44) and SIM-DIR-05. Each feature that adds a direct call carries SIM-DIR-04 (IT-46) and IT-45. F-036 runs them | P-06 accepted | Product owner |
| `features.yml` | Name a carrier for sandbox play by the engine (SIM-RT-05, sandbox half of SIM-RT-08) | Roadmap gap O3 | Product owner |
| `governance/semantics/integration-catalogue.yaml` | Confirm or update the data classes for SYS-002, SYS-003 and, if needed, SYS-021 | S1 | Architect (catalogue owner), before F-017 reaches G3 |
| F-003 / F-048 pack generator | F-043 adds the probe identity, three probe users, their items and the sample scenario items by script (FR-032). F-048's later full Local pack must keep them | P-01 accepted | Data designer, at F-048 planning |

### Assessments

- **E09 (AI feature safety)**: no longer triggered. The AI flag is No because P-01 was limited to script-built content.
- **D14 (ring-fencing and residency)**: still required before G3. Input now includes the per-field classes of the run report, run log, proxy log and probe report.

## Tasks feedback 1 (2026-12-01)

- `plan.md`: PD-16 recorded as Decided (option A). Hash changed from `c316f73c9cb4` to `e6a384496534`; G3 is stale for this file only, re-approved with G4.
- `tasks.md`, `analysis.md`, G4 pack and analysis-report regenerated. `spec.md`, `data-model.md` and the contracts are unchanged.
- No other artifact is affected. The weekend-factor and control-token readings are in tasks.md and go to `implementation-notes.md` at implement; the spec wording can be revised later.
