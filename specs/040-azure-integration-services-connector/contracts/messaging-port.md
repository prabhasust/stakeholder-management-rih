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

interface ReceivedMessage { message: HubEventMessage; source: ReceiveSource; lockToken: string; deliveryCount: number }
interface MalformedReport  { messageId: string; source: ReceiveSource; heldAside: boolean }  // heldAside false = given back (forward failed)
interface ReceiveOutcome  { messages: ReceivedMessage[]; duplicates: string[]; malformed: MalformedReport[] }
interface HeldAsideItem   { messageId: string; reason: HeldAsideReason; heldFrom: "queue" | "subscription" | "held_aside_queue" }
interface WorkflowAccepted { runReference: string; duplicate: boolean }
type Settlement = "done" | "give_back";
```

`ConnectorResult<T>` and the error categories are F-002's (`connectors/shared/result.ts`). Every result carries the request id (FR-012).

## Operations (FR-001: exactly these, plus the two shared ones)

| Operation | Input | Success value | Notes |
|---|---|---|---|
| `publishToQueue` | `message: HubEventMessage`, `requestId?` | `{ messageId, outcome: "published" }` | One send to `CON22_QUEUE`. Data-class filter first (FR-007); `bad_data` when the message fails §"Input rules" |
| `publishToTopic` | `message: HubEventMessage`, `requestId?` | `{ messageId, outcome: "published" }` | One send to `CON22_TOPIC` |
| `receive` | `from: ReceiveSource`, `maxMessages` (1 to 32, default 10), `alreadyReceived` (0 to 1,000 message ids, default `[]`), `requestId?` | `ReceiveOutcome` | Up to `maxMessages` Peek-Lock calls, stopping at the first empty reply. An empty queue gives `{messages: [], duplicates: [], malformed: []}`, not an error (Story 1 scenario 5). A copy whose id is in `alreadyReceived` or repeats in this call is settled as done and listed in `duplicates` (DEC-F040-03). A body that fails `HubEventMessageBody` is held aside (ADR-F040-02) and listed in `malformed`; the call goes on with the next message |
| `settle` | `source`, `messageId`, `lockToken`, `settlement: Settlement`, `requestId?` | `{ messageId, settlement }` | `done` → Delete; `give_back` → Unlock. Lock lost → `conflict` |
| `listHeldAside` | `maxItems` (1 to 50, default 50), `requestId?` | `HeldAsideItem[]` | Reads the queue's and the subscription's dead-letter sub-queues and the held-aside queue; gives every item back; never deletes or resends |
| `startWorkflow` | `workflowName`, `message: HubEventMessage`, `requestId?` | `WorkflowAccepted` | Name must be in `CON22_ENABLED_WORKFLOWS` (else `forbidden`, no call). A repeated `messageId` → `duplicate: true` with the first run reference (Story 3 scenario 3) |
| `health` | — | `{ reachable: boolean, mode }` | Mock: `GET /_srih/health`. Sandbox: an unauthenticated call expecting 401 **[Confirm]**. Sends no message |
| `capabilities` | — | the eight operation names above | Exactly these (Story 1 scenario 7, T-OPS-01) |

## Identity rule (FR-002)

The port takes no user identity. Every call is made as the hub's service identity, whose token comes from the connector's token provider (simulated: identity mock `client_credentials`; sandbox: managed identity, CF-05). A caller cannot pass a token.

## Input rules (checked before any network call)

1. `messageId`, `recordId`, `eventTime`, `scope`, `sensitivity` match the patterns and lists above; `eventKind` is one of the six (an event kind about a person is `bad_data`, edge case).
2. Fields other than the six are dropped by the data-class filter and the drop is logged by name, never by value (FR-007).
3. Body larger than `CON22_MAX_MESSAGE_BYTES` (1,024) → `bad_data` (edge case "larger than the real service accepts").
4. No approved data class (catalogue `data_classes: []`) → `forbidden` with reason `no_approved_data_class: SYS-020` (FR-007, Story 6 scenario 1). If the filter would leave the six fields incomplete → `forbidden` with reason `required_field_not_approved: <name>`; nothing is ever sent partly.
5. Mode and location (`data-model.md` §8): the factory refuses to build a connector in a refused mode, so no call is possible.

## Retry rule (IA-09; DEC-F040-11)

F-002's `retryConnectorCall` decides on the category alone and would retry every `unavailable`. The call handed to it therefore **throws** only the retryable failures (a time-out of the attempt, 429, 502, 503, 504) and **returns** every other failure as a failure result, as F-019 does. Not retried: 400, 401, 403, 404, 409, 410, 413, 500, a malformed reply, connection refused or reset.

## Breaker rule (IA-10)

One breaker for the connector (`CircuitBreaker`, F-002). It counts only operations that end in `timeout`, `unavailable` or `throttled`; `bad_data`, `forbidden`, `unauthorised`, `not_found`, `conflict`, `duplicate` and successes do not count, and a success sets the count to zero. While open, every operation returns `unavailable` with reason `circuit_open` and makes no call.

## Case table (what the caller observes)

| Target reply | Category | Caller told |
|---|---|---|
| 201 on send | success | `published` |
| 201 on Peek-Lock with a valid body | success | in `messages` |
| 201 on Peek-Lock with an invalid body | success | in `malformed` (held aside, or given back if the forward failed) |
| 204 on Peek-Lock | success | nothing more to receive |
| 200 on Delete / Unlock | success | settled |
| 202 on workflow trigger | success | `WorkflowAccepted` |
| 400 | `bad_data` | at once, no retry |
| 401 | `unauthorised` | at once, no retry |
| 403 | `forbidden` | at once, no retry |
| 404 (unknown entity or workflow) | `not_found` | at once, no retry |
| 410 on Delete / Unlock (lock lost) | `conflict` | at once; the message may come again |
| 413 | `bad_data` | at once |
| 429 + Retry-After | `throttled` | retried within the budget; else `throttled` with the wait |
| 500 | `unavailable` | at once, no retry |
| 502, 503, 504 | `unavailable` | after the capped retries |
| No reply within the attempt limit | `timeout` | after the capped retries; means "outcome unknown" for a publish: the caller may publish again with the same `messageId` (FR-005) |
| Reply not valid against the contract (bad-data mode) | `bad_data` | at once; a receive goes on with the next message |
| Breaker open | `unavailable` (`circuit_open`) | at once, no call |
| Over the connector's own request limit | waits inside the call up to the budget; then `throttled` | no call made over the limit |

The connector never reports `published`, `done` or an accepted workflow unless the target answered 201, 200 or 202 for that call (FR-005).

## No state between calls (CF-04)

The connector keeps only its token cache, the breaker count and the request limiter's window. It keeps no message, no list of received ids and no queue. A message to retry later is held by the caller (F-012 `holdAside`) or by the service.

## Sources used

As `plan.md`.
