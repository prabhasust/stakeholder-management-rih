# In-process ports: `PublicFeedsPort` (CON-15) and `ConsultationPortalPort` (CON-16)

**Version**: 1.0.0 (new public in-process interface; CR-F037-04). **Module**: `connectors/public-sources/port.ts`. **Callers**: F-044 and F-045 jobs on F-012's background service, F-047's integration console, and this feature's tests. No HTTP route is added (A-03).

Types are those of `data-model.md` §1 and §6. Every operation returns F-002's `ConnectorResult<T>` (`connectors/shared/result.ts`): success with the value, or failure with one shared category (`connectors/shared/types.ts`, **Observed**) and `retryable`.

## Call context (both ports)

```ts
interface PublicSourceCallContext {
  sourceId: string;                 // must be on the connector's approvedSources list (FR-008)
  requestContext?: RequestContext;  // F-002; created if absent; its id (UUID v4) goes in x-request-id (FR-018)
  extraFields?: Record<string, unknown>; // anything a caller adds is dropped before sending and logged (FR-010)
}
```

No user token: both connectors act as their service identity (FR-009, SIM 3.2). The credential comes from a `ServiceCredentialSource` given to the factory and asked on every call. Simulated: it returns a mock token for `MOCK-FEEDS-SERVICE-PERSONA` or `MOCK-PORTAL-SERVICE-PERSONA`, issued on the run to be read, and issues a new one before the old one expires. Live: refused. The credential is never a parameter of an operation and never logged.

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

1. Connector not enabled: mode `live` or `sandbox`, or a source whose `processingLocation` is not exactly `Australia`, or a `baseAddress` that fails the address rule (data-model §7) → `not_allowed` `connector_disabled` (FR-014, FR-018).
2. `sourceId` not on the approved list → `not_allowed` `source_not_approved` (FR-008).
3. Bad input: a position of the other feed, another organisation, a future `since`, `seenAtSince` above 200, a malformed `receiptId`, a request identifier that is not a UUID v4 → `bad_data` with the field name (edge case).
4. Breaker open → `unavailable` `breaker_open`.
5. Limiter full → waits; beyond the call budget → `throttled`.
6. *(call made)* 401 → `unauthorised`; 403 → `forbidden`; 404 → `not_found`; 429 → see "Time limits and retries"; 5xx or refused connection → retry, then `unavailable`; no reply in 5,000 ms → retry, then `timeout`; a reply that is not JSON, whose page shape is wrong (`items` not a list, `hasMore` not a boolean), a receipt that fails its schema, or a reply above 1 MiB → `bad_data`; a page that cannot advance → `bad_data` `no_progress`.

A failure never carries a partial page and never a `nextPosition` (FR-013, FR-017).

## Time limits and retries (research R-08)

Both connectors call F-002's `retryConnectorCall` with `retryLimit: 2`, `backOffMilliseconds: 500`, `jitterRatio: 0.2`, `attemptTimeoutMilliseconds: 5000`, `timeoutMilliseconds: 45000` (the whole-call budget, limiter waits included) and `throttledWhenRetryAfterExceedsBudget: true`. The shared helper waits `500 × 2^attempt`, so the waits are 1,000 ms and 2,000 ms, each ±20 %. The HTTP client also aborts its own request at 5,000 ms, so an abandoned try does not stay open.

The helper has no cap on `Retry-After`, so the connector applies it: on a 429 whose `Retry-After` is above 30,000 ms, the operation marks the call and its `isEligible` function answers no. The helper then rethrows, and the caller gets `throttled` with the wait. No shared file changes.

## Per-item checks on a page (CON-15)

The page shape is checked first, then each element of `items` against the item schema on its own. A failing element is left out and reported in `report.rejected` with its index; the others are returned (FR-016). An `itemId` seen earlier in the same reply is left out and reported in `report.duplicates` (FR-015). `seenAtSince` items are left out silently (they were returned by the previous read).

**No progress** (`bad_data` `no_progress`, position unchanged, nothing returned):

- the reply has at least one element and every element is rejected; or
- `hasMore` is true and the next position would be the same as the one given (no new item). This is what happens when 200 or more items carry one instant.

The failure repeats on every read until the source changes, and is never silent (FR-017).

## Sequence: one directory read

```text
Caller -> CON-15: readDirectoryChanges(ctx{sourceId}, position{directory, org, since, seenAtSince})
CON-15 -> CON-15: refusals 1-5; drop extraFields (log names only)
CON-15 -> Feeds mock: GET /directory/people?org&changedSince=since&limit=200 (Bearer service token, x-request-id)
Feeds mock --> CON-15: 200 {items, hasMore}
CON-15 -> CON-15: per-item checks; drop seenAtSince; next position (ADR-F037-03); no-progress check
CON-15 --> Caller: success FeedPage {items, nextPosition, hasMore, report}
Failure: any category above --> failure, no nextPosition; caller keeps `position`
```

## Diagnostics (CF-11)

One payload-free diagnostic per call, built by F-002's `createPayloadFreeDiagnostic`: `target` (the source id), `operation`, `outcome` (success or the shared category and reason), `durationMilliseconds`, `retryCount`, `omittedFieldNames`, `requestIdentifier`, `correlationIdentifier`. Page counts of items, duplicates and rejects are added. No item field, receipt identifier or credential.

## Sources used

See `plan.md` "Sources used".
