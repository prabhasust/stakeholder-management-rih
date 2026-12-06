# ADR-F017-01: CON-02, CON-03 and their mocks use the Graph v1.0 mail and calendar slices, `/me` paths only

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-05. **Feature**: F-017.

## Context

SIM-M365-01 needs each Microsoft mock to use the documented interface's addresses, field names, paging and error format for the operations it copies, so a connector does not change between simulated and sandbox mode. FR-002 and FR-005 forbid any operation that names another user's mailbox or calendar. Microsoft Graph is `adopt` on the radar (2.7.0). F-007 took the same route for SharePoint (F-007 ADR-001).

## Decision

1. One OpenAPI 3.1 contract per connector: `contracts/outlook-mail-graph.openapi.yaml` (getMessage, getAttachment) and `contracts/outlook-calendar-graph.openapi.yaml` (listCalendarView, getEvent, calendarViewDelta, createSubscription, renewSubscription, deleteSubscription, plus the two receiving-address webhooks). The connector validates every reply against it and the mock serves only what it declares (FR-015).
2. Every path is under `/me` or `/subscriptions`; there is no `/users/{id}` path in either file, in either connector or in either mock (OM-03).
3. HTTP through `node:https` with TLS 1.2 minimum, as CON-05; no Graph SDK and no new package.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Graph v1.0 slices, `/me` only (chosen)** | Meets SIM-M365-01; the no-other-user rule is structural, not a check; reuses F-002 contract loader | Vendor facts need a person's sandbox check ([Confirm], DEC-F017-11) |
| B. `/users/{id}` paths with a check that the id is the caller | Same shape as application access | A check can be wrong; the path itself invites a wider read (NFR-SEC-A07) |
| C. Graph SDK | Typed client | New package (P15, ADR needed); hides the wire shape the mock must copy |

## Consequences

- A delegated token can only ever reach its own user's mailbox and calendar through these paths.
- The mail mock leaves out list, search, send and mail change notifications, and says so in its description (FR-025, SIM-M365-05).
- When Microsoft changes the interface, the contracts and both mocks are reviewed together (SIM-MCK-17).
