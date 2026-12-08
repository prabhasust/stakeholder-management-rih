# CON-22: Azure integration services connector

The full specification is `specs/040-azure-integration-services-connector/connector-specification.md`; the port a
caller uses is `contracts/messaging-port.md` and the service interface is
`contracts/azure-integration-services.openapi.yaml` (same folder). This page says where each part is in the code.

## What it does

Publishes hub event messages to a queue or a topic, receives and settles them, lists the messages held aside, and
starts an approved workflow. Simulated mode (the mock in `mocks/azure-integration/`) and sandbox mode (run by a
person) use the same code; only settings differ. Live is refused.

It fails closed: the integration catalogue records no data class for SYS-020, so nothing can be sent today.

## Where to read

| File | What it holds |
|---|---|
| `port.ts` | the operations and the types a caller sees |
| `index.ts` | the factory: the only place the mode is read |
| `settings.ts` | the `CON22_*` settings and every refusal |
| `mapping.ts` | hub message to service message and back; data classes from the contract |
| `outgoing-checks.ts` | what a message must pass before the network is used |
| `messaging-connector.ts` | the operations, the circuit breaker, results and diagnostics |
| `receive.ts` | one receive: second copies, malformed messages, partial results |
| `duplicates.ts` | second copy or redelivery |
| `locks.ts` | peek-lock, delete, unlock, the "lock lost" rule |
| `held-aside.ts` | moving a malformed message aside and listing what is held |
| `workflow-client.ts` | the workflow trigger |
| `vendor-call.ts` | token, request limit and retries around each call |
| `vendor-errors.ts` | what each status means |
| `service-bus-client.ts` | addresses and one HTTPS attempt |
| `service-token.ts` | CON-22's own token for each interface |
| `outcome.ts` | success or failure inside the connector |
