# ADR-F040-02: Malformed messages go to one held-aside queue once `general` is approved; too many deliveries are left to the service's dead-letter sub-queue

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08 (revised after plan feedback 1).

## Context

FR-004 and IT-118: a malformed message is rejected as bad data, reported, and the connector goes on; it is held aside with the reason "malformed"; a message given back too many times is held aside as "too many deliveries"; nothing is lost (NFR-INT-03). The Service Bus runtime REST interface (ADR-F040-01) has no operation to dead-letter a message with a reason **[Confirm]**; the service dead-letters on its own only when the delivery count reaches the entity's maximum (`MaxDeliveryCountExceeded`). Moving a message is a **send** to SYS-020, and FR-007 refuses every send while SYS-020 has no approved data class (plan feedback 1, B3). The mock must not offer a behaviour the real service lacks (CF-13, SIM-MCK-09). The connector holds nothing between calls (CF-04).

## Options

| Option | For | Against |
|---|---|---|
| **A. While `general` is approved, forward the received bytes to a held-aside queue (`srih-held-reason: malformed`), then delete the original. While it is not, or if the forward fails, give the original back** | Only real REST operations; reason "malformed" at once when sending is allowed; never lost; FR-007 holds as written | One more entity; held-aside items read from four places; until `general` is approved the stored reason is "too many deliveries" |
| B. A dead-letter call in the contract | One place to read | The real REST interface lacks it: a mock-only behaviour (CF-13) |
| C. Always give the malformed message back until the service dead-letters it | No extra entity, no send | The stored reason is never "malformed" |
| D. Forward even while no class is approved | Reason "malformed" always | Sends to a system with no approved class (FR-007); rejected by plan feedback 1 |
| E. Delete the malformed message | Simple | Loses it (FR-004) |

## Decision

Option A.

1. **Reported at once, either way**: the message is in `malformed`, never in `messages`, and the receive goes on to the next one.
2. **`general` is not approved** (the catalogue as it stands approves nothing): nothing is sent. The connector keeps the lock until its receive loop ends, so the same message is not received twice in one call, then unlocks it. The service dead-letters it when its delivery count reaches the maximum.
3. **`general` is approved**: forward, then delete. The forwarded copy's `MessageId` is `HELD-Q-<sequence number>` or `HELD-S-<sequence number>` (queue or subscription), whatever the original identifier was or whether it had one; the original is kept in the property `srih-original-message-id`. So the identifier is always one the contract allows, and two different malformed messages never share one.
4. "Too many deliveries" stays with the service's dead-letter sub-queues.
5. **Listing**: `listHeldAside` reads the dead-letter sub-queues of the queue, the subscription and the held-aside queue, and the held-aside queue itself. It **locks every item first, then unlocks them all**, so one item cannot hide the next. It never deletes or resends (spec P-02). The reason is `srih-held-reason` where present, else mapped from `DeadLetterReason`.

The forwarded bytes are never parsed further and never leave SYS-020.

## Consequences

- A person creates `CON22_HELD_ASIDE_QUEUE` in sandbox with a maximum delivery count of 2,000, because each listing raises the count; an item that still passes it moves to that queue's own dead-letter sub-queue, which is also read **[Confirm]** (connector specification §12).
- Order: forward first, delete second. A crash between the two leaves the message in both places; the next receive forwards it under the same `HELD-` identifier (same sequence number), and duplicate detection keeps one copy while its window lasts. After the window there may be two copies; there is never none.
- **Residual**: unread bytes cannot be filtered by data class; they stay inside SYS-020, where they already were.

## Sources

SIM v1.5 IT-118, SIM-MCK-09; NFR v1.5 NFR-INT-03, NFR-AVL-11; connector-framework-standard 2.7.0 CF-04, CF-13; research R-03; `review/plan-feedback-1.md` B3, B7.
