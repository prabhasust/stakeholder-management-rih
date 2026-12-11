# Messaging mock (SYS-020)

Test code, never deployed (SIM-MCK-18). It stands in for the part of Azure integration services that CON-22 uses: the Service Bus runtime REST operations and the Logic Apps request trigger. The full specification is `specs/040-azure-integration-services-connector/mock-specification.md`; the rules MSG-01 to MSG-12 are in `data-model.md` section 9 there. A simulated result is never evidence of the real service (NFR-INT-11).

## Files

| File | What it holds |
|---|---|
| `server.ts` | HTTPS on loopback, who may call (MSG-01), faults, the request log, the status view (MSG-12) |
| `operations.ts` | one vendor call turned into its rule and reply |
| `contract.ts` | routes and field classes read from the contract; the start fails when code and file differ |
| `entities.ts` | the queues, the subscription, the dead-letter sub-queues and how the seed fills them |
| `rules.ts` | MSG-02 to MSG-07 and MSG-10 |
| `workflows.ts` | MSG-08 |
| `faults.ts` | refusal replies and the `down`, `throttled` and `bad_data` modes |
| `request-log.ts` | MSG-09: field names and classes, never a value |
| `test-controls.ts` | `forceReply`; with `emptyRun` and `requestLog` these are functions only, with no route |
| `description.ts` | what is served at `/_srih/description` |

## Behaviour to know

- The mock serves the run it made last with `createRun`. A vendor call carries no run credential, because the real interface has none.
- Like the service, it stores whatever bytes and `MessageId` (1 to 128 printable characters) it is sent. It does not apply the hub's patterns, so a test can put a foreign or unreadable message on a queue.
- It reads a body only to name its fields in the log and its event kind in the status view.
