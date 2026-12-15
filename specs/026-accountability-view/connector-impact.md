# Connector specification impact (D11) — F-026 Accountability view

**Ready for review.**

## Summary

F-026 uses one connector, **CON-08** (SYS-006 Dataverse, the record store), **read only, as the signed-in user**
(integration catalogue 2.7.0: "acts as signed-in user, so row and column security apply", **Observed**). It adds **no
operation, no field, no table, no mock rule and no service use**. The records mock exists (F-005) and already offers
every call below with its copy of the access rules. CON-10 (Power BI) is not used (F-027).

## Calls F-026 makes (all existing)

| Call (CON-08 port, through F-006's read sequence) | Table | Purpose | Existing since |
|---|---|---|---|
| `listRecords` with `where`, `fields`, paging (≤ 10 pages of 100) | `issue`, `commitment`, `risk` | the view's items | F-005 / F-006 |
| `listRecords` with `whereIn` (`id`, 100 values a call) | `issue`, `commitment`, `risk` | items of a stakeholder | F-005 / F-014 |
| `listRecords` with `whereIn` (`person` or `artefact`) and `where` (`role`) | `link` | stakeholder and role filters | F-005 / F-014 / F-023 |
| `readRecord` | `person`, `organisation` | the stakeholder filter's value | F-005 / F-006 |
| hierarchy query (`listUnder`) and `listRecords` `whereIn` `organisation` | `organisation`, `person` | F-014 `rollUpOf` | F-014 (simulated only) |
| `listRecords` `whereIn` `hubUser`, `where` `personType: internal` | `person` | owner names | F-014 |

## Mock, contract tests and fault tests

- Mock: the records mock, unchanged; its rules up to RS-23 stay as they are (**Observed** highest RS-23).
- Contract tests: F-005's store contract tests cover each call; F-026 adds door-level contract tests (TS-01) and the
  five fault modes on each of its doors (TS-15), through `startSystem()`.
- Simulated and sandbox give the same contract-test result (SIM-CON-08): a person runs the sandbox check
  (`quickstart.md` §4).

## Live and sandbox

- Live: not used (decision 2).
- Sandbox: a person's run. **Known limit** (OI-F026-04): the hierarchy query exists in simulated mode only, so the
  organisation filter answers 503 in sandbox until F-014's sandbox hierarchy is provided. The person filter, the role
  filter and the unfiltered view do not depend on it.

## Catalogue change

None. No `integration-catalogue.yaml` edit is proposed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `services/bff/src/register/roll-up.ts` | merged F-014 + F-016 | `8cbf3cddd98a` |
| `services/bff/src/risks/risk-lists.ts` | merged F-023 | `af1f1449327a` |
