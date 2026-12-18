# ADR-F041-04: SYS-017 seed shape and pack 2.11.0

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08.

## Context
**Observed**: `sys-017.json` (pack 2.10.0) holds 20 records with no linked stakeholder or change time, 4 plants, 2 fault fixtures and no webhook event. SYN §8.3 and Q5 need records with a linked stakeholder and ≥ 4 events, 2 out of order.

## Decision
Extend F-003's generator: records gain `productId`, `linkedStakeholderRef` (an existing pack stakeholder), `changedAtOffsetMinutes`; webhook events are items of `records` (`SAAS-EVT-…`), so F-003's root schema is unchanged; real-interface forms use product names. Profile: `contracts/sys-017-seed.schema.json`. Answer key gains `connectorTests`. Pack 2.10.0 → 2.11.0; every seed re-derived in the same change (CR-F041-01).

## Consequences
Every seed file changes its `packVersion`; every mock's start-up test runs on the re-derived seed. Merge order with other pack changes is DEC-F041-09.
