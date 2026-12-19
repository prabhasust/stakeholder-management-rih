# Open items at G3: F-042

Each item has options, a recommendation, an owner and the gate by which it is decided. None is marked as satisfied.

## Blocks this gate

| Id | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| G2 (spec) | `spec.md` changed for Q4 and FR-026 (ring-fenced rows) and the related scenarios (`spec-changes.md` rows 6 to 12) | Approve / change | Approve | Product owner | G2, with this plan |

## Decided

| Id | Item | Decision | Owner | By |
|---|---|---|---|---|
| OI-01 | The catalogue approves no data class and records no location for SYS-016, SYS-025 and SYS-026 (**Observed**: hash `1b2e5801a998`, unchanged) | **Decided: DEC-F042-OI01** (`governance/decisions/DECISIONS.md`, 2026-12-08, product owner, also compliance owner under WVR-001; as DEC-F041-OI02). The three keep `data_classes: []` and a placeholder location. The due gate moves from "before G3" to **before any sandbox run**. Sandbox and live stay refused, and the connectors stay `blocked`, until a person records both. T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 stay as written | Architect; compliance owner | Before any sandbox run of CON-24, CON-25 or CON-26 |
| OI-04 | Manifest decision 3 (every connector seen working in simulated mode) is not met for CON-24, CON-25 and CON-26, because of DEC-F042-OI01 | Still to be accepted: it stays unmet until OI-01's classes and locations are recorded | Product owner | Before G7 and F-047's G2 |

## Decided later

| Id | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-02 | A vendor test system for CON-26 | Name one / none | None until a product is named; sandbox stays refused | Product owner | When a product is named |
| OI-03 | Identity for work with no user present (SIM §3.2 against SIM-CON-06 and NFR-SEC-A11) | A listed service identity per connector / none until needed | Decide when a feature first schedules a load (F-012) | Architect | Before any read or load with no user present |
| DEC-F042-01 | Two version-only review records for the pack bump | Write them when asked / keep the pack at 2.10.0 (breaks FR-028) | Write them, for the next free version at merge time (decided) | Product owner (as reviewer, WVR-001) | At implement and merge |
| CR-F042-01 | Change to F-003's routing, rule shape and pack kinds | Approve / reject | Approve (ADR-F042-04) | Tech lead | G3 |
| CR-F042-02 | New public interfaces: the backend reference routes and the three ports 1.0.0 | Approve / reject | Approve (ADR-F042-03) | Architect | G3 |
| CR-F042-03 | New export read functions in F-006's access path; two optional inputs on `logReturnedRows` | Approve / reject | Approve (ADR-F042-02) | Architect; security lead | G3 |
| DEC-F042-23 | `madeBy` not mapped | Keep out / map it | Keep out (no requirement needs it) | Compliance owner | G3 |
| DEC-F042-24 | Retention of the reconciliation log line once hosted | Seven years / the platform default | Seven years, as audit history | Architect | F-011 |
| DEC-F042-25 | `opinion_unreadable`: a requester who cannot read the opinion columns sends no row of that table, so an executive's load has no interaction | Keep (fail closed) / let the backend check for a value with a service identity | Keep: no service identity (Q7) | Product owner; compliance owner | G3 |
| Contract lint | Parse passed; running Spectral needs a permission this session does not have (the command was stopped for approval, twice) | A person runs the command in `quickstart.md` 9a and records the result in the G3 pack / CI runs it at the pull request | Run it before approving. Vendor-contract `srih-errors-use-problem-details` errors are exceptions pending the owner's ruleset decision; `srih-operation-declares-security` errors are fixed (plan feedback 3) | Tech lead | Before approving this gate |
| WVR-PERF-01 | Recorded in `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` and `DECISIONS.md` (2026-12-09) | None: recorded | n/a | Product owner | Done |
| Storyline letters | The phrase banks put the baseline's storyline C and D subjects under other letters | Fix in a replanning item / leave | Replanning item (outside F-042) | Product owner | Replanning |

The requirements checklist (`checklists/requirements.md`) has every item ticked (16 of 16).
