# Sandbox hand-off: SaaS Product Connector (F-041)

**Nothing can be run now.** No product is named and no vendor test system exists for the generic one (**Source**: SIM
Q11). Proof moves to the client's Test environment once a product is named (SIM-SBX-03). Everything shown so far is
from the mock, which is early warning and never proof.

## Before anything is run
| Needed | Owner |
|---|---|
| A named product, with the approvals of NFR-INT-02 | Product owner |
| Processing in Australia, recorded in the integration catalogue (today a placeholder, which disables the connector) | Compliance owner |
| The data classes approved for the product, naming `customFields` (DC-02) | Compliance owner |
| A test key and webhook secret in the key vault | Security lead |
| Durable stores for send requests, deliveries and outcomes | Architect |
| A reader of hub records for the send (today none is found, so every send answers `404`) | Architect |

## What a person then proves
| Item | What to compare with the mock |
|---|---|
| Parity | The product's real interface against `contracts/saas-product.openapi.yaml` and the field mapping |
| Limits | Rate limits, page sizes, time limits and `Retry-After`; replace the test-only values of DEC-F041-11 |
| Signature scheme | How the product signs a change notice; it replaces the rule in `connector-specifications/CON-23.md` |
| Idempotency | Whether a repeated send with one key makes one record |
| Location | Where the product processes and stores data, and its sub-processors |
| Access evidence | What the product's service identity can read: nothing ring-fenced or restricted (NFR-INT-11) |
| Errors and health | Real error bodies and statuses against the shared categories |

Certification for live use (NFR-INT-12) is a separate step and is out of scope here.
