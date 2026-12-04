# Connector impact (D11) — F-013

**Ready for review.** F-013 builds no new connector. It uses **CON-08** (record store, SYS-006 Dataverse, F-005)
read only, as the signed-in user, and changes it additively through **CR-F013-01**. F-005's connector specification
(`specs/005-record-store-connector-and/connector-specification.md`) stands; this note lists what changes in it if
the CR is approved, so F-005's specification can be updated in the same change.

| Specification section (F-005) | Change from CR-F013-01 |
|---|---|
| Operations | `listRecords` gains `orderBy` (one field, `asc`/`desc`, id tie-breaker); `searchRecords` gains `tables` and `fields` |
| Field mapping | the sortable and selectable columns are the canonical fields' mapped columns; no new column |
| Error taxonomy | sort or search-select on a hidden column → `bad_data` with `fieldName`; any other `$orderby` refused by the mock as unsupported (existing rule) |
| Modes | unchanged: simulated (records mock), sandbox (a person), live refused in simulation |
| Mock | the records mock supports the two new forms only (`mocks/record-store/`); RS-10 unchanged |
| Parity tests | new connector and mock tests TS-35; F-005's existing suites unchanged |
| Certification | unchanged; the vendor facts in OI-F013-01 are confirmed by a person before sandbox mode |

Mocks started by the start command: every mock of every merged feature, unchanged except the records mock above
(research R-02). No new mock.

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
