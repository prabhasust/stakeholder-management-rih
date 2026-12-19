# ADR-F042-02: Loads and pushes are exports, built from the record store as the person who asks, and keep no copy

**Status**: Proposed (G3); the export rule, the row rules and the full snapshot are **decided** (plan feedback, 2026-12-08). **Owner**: architect; security lead. **Date**: 2026-12-08. **Feature**: F-042. **Change request**: CR-F042-03.

## Context

FR-001 builds a load from "hub interactions, commitments and risks changed since a point the caller gives". A-07 limits it to what the person who asks may see. FR-009 limits a push to the report's audience and to that person. A load and a push copy records out of the hub, so they are exports: FS-ACC-02 (export is granted separately), FS-ACC-08 and NFR-SEC-L01 (every export and restricted read is logged), NFR-SEC-D05 and DS-19 (alert above 500 rows). FR-004 and D12 keep no copy, CF-04 keeps access decisions out of connectors, and DS-14 asks for reconciled, re-runnable loads.

**Observed**: `listChangesSince` returns each changed record's id and version only (`selectOf(table, [])`). F-006's `changesSince` therefore reads each record again, and `exportRows` applies `decideAction(…, "export", …)` and logs, but masks hidden fields and reads one page. F-008's `mass_export` rule reads the `rows` of a `record.export` event.

## Decision

1. Two backend gateways do the work in process: `services/bff/src/exports/warehouse-load-gateway.ts` and `report-push-gateway.ts`. They have no HTTP route (Q3).
2. Records are read through F-006's access path, in new functions in `services/bff/src/access/access-exports.ts`: role step for `export`, store read as the user, second check with `canSee`, read logging, `decideAction` per record. A load uses the change feed plus one `readRecord` per changed id; a push reads a **full snapshot** with paged `listRecords` (data-model §2).
3. The connector applies the row rules (restricted, ring-fenced and opinion-holding records never leave; data-model §3.3), maps and filters by class. It holds no access rule (CF-04): the ring-fenced scopes and hidden tables are given to it as values.
4. Before the first request the gateway writes the export entries (`beforeSend`). If any entry cannot be written, nothing is sent. The entry carries the whole load's row count, so the bulk alert works on the total.
5. **A narrower export right never replaces a report** (**Decided (PF3)**, N2). `readSnapshotForExport` takes the report's audience and counts, in `notExportableInAudienceCount`, the records inside the audience that the export right removes (`notExportableCount` is counted before the audience filter, so it cannot be used). When the count is above 0 the push gateway refuses the push (`not_allowed` / `EXPORT-PARTIAL`), writes one refusal entry and makes no call; the dataset keeps its last full load. Options: refuse (chosen, the more restrictive); send the partial report and mark it partial (rejected: the other rows are deleted).
6. A load is reconciled by count and `loadChecksum`; the result is one log line, and a mismatch sends `flow.failed`. No table, queue or cache is added (DS-04 not triggered).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. F-006 access path with export-specific read functions (chosen)** | One access and logging rule (P7, P3); a real product path | A change to F-006 (CR-F042-03) |
| B. `canSee` on raw record store reads | Less code | Skips the export right and the log (rejected at plan review) |
| C. Call `exportRows` as it is | No F-006 change | Masks the opinion fields the row rules must see; one page; logs before knowing what is sent |
| D. A service identity reads everything and filters | Matches SIM 3.2 "The service" | Breaks SIM-CON-06 and NFR-SEC-A11 while a user is present (Q7; OI-03) |
| E. Keep a load table in Dataverse | Durable history | A schema change with no requirement to read it |

## Consequences

- Work with no user present, such as a schedule, is not possible until OI-03 decides its identity.
- Two people's loads of the same period differ, which is intended (A-07). An executive's load holds no interaction, because executives cannot read the opinion columns.
- Rows already loaded are not recalled when a record is later archived or restricted (RF-F042-04).
- A load makes one store read per changed record. The pilot volumes are small; batching is a design for the named product.
