# ADR-F040-01: CON-22 calls the Service Bus runtime REST interface and the Logic Apps request trigger over HTTPS, with no vendor SDK

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08. **Answers**: the SYS-020 catalogue note "needs an ADR" (spec OI-01), together with ADR-F040-02 and ADR-F040-03.

## Context

SYS-020 (Azure integration services) has a connector and a mock in the pilot build although no hub function uses it (manifest decision 2; FS O20; SIM A12). CON-22 must publish and receive on a queue and a topic, hold failed messages aside, and call a workflow (SIM §5.17), as the service (FR-002), with a mock that copies the real interface (FR-020, CF-19), in simulated mode with no tenant (NFR-INT-09). The radar lists "Azure integration services (Logic Apps, Service Bus, API Management)" as `trial`, `proposed`, with residency `<Australian region>`.

## Options

| Option | For | Against |
|---|---|---|
| **A. HTTPS to the Service Bus runtime REST interface and the Logic Apps request trigger, `node:https`** | No new package; the mock can copy addresses, fields and errors exactly with F-002's HTTP mock framework; same pattern as every other connector | The REST interface lacks an explicit dead-letter operation (handled by ADR-F040-02); one Peek-Lock call per message |
| B. `@azure/service-bus` SDK over AMQP 1.0 | Full feature set, batching | New dependency (ADR + G3 change request); a mock would have to speak AMQP; vendor types near hub code |
| C. Event Grid for publish | Push delivery | Not what SIM §5.17 names ("a queue and a topic"); a second service |

## Decision

Option A. The one contract file `contracts/azure-integration-services.openapi.yaml` holds the twelve vendor operations used (send; Peek-Lock, Delete and Unlock on the queue and the subscription; Peek-Lock and Unlock on a dead-letter sub-queue, in a queue form (also used for the held-aside queue) and a subscription form; the workflow trigger); the connector and the mock both read it (FR-014). The workflow trigger is called with the service identity's bearer token, never with the trigger's shared-access-signature address (a secret in a URL). Vendor facts marked **[Confirm]** are checked by a person before the first sandbox run (DEC-F040-09).

## Consequences

- No new package (P15). Messaging stays `trial`: this ADR does not move it to `adopt`.
- Receiving N messages costs N calls; the receive limit is 32 per operation.
- If a sandbox run shows the real interface differs, the mock is corrected, not the test (CF-22), and the contract version is raised.

## Sources

SIM v1.5 §3.2, §5.17; integration-catalogue.yaml 2.7.0 SYS-020; technology-radar.yaml 2.7.0; connector-framework-standard 2.7.0 CF-17, CF-19; research R-01.
