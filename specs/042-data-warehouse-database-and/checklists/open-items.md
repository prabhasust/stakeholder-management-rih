# Open items at G3: F-042

Each item has options, a recommendation, an owner and the gate by which it is decided. None is marked as satisfied.

## Blocks this gate

| Id | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-01 | The catalogue approves no data class and records no location for SYS-016, SYS-025 and SYS-026 (**Observed**: hash `1b2e5801a998`, unchanged). The plan-gate decision of 2026-12-08: it stays due before G3 (as for F-041), and **this gate will not pass until it is recorded** | (a) In `governance/semantics/integration-catalogue.yaml`, set `data_classes: ["general"]` and a `residency` of "Australia (NFR-ARC-02)" for each of the three. (b) Record that nothing is approved yet, and change the "before G3" decision | (a), with `general` only. Note: recording these makes the connectors `ready` in the started system, so T-BLK-01 then reads a test catalogue with an empty list instead of the real one | Architect; compliance owner (a person: the file is human-owned) | **Before G3** |
| G2 (spec) | `spec.md` changed for Q4 and FR-026 (ring-fenced rows) and the related scenarios (`spec-changes.md` rows 6 to 12) | Approve / change | Approve | Product owner | G2, with this plan |

## Decided later

| Id | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-02 | A vendor test system for CON-26 | Name one / none | None until a product is named; sandbox stays refused | Product owner | When a product is named |
| OI-03 | Identity for work with no user present (SIM §3.2 against SIM-CON-06 and NFR-SEC-A11) | A listed service identity per connector / none until needed | Decide when a feature first schedules a load (F-012) | Architect | Before any read or load with no user present |
| OI-04 | Accept that manifest decision 3 is not met for CON-24, CON-25 and CON-26 until OI-01 | Accept / do OI-01 now | Falls away if OI-01 (a) is done | Product owner | Before G7 and F-047's G2 |
| DEC-F042-01 | Two version-only review records for the pack bump | Write them when asked / keep the pack at 2.10.0 (breaks FR-028) | Write them, for the next free version at merge time (decided) | Product owner (as reviewer, WVR-001) | At implement and merge |
| CR-F042-01 | Change to F-003's routing, rule shape and pack kinds | Approve / reject | Approve (ADR-F042-04) | Tech lead | G3 |
| CR-F042-02 | New public interfaces: the backend reference routes and the three ports 1.0.0 | Approve / reject | Approve (ADR-F042-03) | Architect | G3 |
| CR-F042-03 | New export read functions in F-006's access path; two optional inputs on `logReturnedRows` | Approve / reject | Approve (ADR-F042-02) | Architect; security lead | G3 |
| DEC-F042-23 | `madeBy` not mapped | Keep out / map it | Keep out (no requirement needs it) | Compliance owner | G3 |
| DEC-F042-24 | Retention of the reconciliation log line once hosted | Seven years / the platform default | Seven years, as audit history | Architect | F-011 |
| DEC-F042-25 | `opinion_unreadable`: a requester who cannot read the opinion columns sends no row of that table, so an executive's load has no interaction | Keep (fail closed) / let the backend check for a value with a service identity | Keep: no service identity (Q7) | Product owner; compliance owner | G3 |
| Contract lint | Parse passed; running Spectral was refused in this session | A person runs the command in `quickstart.md` 9a / CI runs it at the pull request | Run it before approving, or accept CI at G5 | Tech lead | By G5 |
| WVR-PERF-01 | Owner decision of 2026-12-07 (speed runs move to the end-to-end pass) | Record it | Record it | Product owner | Record pending |
| Storyline letters | The phrase banks put the baseline's storyline C and D subjects under other letters | Fix in a replanning item / leave | Replanning item (outside F-042) | Product owner | Replanning |

The requirements checklist (`checklists/requirements.md`) has every item ticked (16 of 16).
