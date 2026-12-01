# F-043 Ring-fencing and Residency Assessment (D14)

**Status**: Draft for the compliance owner (under WVR-001 the product owner holds the role). The agent drafts; the compliance owner decides how `REG-001`, `REG-002` and `REG-010` apply.

**Trigger**: governance flag "Adds a surface where a record can be seen" (`spec.md`).

## Surfaces this feature adds

| Surface | What it shows | Data class | Who reads it | Where it lives | Ring-fence rule applied |
|---|---|---|---|---|---|
| Run report (`.sim-output/<runId>/run-report.json`; `GET …/report`) | Scenario, modes, pack version, events by pack identifier, expected and actual results, overall result | `general`; `general-personal` when an expectation names an invented person | Test lead, developer, pipeline | Local machine or CI runner; never committed | No restricted value or canary phrase (FR-034); people in logs by identifier only |
| Run log and status view (`run-log.jsonl`; `GET …/log`; `GET /v1/scenario-runs/{id}`) | Times, event types, targets, outcomes, request identifiers, pack identifiers | `general` | Same | Same | Identifiers only (P-02) |
| Probe report (`probe-report-<id>.json`; `GET /v1/probe-reports/{id}`) | Per-door attempt results, matching `access.denied`, canary identifiers | `security` | Compliance reviewer | Same | Canary phrases never written (D-10); per-door detail kept out of the run report (FR-025) |
| Proxy log (`GET /v1/proxy/log`) | Service, fault, outcome, status, request identifier, scenario run identifier | `general` | Developer | In memory of the proxy process | No token, address or content (FR-028) |
| Mock control view of engine-played items | Pack identifiers and origin | `general` | Tests, IT-127 check | Mock process memory | Not visible through the Microsoft-copy interface (FR-016) |

## Ring-fencing

- The probe tests the separation (`REG-001`, NFR-RF-01) as early warning only, against placeholder rules (SIM 5.6; FS open item O3). It does not change any scope, sensitivity or access rule, and asks only for items outside the retail-facing scope (FR-023).
- A restricted record is refused as not found (data classification standard: not findable by any route), so the probe counts a 403, or a 404 or empty result with no item content, as a refusal only with its matching `access.denied` event (PD-15). The webhook door is checked for refusal and no change only, with no event match, and the probe report says so (CHK014). The probe report is `security` and lists per-door results; the run report shows only the overall result.
- Items played keep the scope, sensitivity and simulated-data marking the pack gives them; restricted letters keep their restricted marking (Story 3 scenario 3).
- Mocks apply their copy of the access rules (SIM-MCK-16); that copy is not evidence (NFR-INT-11, NFR-RF-02). Evidence comes from the sandbox suite, run by a person.
- Open: S1 — whether SYS-002, SYS-003 and SYS-021 may carry the higher classes some played items hold. Not decided here; catalogue owner, before F-017 reaches G3.

## Residency (`REG-002`, P9)

| Component or store | Location | Leaves the machine? |
|---|---|---|
| Engine, probe, proxy, mocks | Loopback on a developer machine or the existing CI runner | No; non-loopback targets refused (FR-017, FR-029) |
| `.sim-output/` reports and logs | Same machine's disk; git-ignored | No (CI keeps only printed summary unless a person adds artefact upload) |
| Pack additions | Repository | As the repository |
| AI model, cloud service, SaaS | None | — |

## Operational technology boundary (`REG-010`)

No target, door or proxy entry may be an operational technology, energy-market or customer system: settings accept loopback mock addresses only, and the proxy refuses any catalogue system.

## Decision requested

Compliance owner: confirm the surfaces and classes above, and that no further control is needed for the local `general-personal` run report.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
