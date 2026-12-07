# Mock specification (D15) — messaging mock (SYS-020)

**Ready for review (G3).** Source: FR-018 to FR-022; SIM §5.17 Messaging row; SIM-MCK-01 to SIM-MCK-18; SIM-M365-01, -02, -04, -05 (A-03); CF-14 to CF-20. Folder `mocks/azure-integration/` (test-only, never deployed; separate from `connectors/azure-integration/`). Built before the connector (CF-17). Labels as `plan.md`.

## Where it runs

Loopback HTTPS `127.0.0.1:3448` (DEC-F040-08), as the started-system part `messaging-mock` in `scripts/local-system/system-definition.ts`, which replaces the generic readiness-only part `mock-SYS-020` (`sys-020` joins `SEEDS_WITH_THEIR_OWN_PART`). Started by `npm run start:local` with every other mock, no tenant, no internet, ready within 5 minutes (FR-022, SIM-MCK-14). Uses F-002's run manager, fault modes, request log, status view, mock-token verifier and seed loader; no second framework (FR-018).

## State per run

`data-model.md` §9: the four entities and two dead-letter sub-queues with message states (§4.1), duplicate-detection records, accepted workflow tracking ids, known workflow names, `MaxDeliveryCount` (default 10 **[Confirm]**). Loaded from `data/synthetic/seeds/sys-020.json` (queue and topic messages by `entityRole`; topic messages also on the subscription; the duplicate fixture sent a second time with `MSG-0001`'s id; the malformed fixture on the queue as raw bytes). Reset returns to this state.

## Business rules it applies

MSG-01 to MSG-12 (`data-model.md` §9). In short: service identity only; duplicate detection by `MessageId`; Peek-Lock, Delete, Unlock with delivery counts; dead-letter at `MaxDeliveryCount` with `MaxDeliveryCountExceeded`; 410 for a lost lock; 413 and 404; topic to subscription; workflow names, run references and duplicate tracking ids; request log with field names and classes, no values; seed version and seed-only rule checked at load; no drop in slow mode; status view with the marker.

## Routes

From the contract (`contracts/azure-integration-services.openapi.yaml`, read at start; the start fails if a route or field in code is not in the file, T-CTR-02): the twelve vendor operations. Plus `GET /_srih/health` and `GET /_srih/description` (no token needed; no data). Mock control (`PUT /v1/mock-runs/{runId}/fault`, reset, request log, status) is F-002's mock-control server, as for every mock.

## Fault modes (F-002, SIM-MCK-05; switched by the scenario engine)

| Mode | Behaviour |
|---|---|
| `down` | 503 on every vendor route |
| `slow` | every reply 10 s late, then the operation completes (a send is stored) |
| `throttled` | 429 with `Retry-After: 30` on every vendor route |
| `bad_data` | Peek-Lock: 201 with a `BrokerProperties` header that is not valid JSON; workflow: 202 without `x-ms-workflow-run-id` |
| `duplicate` | the next Peek-Lock returns the message last returned again, same `MessageId`, new lock token |

Each stays on until switched off (CF-14).

## Description (SIM-MCK-17, SIM-M365-05), served at `/_srih/description`

Mock version 1.0.0; copied interfaces and versions (contract `x-srih-copies`); contract version; rules MSG-01 to MSG-12 with `appliedByMock: true`; `MaxDeliveryCount` default 10 and lock duration 60 s; duplicate detection by `MessageId`; service identity only; `simulated: true`. **What it leaves out**: AMQP; sessions and ordering guarantees; scheduled and deferred messages; batching; auto-forwarding; message time-to-live expiry; subscription filters and rules; transactions; namespace management; Logic Apps run history and run status; real throttling thresholds; geo-replication. Change notifications (SIM-M365-03): not applicable, the connector creates none.

## Sources used

As `plan.md`.
