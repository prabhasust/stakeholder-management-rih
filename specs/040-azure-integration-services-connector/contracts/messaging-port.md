# Port contract: `MessagingPort` 1.0.0 (CON-22, in-process)

**Ready for review (G3).** Source: FR-001 to FR-008, FR-010 to FR-012, FR-017; CF-01, CF-02, CF-04, CF-08; IA-09, IA-10. Labels as `plan.md`. The port is what hub code calls; vendor names and shapes never cross it (CF-02). Implemented by `connectors/azure-integration/` and created only by `createMessagingConnector` in `connectors/azure-integration/index.ts`.

## Types

All types are defined in `data-model.md`; names are spelled the same here, in the code and in the tests.

```ts
type EventKind = "commitment_due_soon" | "commitment_overdue" | "position_submitted_for_approval"
  | "position_approved" | "position_returned" | "risk_escalated";            // data-model §3

interface HubEventMessage {                                                   // data-model §2
  messageId: string;    // ^MSG-[A-Z0-9-]{1,60}$
  eventKind: EventKind;
  recordId: string;     // ^[A-Za-z0-9-]{1,64}$
  eventTime: string;    // ISO 8601 date-time
  scope: "network" | "retail-facing" | "hub-wide" | "network-and-retail-facing";
  sensitivity: "general" | "sensitive" | "restricted";
}

type ReceiveSource = "queue" | "subscription";
type HeldAsideReason = "malformed" | "too_many_deliveries";

interface ReceivedMessage  { message: HubEventMessage; source: ReceiveSource; sequenceNumber: number; lockToken: string; lockedUntil: string; deliveryCount: number }
interface CopyInHand       { messageId: string; sequenceNumber: number }
interface DuplicateReport  { messageId: string; sequenceNumber: number; removed: boolean }
interface MalformedReport  { messageId: string; source: ReceiveSource; sequenceNumber: number; heldAside: boolean }  // false = not moved; given back
interface Interruption     { category: SharedErrorCategory; reason?: string }
interface ReceiveOutcome   { messages: ReceivedMessage[]; duplicates: DuplicateReport[]; malformed: MalformedReport[]; invalidReplies: number; interruptedBy?: Interruption }
interface HeldAsideItem    { messageId: string; reason: HeldAsideReason; heldFrom: "queue" | "subscription" | "held_aside_queue" }
interface HeldAsideListing { items: HeldAsideItem[]; truncated: boolean; unlisted: number; interruptedBy?: Interruption }
interface WorkflowAccepted { runReference: string; duplicate: boolean }
type Settlement = "done" | "give_back";
type MessagingResult<T> = ConnectorResult<T> & { requestId: string };
```

`ConnectorResult<T>` and the error categories are F-002's (`connectors/shared/result.ts`); the "reason" is its `error.ruleId` (`data-model.md` §1). Every operation returns a `MessagingResult` (FR-012).

## Operations (FR-001: exactly these, plus the two shared ones)

| Operation | Input | Success value | Notes |
|---|---|---|---|
| `publishToQueue` | `message: HubEventMessage`, `requestId?` | `{ messageId, outcome: "published" }` | One send to `CON22_QUEUE`. Data-class filter first (FR-007); `bad_data` when the message fails §"Input rules" |
| `publishToTopic` | `message: HubEventMessage`, `requestId?` | `{ messageId, outcome: "published" }` | One send to `CON22_TOPIC` |
| `receive` | `from: ReceiveSource`, `maxMessages` (1 to 32, default 10), `alreadyReceived` (0 to 1,000 message ids, default `[]`), `inHand` (0 to 1,000 `CopyInHand`, default `[]`), `requestId?` | `ReceiveOutcome` | Up to `maxMessages` Peek-Lock calls, stopping at the first empty reply. An empty queue gives empty lists and `invalidReplies: 0`, not an error (Story 1 scenario 5). Duplicates and malformed messages: the two sections below |
| `settle` | `source`, `messageId`, `sequenceNumber`, `lockToken`, `lockedUntil`, `settlement: Settlement`, `requestId?` | `{ messageId, settlement }` | `done` → Delete; `give_back` → Unlock. Lock lost → `conflict` |
| `listHeldAside` | `maxItems` (1 to 50, default 50), `requestId?` | `HeldAsideListing` | See "Listing held-aside messages" |
| `startWorkflow` | `workflowName`, `message: HubEventMessage`, `requestId?` | `WorkflowAccepted` | Name must be in `CON22_ENABLED_WORKFLOWS` (else `forbidden`, no call). `duplicate: true` means the target said it had seen this `messageId`, and gives the first run reference (Story 3 scenario 3). **`duplicate: false` does not prove a first run**: only the mock sends that signal, and the real trigger may start a second run, so a workflow must be idempotent (ADR-F040-03) |
| `health` | — | `{ reachable: boolean, mode }` | Mock: `GET /_srih/health`. Sandbox: an unauthenticated call expecting 401 **[Confirm]**. Sends no message |
| `capabilities` | — | the eight operation names above | Exactly these (Story 1 scenario 7, T-OPS-01) |

