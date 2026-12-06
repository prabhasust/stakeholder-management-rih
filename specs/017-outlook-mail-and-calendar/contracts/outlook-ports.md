# Contract: `MailPort` 1.0.0 and `CalendarPort` 1.0.0 (in-process)

**Ready for review (G3).** The two in-process interfaces the backend-for-frontend gateways (and later F-018 and F-020) call. Written before code (P5). Types are those of `data-model.md` §1 to §3; spellings are the same in the plan, the OpenAPI files and `docs/architecture/architecture.md` §10. Every operation returns F-002's `ConnectorResult<T>` (`status: "success" | "failure"`, `operation`, `durationMilliseconds`, `retryCount`); a failure carries one shared category (research R-08) and, where stated, a `ruleId`. Every operation emits one payload-free diagnostic (target, operation, outcome, duration, retries, request id; FR-023) and never logs a token, a body, an attachment or an event.

**Common refusals, checked in this order before any request leaves the connector** (one order on every operation; T-ORD-01):

1. Mode is `live`, or the target's processing location is not `Australia` → the connector cannot be built (factory error; FR-017, FR-018).
2. `identity.kind` is not `signed-in`, or `userToken` is missing or empty → `unauthorised` ("not signed in"; FR-001, FR-005).
3. Calendar only: `optInState` missing or `opted_out` (where the operation requires it) → `forbidden`, `ruleId: "opted_out"` (FR-010). `takeNotification` takes no single opt-in state: it checks each entry's looked-up state (below).
4. An input outside its limits (below) → `bad_data`, `fieldName` set.
5. The per-user limiter is full → `throttled` with `retryAfterMilliseconds` (NFR-002).
6. The breaker is open → `unavailable`.

