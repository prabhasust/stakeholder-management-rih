# ADR-F042-02: Loads and pushes are built from the record store, read as the person who asks, and keep no copy

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08. **Feature**: F-042.

## Context

FR-001 builds a load from "hub interactions, commitments and risks changed since a point the caller gives". A-07 limits it to what the person who asks may see. FR-009 limits a push to the report's audience and to that person. FR-004 and D12 keep no copy, CF-04 keeps access decisions out of connectors, and DS-14 asks for loads that are incremental, safe to re-run and reconciled, with the result logged.

**Observed**: F-005's `RecordStorePort.listChangesSince(context, table, changeToken)` exists, and so does F-006's `canSee(user, scope, sensitivity)`. The F-002 diagnostic `createPayloadFreeDiagnostic` exists, and so does F-008's `flow.failed` security event. The precedent is `documents-gateway.ts` `reportIncompleteMove`.

## Decision

1. Two backend gateways do the work in process: `services/bff/src/exports/warehouse-load-gateway.ts` and `report-push-gateway.ts`. They have no HTTP route; a test, F-047's sample call or a later feature calls them (Q3).
2. Each gateway reads with `listChangesSince` as the signed-in person (CON-08). The connector then acts as the same person (Q7, A-05).
3. Each record is decided again with `canSee` for the requester, and for a push also for the report's audience (P7: every request decided against the current settings). This does not trust what the record store returned.
4. The connector maps the rows, filters them by data class and sends them. The connector holds no access rule (CF-04).
5. The load is reconciled: the count and `loadChecksum` the hub sent are compared with those `readLoadStatus` returns. The outcome is returned and written as one payload-free diagnostic. A failed reconciliation also sends one `flow.failed` event. No table, queue or cache is added (DS-04 not triggered).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Record store as the requester + `canSee` (chosen)** | One access rule (P7), reuses F-005 and F-006 (P3), and gives a real product path | Loads include hub-only records the requester may see, so the answer key needs per-test expectations (R-13) |
| B. Source rows from the warehouse seed | Simple tests | The hub would load from its target's mock, so no product path would exist |
| C. A service identity reads everything and filters | Matches the SIM 3.2 "The service" row | Breaks SIM-CON-06 and NFR-SEC-A11 while a user is present, and Q7 decided against it (OI-03 stays open for work with no user) |
| D. Keep a load table in Dataverse | Durable history | A schema change with no requirement to read it, and DS-14 asks only for a log |

## Consequences

- Work with no user present, such as a schedule (SIM 5.10 "scheduled load"), is not possible until OI-03 decides its identity. F-012 carries the schedule when a feature needs it.
- A load's rows are exactly what the person may see. Two people's loads of the same period differ, which is intended under A-07.
