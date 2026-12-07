# Connector and mock changes (D11 and D15 deltas): Administration (F-034)

**Ready for review (G3).**
- **No new connector:** F-034 uses CON-08 (F-005, SYS-006) only.
- **Mock:** the records mock changes with it, in the same task as each connector change (P18).
- **Not changed:** F-005's connector specification (D11) stands except for the rows below, which are added under CR-03 and CR-04.

## CON-08 (record store connector)

| Change | Port operation | Identity | Error taxonomy | CR |
|---|---|---|---|---|
| Count with a query | `countRecords(context: ServiceCallContext, table, query: CountQuery)` | Backend service identity only; a user context is refused before any call (existing `runAsService`) | As today's `countRecords`: timeout and throttle retried as a read; `bad_data` for a table outside the allowed list or a malformed query, before any call | CR-04 |
| Mark weekly activity | `markWeeklyActivity(context: ServiceCallContext, mark)`: create, or set flags to true; never sets a flag false | Backend service identity only | `conflict` on a concurrent create is retried once as an update; other failures returned, never thrown | CR-04 |
| New tables in the mapping | `srih_interactiontypes`, `srih_ratingvalues`, `srih_measureresults`, `srih_weeklyactivities` | As the user (first three); service identity (last) | Unchanged | CR-03, CR-04 |
| Log value columns | `appendAccessLogEntry` carries `srih_oldvalue` and `srih_newvalue` | Service identity (unchanged) | Unchanged | CR-05 |

Modes:
- **Simulated:** the records mock.
- **Sandbox:** the UST tenant, by a person, after the real solution feature builds the tables (DEC-F005-02).
- **Live:** refused (no connector is set to live).

## Records mock (`mocks/record-store/`)

| Change | Rule | CR |
|---|---|---|
| Serve the four new entity sets from the seed | — | CR-03, CR-04 |
| `$count` with the `CountQuery` filters (`eq`, `In`, `ne null`, `ge`/`lt` on a date) | existing OData subset; `ne null` added if missing | CR-04 |
| Refuse `DELETE` on a reference table, for every caller | **RS-20** | CR-04 |
| A code field on create, or changed, names an active reference row | **RS-21** | CR-03 |
| Refuse a change or delete of a measure result | **RS-22** | CR-04 |
| Refuse a user token on weekly activity | **RS-23** | CR-04 |
| FS-DM-02 reads `internalOnly` from `srih_interactiontypes` | replaces `interaction.internalOnlyTypes` | CR-03 |
| `SPEC.md` and `description.ts` list the new rules | — | CR-03, CR-04 |

Rule ids continue after RS-19, the last in use (**Observed**). The first CR-04 task confirms they are still free at rebase.

## Parity

- Mock and connector change in the same task.
- The existing contract-driven mapping (`connectors/record-store/mapping.ts` reads `x-canonical`) picks up the new columns, so there is no second list.
- Parity is checked by the existing record-store contract tests, extended (T-ACTR-01).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.3.0 | `fd3e1cae7ad0` |
| `connectors/record-store/port.ts` (observed only) | merged | `4b6aa100b2dc` |
| `connectors/record-store/record-store-connector.ts` (observed only) | merged | `5bdc91002042` |
| `mocks/record-store/record-rules.ts` (observed only) | merged | `4a6a04d57dfb` |