## Duplicates and redeliveries (FR-003; DEC-F040-03)

A **second copy** is another stored message with the same `messageId` and a different `SequenceNumber`. A **redelivery** is the same stored message (same `SequenceNumber`) delivered again.

- `alreadyReceived` holds **only the ids the caller has finished processing**. A caller never lists a message it gave back or has not finished.
- `inHand` holds the copies the caller has received and not yet settled.
- Both lists are about **the source named in `from`** only. The queue and the subscription number their messages separately, and the same `messageId` may rightly be on both, so a caller keeps one pair of lists for each source.
- A delivered message is a duplicate when its id is in `alreadyReceived`; or its id is in `inHand`, or already in this call's `messages`, **with a different `SequenceNumber`**. The connector deletes that copy and lists it in `duplicates` (`removed: false` if the delete failed; it will come again).
- A redelivery with the same `SequenceNumber` as one in `inHand` or in this call is not a duplicate: it is returned in `messages` with its new lock, replacing the earlier entry. It is never deleted.
- Deleting a second copy never loses the message: the first copy is still stored until the caller settles it `done`. Giving the first copy back delivers it again.

## Malformed messages (FR-004, FR-007; ADR-F040-02)

A message is malformed when its body fails `HubEventMessageBody`, or its `MessageId` is absent or is not a hub identifier (`^MSG-[A-Z0-9-]{1,60}$`). It is listed in `malformed` (identifier rule, `data-model.md` §4.2), and the call goes on with the next message. A malformed message is never treated as a duplicate, so it is never deleted as one.

- **`general` is not approved** (the catalogue as it stands approves nothing; another approved class makes no difference): nothing is sent. The connector keeps the lock until its Peek-Lock loop has ended, then Unlocks; so the same call cannot receive it again. `heldAside: false`. After the maximum delivery count the service holds it aside itself.
- **`general` is approved** (today: tests only): the connector sends the bytes to the held-aside queue (identifier rule, `data-model.md` §4.2), then deletes the original: `heldAside: true`. If the send fails, it gives the original back at the end of the loop, `heldAside: false`.

## A failure part way through (`receive` and `listHeldAside`)

- If the operation holds nothing and has nothing to report, a failed call gives an ordinary failure result.
- Otherwise the operation stops taking messages and returns **success with what it has** (messages with their lock tokens, duplicate and malformed reports, or items) plus `interruptedBy`. Pending give-backs are still attempted once; a lock that cannot be given back expires by itself.
- In `receive`, a reply that does not fit the contract is counted in `invalidReplies` and the loop goes on; it is not an interruption. `listHeldAside` has no such count: there it ends the listing like a failed call (`bad_data`).
- No new Peek-Lock is made once `CON22_CALL_BUDGET_MS` has passed since the operation started. This is not a failure: `receive` returns what it has, and `listHeldAside` returns it with `truncated: true`.

## Listing held-aside messages (FR-004)

The sources, in order: the queue's dead-letter sub-queue, the subscription's, the held-aside queue, and the held-aside queue's dead-letter sub-queue. The connector first Peek-Locks up to `maxItems` messages across them **and only then Unlocks them all**, so one item is never read twice and the next is not hidden behind it. It never deletes or resends. `truncated: true` when `maxItems` was reached (more may exist; the REST interface offers no cursor **[Confirm]**). Reasons: `data-model.md` §4.1.

## Identity rule (FR-002; ADR-F040-04)

The port takes no user identity and a caller cannot pass a token. Every call is made as CON-22's **own** service identity, never another connector's: simulated, `client_credentials` at the identity mock for the audience of the interface (messaging or workflow), cached per audience; sandbox, the `tokenSource(audience)` the host gives the factory (managed identity, CF-05; DEC-F040-14). A token refused by the token endpoint → `unauthorised`; the endpoint unreachable → `unavailable`; in both, no messaging call is made.

## Input rules (checked before any network call)

1. `messageId`, `recordId`, `eventTime`, `scope`, `sensitivity` match the patterns and lists above; `eventKind` is one of the six (an event kind about a person is `bad_data`, edge case).
2. Fields other than the six are dropped by the data-class filter and the drop is logged by name, never by value (FR-007).
3. Body larger than `CON22_MAX_MESSAGE_BYTES` (1,024) → `bad_data` (edge case "larger than the real service accepts").
4. No approved data class (catalogue `data_classes: []`) → `forbidden` with reason `no_approved_data_class: SYS-020` (FR-007, Story 6 scenario 1). If the filter would leave the six fields incomplete → `forbidden` with reason `required_field_not_approved: <name>`; nothing is ever sent partly.
5. Record rule (FR-009): `scope` other than `hub-wide`, or `sensitivity: restricted` → `forbidden` (`record_scope_not_allowed`), 0 calls.
6. Mode, address and location (`data-model.md` §8): the factory refuses to build a connector in a refused mode or with a refused address (a non-loopback simulated address included), so no call is possible.

