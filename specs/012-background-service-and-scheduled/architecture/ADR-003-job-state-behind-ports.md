# ADR-003 (F-012): Job state behind ports; in-memory adapters now, durable adapters by decision

**Status**: Proposed (G3) | **Date**: 2026-12-01 | **Owner**: architect

## Context
The run history, item progress, idempotency results and held-aside items must survive a restart (NFR-AVL-12) and must not be lost (NFR-AVL-11, BE-17). The radar puts "Operational store for custom services" on hold (NFR-ARC-01). Dataverse (SYS-006 / CON-08) acts only as the signed-in user, so a job's service identity cannot write there (FR-003).

## Decision
The domain reaches state only through `RunHistoryStore` (which also answers `latestScheduled(jobId)`, the last scheduled time the scheduler needs), `WorkItemStore`, `AuditLog` and `SupportAlertSink` (which dedupes on `alertId`). Held-aside `content` is a copy of a source record held by a custom component: synthetic and in memory in F-012, and justified by D-Q5 and BE-17 only once DEC-F012-02 names an approved home (P20 stays Open). F-012 builds in-memory adapters, used in simulated mode and tests. The durable adapters for sandbox and client environments are **DEC-F012-02**, decided by the architect with the compliance owner at F-011 G3. Recommendation: Azure Service Bus queue and dead-letter queue for work items and held-aside items, run history to the Azure Monitor workspace; both are on the radar, in Australian regions.

## Consequences
F-012 proves recovery logic, not durability: the restart test is **Inferred** evidence. NFR-AVL-12 durable evidence is not marked satisfied until DEC-F012-02 is built and run in sandbox mode. Held-aside content lives only as long as its source record's retention (D-Q5) and is never a second system of record (P20).

## Alternatives
A local file store (an operational store on hold). Dataverse through CON-08 (refused for a service identity). A new service-identity Dataverse connector (needs a catalogue change by its owner).

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/semantics/integration-catalogue.yaml` (SYS-006) | 2.7.0 | `54fc883f1800` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
