# In-process ports: `PublicFeedsPort` (CON-15) and `ConsultationPortalPort` (CON-16)

**Version**: 1.0.0 (new public in-process interface; CR-F037-04). **Module**: `connectors/public-sources/port.ts`. **Callers**: F-044 and F-045 jobs on F-012's background service, F-047's integration console, and this feature's tests. No HTTP route is added (A-03).

Types are those of `data-model.md` §1 and §6. Every operation returns F-002's `ConnectorResult<T>` (`connectors/shared/result.ts`): success with the value, or failure with one shared category (`connectors/shared/types.ts`, **Observed**) and `retryable`.

## Call context (both ports)

```ts
interface PublicSourceCallContext {
  sourceId: string;                 // must be on the connector's approvedSources list (FR-008)
  requestContext?: RequestContext;  // F-002; created if absent; its id goes in x-request-id (FR-018)
  extraFields?: Record<string, unknown>; // anything a caller adds is dropped before sending and logged (FR-010)
}
```

No user token: both connectors act as their service identity (FR-009, SIM 3.2). The credential comes from a `ServiceCredentialSource` given to the factory (simulated: the run's mock token for `MOCK-FEEDS-SERVICE-PERSONA` or `MOCK-PORTAL-SERVICE-PERSONA`; live: refused). It is never a parameter of an operation and never logged.

## `PublicFeedsPort` (CON-15)

| Operation | Input | Success | Failures (shared category, `reason`) |
|---|---|---|---|
| `startPosition(feed, since, organisationName?)` | `feed` `directory` needs `organisationName` | `ReadPosition` with empty `seenAtSince` | `bad_data` `since_in_future`, `organisation_required` (no call made) |
| `readDirectoryChanges(context, position)` | `position.feed = directory` | `FeedPage<DirectoryChange>` | see "Refusals, in order" |
| `readPolicyItems(context, position)` | `position.feed = policy_items` | `FeedPage<PolicyItem>` | as above |
| `readOpenConsultations(context)` | — | `{ items: Consultation[], report: ReadReport }` | as above, without position rules |
| `health()` | — | `{ status: "ready" \| "breaker_open" \| "disabled", mode, sourceIds }` | none |
| `capabilities()` | — | `["readDirectoryChanges","readPolicyItems","readOpenConsultations"]` | none |

## `ConsultationPortalPort` (CON-16)

| Operation | Input | Success | Failures |
|---|---|---|---|
| `readSubmissionReceipt(context, receiptId)` | `^RCPT-[A-Z0-9]{8}$` | `SubmissionReceipt` | `not_found` (no such receipt), and as below |
| `health()` | — | as CON-15 | none |
| `capabilities()` | — | `["readSubmissionReceipt"]` | none |

There is no lodge, change, withdraw or any write operation on either port (FR-006, FR-007). T-OPS-01 asserts the exact `capabilities()` lists and that the port objects have no other function.

## Refusals, in order (before any network call unless marked)

1. Connector not enabled: mode `live` or `sandbox`, or a source location not in Australia → `not_allowed` `connector_disabled` (FR-014, FR-018).
2. `sourceId` not on the approved list → `not_allowed` `source_not_approved` (FR-008).
3. Bad input: a position of the other feed, another organisation, a future `since`, `seenAtSince` above 200, a malformed `receiptId` → `bad_data` with the field name (edge case).
4. Breaker open → `unavailable` `breaker_open`.
5. Limiter full → waits; beyond the call budget → `throttled`.
6. *(call made)* 401 → `unauthorised`; 403 → `forbidden`; 404 → `not_found`; 429 → retry after `Retry-After` (≤ 30,000 ms) or `throttled`; 5xx or refused connection → retry, then `unavailable`; no reply in 5,000 ms → retry, then `timeout`; a reply that fails the contract as a whole, or above 1 MiB → `bad_data`; more than 200 items at the new position's time → `bad_data` `boundary_overflow` (ADR-F037-03).

A failure never carries a partial page and never a `nextPosition` (FR-013, FR-017).

## Per-item checks on a page (CON-15)

Each item is validated against its schema on its own. A failing item is left out and reported in `report.rejected` with its position; the others are returned (FR-016). An `itemId` seen earlier in the same reply is left out and reported in `report.duplicates` (FR-015). `seenAtSince` items are left out silently (they were returned by the previous read).

## Sequence: one directory read

```text
Caller -> CON-15: readDirectoryChanges(ctx{sourceId}, position{directory, org, since, seenAtSince})
CON-15 -> CON-15: refusals 1-5; drop extraFields (log names only)
CON-15 -> Feeds mock: GET /directory/people?org&changedSince=since&limit=200 (Bearer service token, x-request-id)
Feeds mock --> CON-15: 200 {items, hasMore}
CON-15 -> CON-15: per-item checks; drop seenAtSince; next = {since: last.changedAt, seenAtSince: ids at that time}
CON-15 --> Caller: success FeedPage {items, nextPosition, hasMore, report}
Failure: any category above --> failure, no nextPosition; caller keeps `position`
```

## Sources used

See `plan.md` "Sources used".