## Retry rule (IA-09; DEC-F040-11)

F-002's `retryConnectorCall` decides on the category alone and would retry every `unavailable`. The call handed to it therefore **throws** only the retryable failures (a time-out of the attempt, 429, 502, 503, 504) and **returns** every other failure as a failure result, as F-019 does. Not retried: 400, 401, 403, 404, 410, 413, 500, any other status, a malformed reply, connection refused or reset.

**Scope of the budget**: the attempt limit, attempt cap and `CON22_CALL_BUDGET_MS` apply to **each vendor call**, not to a whole port operation.

**By vendor call**:

| Call | Retried as above | What a retry can do |
|---|---|---|
| Send | yes | the same `MessageId`, so duplicate detection keeps one copy |
| Peek-Lock | yes | after a time-out the first attempt may have locked a message whose token was lost; the retry takes the next one, and the lost one returns when its lock expires, one delivery higher |
| Delete, Unlock | yes | see below |
| Workflow trigger | yes | the same tracking id; the real trigger may still start a second run (cannot prove) |

**A 410 on a retried Delete or Unlock.** If an earlier attempt of this same call got **no reply**, and the 410 arrives before `lockedUntil`, the lock was still ours, so only that earlier attempt can have used it: the result is **success** (`done` or `give_back`), not `conflict`. If `lockedUntil` has passed, the result is `timeout` (`outcome_unknown`), never a claimed success. A 410 on a first attempt, or after a 429, 502, 503 or 504, is `conflict` (`lock_lost`).

## Request limit (CF-07)

The limiter is `createRequestRateLimiter(rateLimit)`, a new export of `connectors/shared/types.ts` that needs no data classes; `createTargetRateLimiter` is unchanged. **No placeholder class is ever passed to either.** It is F-002's fixed window: at most 20 grants in a window that opens at the first grant after the last one closed. Waiting loop: before a call's first attempt, `while (!limiter.tryAcquire(now())) { if (waited + 50 > CON22_CALL_BUDGET_MS) return throttled; await wait(50) }`; this happens outside the attempt time limit, so waiting is never reported as a time-out of a call that was not made. Each retry acquires the same way inside its attempt (a window lasts 1 s, under the 3 s attempt limit). Nothing is queued between calls.

## Breaker rule (IA-10)

One breaker for the connector (`CircuitBreaker`, F-002). It counts only operations that end in `timeout`, `unavailable` or `throttled`; `bad_data`, `forbidden`, `unauthorised`, `not_found`, `conflict`, `duplicate` and successes do not count, and a success sets the count to zero. A `receive` or `listHeldAside` that returns success with `interruptedBy` of one of those three categories counts as a failure, not a success. While open, every operation returns `unavailable` with reason `circuit_open` and makes no call (`capabilities` calls nothing and is not stopped). A `health` answer of `reachable: false` neither counts nor sets the count to zero.

## Case table (what the caller observes)

| Target reply | Category | Caller told |
|---|---|---|
| 201 on send | success | `published` |
| 201 on Peek-Lock with a valid body | success | in `messages` |
| 201 on Peek-Lock with an invalid body | success | in `malformed` (held aside, or not moved and given back) |
| 204 on Peek-Lock | success | nothing more to receive |
| 200 on Delete / Unlock | success | settled |
| 202 on workflow trigger | success | `WorkflowAccepted` |
| 400 | `bad_data` | at once, no retry |
| 401 | `unauthorised` | at once, no retry |
| 403 | `forbidden` | at once, no retry |
| 404 (unknown entity or workflow) | `not_found` | at once, no retry |
| 410 on Delete / Unlock (lock lost) | `conflict` | at once; the message may come again (for a retried call see "Retry rule") |
| 413 | `bad_data` | at once |
| 429 + Retry-After | `throttled` | retried within the budget; else `throttled` with the wait |
| 500 | `unavailable` | at once, no retry |
| 502, 503, 504 | `unavailable` | after the capped retries |
| No reply within the attempt limit | `timeout` | after the capped retries; means "outcome unknown" for a publish: the caller may publish again with the same `messageId` (FR-005) |
| Reply not valid against the contract (bad-data mode) | `bad_data` | at once; in `receive` counted in `invalidReplies` and the loop goes on |
| Any status the contract does not declare | `unavailable` | at once, no retry |
| Token refused / token endpoint unreachable | `unauthorised` / `unavailable` | at once; no messaging call |
| Breaker open | `unavailable` (`circuit_open`) | at once, no call |
| Over the connector's own request limit | waits inside the call up to the budget; then `throttled` | no call made over the limit |

The connector never reports `published`, `done` or an accepted workflow unless the target answered 201, 200 or 202 for that call (FR-005), with the one case of "Retry rule" where a 410 proves the earlier attempt of the same call succeeded.

## No state between calls (CF-04)

The connector keeps only its token cache, the breaker count and the request limiter's window. It keeps no message, no list of received ids and no queue. A message to retry later is held by the caller (F-012 `holdAside`) or by the service.

## Sources used

As `plan.md`.
