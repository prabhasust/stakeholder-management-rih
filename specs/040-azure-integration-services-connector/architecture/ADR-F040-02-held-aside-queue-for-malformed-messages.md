# ADR-F040-02: Malformed messages are forwarded to one held-aside queue; too many deliveries are left to the service's dead-letter sub-queue

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08.

## Context

FR-004 and IT-118: a malformed message is rejected as bad data, held aside with the reason "malformed", reported, and the connector goes on; a message given back too many times is held aside as "too many deliveries"; nothing is lost (NFR-INT-03). The Service Bus runtime REST interface (ADR-F040-01) has no operation to dead-letter a message with a reason **[Confirm]**; the service dead-letters on its own only when the delivery count passes `MaxDeliveryCount` (`MaxDeliveryCountExceeded`). The mock must not offer a behaviour the real service lacks (CF-13, SIM-MCK-09). The connector holds nothing between calls (CF-04).

## Options

| Option | For | Against |
|---|---|---|
| **A. Forward the received bytes to a held-aside queue (`srih-held-reason: malformed`), then delete the original; if the forward fails, give the original back** | Only real REST operations; reason "malformed" at once; never lost | One more entity, created by a person in sandbox; held-aside items read from three places |
| B. A dead-letter call in the contract | One place to read | The real REST interface lacks it: a mock-only behaviour (CF-13) |
| C. Give the malformed message back until the service dead-letters it | No extra entity | Reason would be `MaxDeliveryCountExceeded`, not "malformed"; reported up to ten times |
| D. Delete the malformed message | Simple | Loses it (FR-004) |

## Decision

Option A. "Too many deliveries" stays with the service's dead-letter sub-queues of `CON22_QUEUE` and `CON22_SUBSCRIPTION`. `listHeldAside` reads the two dead-letter sub-queues and `CON22_HELD_ASIDE_QUEUE` with Peek-Lock and gives each item back; it never deletes or resends one (spec P-02). The forwarded bytes are never parsed further and never leave SYS-020.

## Consequences

- A person creates `CON22_HELD_ASIDE_QUEUE` in sandbox with a high `MaxDeliveryCount`, because each listing raises the count **[Confirm]** (connector specification §12).
- Order: forward first, delete second. A crash between the two leaves the message in both places; the next receive forwards it again and the held-aside queue's duplicate detection keeps one copy (MSG-02), so a message is never in neither place.

## Sources

SIM v1.5 IT-118, SIM-MCK-09; NFR v1.5 NFR-INT-03, NFR-AVL-11; connector-framework-standard 2.7.0 CF-04, CF-13; research R-03.
