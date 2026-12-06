# ADR-002 — The directory pick-up runs in the backend process; the record is in memory

**Status**: Proposed (G3). Restart gap accepted under DEC-F009-03 option (a) by the product owner as security lead,
plan feedback 1, 2026-12-04. **Date**: 2026-12-04.
**Requirements**: FR-010 to FR-013, FR-025; IA-07, IA-08, IA-12; P6, P11, P20.

## Context

The membership record is needed by the component that decides each request: the backend-for-frontend. The hosting
profile allows up to two replicas and scales to zero outside working hours (F-011, Observed). F-012's background
service keeps state in memory too, and its support alert fires once per failing item per run (F-012 FR-005).

## Decision

Each backend process runs its own pick-up on a timer (anchor + n × `everyMinutes`, hub clock) and once at start,
using CON-01 as the service (the existing `Directory.Read.All`; no new permission). It holds the record in memory and
replaces it whole on success, timestamped with the run's **start** (data-model §1). The pick-up health check runs
on **its own one-minute timer**, independent of the pick-up loop, and is the engine job trigger
`directory-pickup-health` (data-model §6). Events carry a deterministic `eventKey` (data-model §5, §6). F-008's
hosted outbox is one Dataverse table shared by every replica, with an alternate key on `eventKey`, so replicas that
see a change in the same slot store one event, and replicas whose last success shares a slot store one
`flow.failed`. The pick-up is **not** an F-012 job.

## Consequences

- No new table, store, route or service; no new P6 use (CON-01's service identity is F-004's, listed).
- Cold start: every request is refused until the first read succeeds (seconds; fail closed).
- **Restart gap**: the first read after start is a baseline. A change made while no replica ran is not logged as a
  `permission.change` by the hub; the directory's audit holds it (as G2 feedback 1 Blocking 2 accepted for
  reversals). Access is still correct. The hosted profile scales to zero overnight, so this happens **every working
  day** for changes made overnight. Accepted under DEC-F009-03 option (a) (threat T-13, likelihood H).
- **Replicas**: replicas that see the same change in different slots each send one `permission.change`, and
  replicas whose last success fell in different slots each send one `flow.failed`: at most one per replica, never
  none (accepted, plan feedback 1 item 4; threat T-12).
- Two replicas double the directory reads. That is small: groups × pages per 15 minutes (see `plan.md`
  "Performance and reliability", IA-11).
- No F-012 support alert for this flow. The `flow.failed` event and F-008's "Flow failure" alert cover NFR-AVL-11.

## Alternatives rejected

An F-012 job writing the record to Dataverse (a schema change, a service-identity read per request, and per-run
support alerts). The background service pushing to the backend (a new trust boundary). See research R-02.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 (FR-005) | `c5c7fc6d6cfa` |
| `infra/profiles/ust-internal.proposed.profile.json` | F-011 | `9a65edb2c415` |
