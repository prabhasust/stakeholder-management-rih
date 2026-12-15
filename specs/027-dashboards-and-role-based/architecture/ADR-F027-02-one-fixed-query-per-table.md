# ADR-F027-02: One fixed query per dataset table; filters are applied by the hub

**Ready for review (G3).** **Status:** Proposed. **Owner:** architect. **Date:** 2026-12-09. **Source:** FR-005, FR-010,
FR-012, FR-029, FR-032; RPT-05; research R-02.

**Context.** CON-10 must return "the rows a viewer would get for a report with given filters". The real interface reads
rows with a DAX query (Execute Queries **[Confirm]**). Building DAX from the request would put a query language into the
hub and the mock, and would send filter values to SYS-008.

**Decision.** For each of the eight `x-dataset` tables the connector sends exactly `EVALUATE '<Table>'` as the viewer; the
service applies row-level security. The hub applies every filter, the period and "Me" to the rows it received
(`filters.ts`), so filters always work together and in the same way in every mode. Nothing but ids and the fixed query is
sent. The mock accepts only that query shape (RPT-05).

**Consequences.** Eight reads per view, in parallel, within the 9,000 ms budget; more rows travel than a filtered query
would return (bounded by `CON10_MAX_ROWS`, 100,000). A filter change is a new request with new reads (FR-015: nothing
kept). The per-user request limit applies to the eight reads.

**Alternatives.** DAX filters built per request (refused: complexity, values sent out, a parser in the mock); one query
returning all tables (refused: one query per request **[Confirm]**); aggregates computed in the service (refused: the hub
could not check rows or drill through).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml` | 1.0.0 | `0fdafb478286` |