**After the request** (both connectors): 401 → `unauthorised`; 403 → `forbidden`; 404 → `not_found` (one answer for missing and another user's item, P-01); 429 → `throttled` after the retries (waits at least `Retry-After`); 502/503/504 or refused → `unavailable`; no reply in 8,000 ms → `timeout`; a reply that fails the contract → `bad_data` and nothing of it is passed on (FR-013). The caller is never told an item was read when it was not (FR-012).

## `MailPort` (CON-02; `connectors/outlook-mail/port.ts`)

| Operation | Input (limits) | Success value | Failures (besides the common ones) | Requirement |
|---|---|---|---|---|
| `readSavedMessage(context, messageRef)` | `messageRef`: 1 to 512 characters, `[A-Za-z0-9=+/_-]` | `SavedMessage` | `not_found`; `bad_data` (malformed message, duplicate-mode reply with differing content) | FR-002, FR-003, FR-004; IT-103, IT-125 |
| `readAttachment(context, messageRef, attachmentRef)` | both as above | `AttachmentContent` (`kind: file` only; `sizeBytes` ≤ the attachment ceiling) | `forbidden` `ruleId: "not_read"` for `attached_item` and `link` (no `getAttachment` request is made); `bad_data` `ruleId: "attachment_too_large"` above the ceiling (nothing returned; DEC-F017-19); `not_found` | FR-004; Q6 |
| `health()` | none | `{state: "available" \| "unavailable", breaker: "closed" \| "open"}`; `unavailable` when a TLS connect to the configured address fails **or** the circuit breaker is open (mid-build decision 1); no mailbox read | none (reports `unavailable` as a value) | FR-011 |
| `capabilities()` | none | exactly `["readSavedMessage", "readAttachment", "health", "capabilities"]` | none | FR-002, FR-011 |

**`readAttachment` request sequence** (the connector is stateless, so it learns the attachment's kind and size from Outlook before it asks for content):

1. The common refusals above.
2. `getMessage` on `/me/messages/{messageRef}` with `$select` and `$expand=attachments($select=id,name,contentType,size,isInline)` (the only `$expand` value the contract allows). A 404 → `not_found`. An `attachmentRef` not in the returned list → `not_found` (the same answer, P-01).
3. The listed attachment's kind (from `@odata.type`) is `attached_item` or `link` → `forbidden`, `ruleId: "not_read"`. **No `getAttachment` request is made.**
4. The listed `size` is above the attachment ceiling (`CON02_ATTACHMENT_CEILING_BYTES`, data-model §4) → `bad_data`, `ruleId: "attachment_too_large"`. No `getAttachment` request is made; nothing is returned.
5. Only then `getAttachment` on `/me/messages/{messageRef}/attachments/{attachmentRef}`. The reply must be a `fileAttachment` whose decoded `contentBytes` is also within the ceiling; otherwise → `bad_data` (`attachment_too_large`, or the contract failure), and nothing of it is passed on (FR-013).

No other operation exists: no list, search, send, reply, forward, change, move, mark or delete, and no parameter names a mailbox (FR-002; Story 1 scenario 3; T-OPS-01 reads the port's members and the contract's paths).

## `CalendarPort` (CON-03; `connectors/outlook-calendar/port.ts`)

| Operation | Input (limits) | Success value | Failures (besides the common ones) | Requirement |
|---|---|---|---|---|
| `listEvents(context, {window, optInState, pageSize?, cursor?})` | `window` ≤ 31 days, `end` > `start`; `pageSize` 1 to 100 (default 50); `cursor` ≤ 2,048, bound to the same window | `EventPage` (`skippedCount`, `rejectedCount`) | `bad_data` (window, cursor of another window) | FR-006, FR-007, FR-008, FR-013 |
| `readEvent(context, {eventRef, optInState})` | `eventRef` 1 to 512 | `CalendarEvent` | `not_found` (also for a privacy-marked event: the caller learns only that nothing is returned, Q5), `bad_data` | FR-006, FR-008 |
| `readChanges(context, {window, changePoint, optInState, cursor?})` | `changePoint` `null` (first read; `window` required) or ≤ 2,048 decoding to `{deltaToken, window}` | `ChangePage` (`nextChangePoint` on the last page). A `removed` entry is passed with `eventRef` and `changeType` only and bypasses the privacy-marking skip; every other entry with a missing or unknown marking is skipped (DEC-F017-21) | `bad_data` (`ruleId: "change_point_invalid"`; `ruleId: "delta_expired"` on Graph 410 `SyncStateNotFound`, nothing passed on, the caller re-reads the window, DEC-F017-20) | FR-006, FR-009, FR-013; IT-104, IT-114 |
| `setUpSubscription(context, {optInState})` | none beyond the context; the receiving address is the setting `CON03_NOTIFICATION_ADDRESS` | `SubscriptionGrant {subscriptionRef, expiresAt, clientState}` | `bad_data` `ruleId: "address_check_failed"` (service answered 400 `ValidationError`; nothing made) | FR-009; SIM-M365-03 |
| `renewSubscription(context, {subscriptionRef, optInState})` | `subscriptionRef` UUID | `SubscriptionGrant` without `clientState` | `not_found` (expired, removed or another user's) | FR-009; A-06 |
| `removeSubscription(context, {subscriptionRef})` | `subscriptionRef` UUID; **no** opt-in state (this is the opt-out step) | `{removed: true}` | `unauthorised`, `throttled`, `unavailable`, `timeout`, `not_found`; never reports `removed` after a failure (P-06) | FR-010 |
| `answerAddressCheck(validationToken)` | 1 to 1,024 characters of `[A-Za-z0-9 ._~:+/=-]` | `{echo: string}` (the same token, for the route to send as `text/plain` with 200) | `bad_data` | FR-009; MS-11 |
| `takeNotification({notification, lookup})` | `notification`: a `NotificationCollection` body (≤ 65,536 bytes, 1 to 100 entries, contract-validated); `lookup`: the caller's function `lookup(subscriptionRef) → Promise<ExpectedSubscription {clientState, optInState} \| null>` | `NotificationOutcome {items[{subscriptionRef, changeType, eventRef}], refusedCount, refused[{subscriptionRef, ruleId}]}` — each entry is checked **on its own** (see below) | `bad_data` only for a body that fails the contract (nothing passed on). A refused **entry** is not a failure of the call: it is left out of `items`, counted in `refusedCount`, listed in `refused` with its `ruleId`, and reported by one payload-free diagnostic per refused entry | FR-009, FR-010; MS-11; SC-004 |
| `health()` | none | as `MailPort.health`: `unavailable` when the TLS connect fails or the breaker is open | none | FR-011 |
| `capabilities()` | none | exactly `["listEvents", "readEvent", "readChanges", "setUpSubscription", "renewSubscription", "removeSubscription", "answerAddressCheck", "takeNotification", "health", "capabilities"]` | none | FR-006, FR-011 |

**`takeNotification`, one entry at a time** (plan feedback 2 decision 1). One body can carry entries for several subscriptions, and so for several users, because every subscription uses the one receiving address. The caller therefore gives a lookup, not one value, and never parses the Graph body itself (FR-015, CF-03). For each entry, in this order:

1. `lookup(entry.subscriptionId)` returns `null`, rejects, or has not settled within `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` → that entry is refused, `ruleId: "unknown_subscription"` (fail closed; threat D-04, DEC-F017-23). Other entries are checked as usual. The lookups for one body run together. **Proposal** value: 1,000 ms (no approved source gives a value; the lookups for one body run together, so even a 100-entry body stays well inside the 8,000 ms attempt limit). A lower value is accepted; a higher one stops the factory.
2. The entry's `clientState` is `null`, or differs from the looked-up `clientState` (constant-time compare) → refused, `ruleId: "client_state_mismatch"`.
3. The looked-up `optInState` is not `opted_in` → refused, `ruleId: "opted_out"`.
4. Otherwise accepted: `{subscriptionRef, changeType, eventRef}` is added to `items`. Nothing else of the entry is carried (P-02).

Entries that match and are opted in are accepted even when other entries in the same body are refused. The connector calls `lookup` once per distinct `subscriptionRef` in the body and keeps nothing after the call returns (stateless, spec feedback 1 decision 2; T-STL-01).

`takeNotification` and `answerAddressCheck` make no request to the calendar service and need no user token: a notification arrives with no user present, and the connector only checks it against what the caller supplies (decision 2). Reading the changed event afterwards is a `readEvent` or `readChanges` call, which needs the user's own token in their session (Q2). Every other calendar operation needs it.

No operation creates, changes, accepts, declines or deletes an event, and no parameter names a calendar (FR-006; T-OPS-02).

**What the connector keeps between calls**: nothing but its breaker state and the per-user limiter counts (FR-012; SC-004; T-STL-01 inspects the connector object after a run).

## Gateways (backend-for-frontend; no HTTP route)

`services/bff/src/outlook/mail-gateway.ts` and `calendar-gateway.ts`: `forUser(user: SignedInUser {reference, token}, requestIdentifier)` returns the port with the context filled in. In simulated mode the gateway maps `reference` (the F-004 `oid`) to that user's run token on the mail or calendar mock (DEC-F017-16, the records-gateway pattern). F-017 adds no route; F-018 adds the save and capture routes and the notification receiving route (DEC-F017-04).

## Versioning

`MailPort` and `CalendarPort` start at 1.0.0. A breaking change is a new version and a change request (IA-14).
