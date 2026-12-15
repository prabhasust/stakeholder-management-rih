# Run book: CON-22 and the messaging mock (simulated mode)

Nothing is hosted. This covers a developer's machine.

## Start

`npm run start:local`. The part `messaging-mock` reports `ready` on `https://127.0.0.1:3451` (change with `MESSAGING_MOCK_PORT`). The start gives the identity mock CON-22's client and a random credential held in memory.

## Health and status

- Connector: `health()` gives `{ reachable, mode }` and sends no message.
- Mock: `GET /_srih/health` (200 when a run is served and not `down`) and `GET /_srih/description`.
- Status view: `statusView(runId)` on the mock shows entities, message ids, event kinds and held-aside reasons, marked `SIMULATED DATA`. Fault modes are switched through the mock-control server, as for every mock.

## What a result means

| Result | What to do |
|---|---|
| `forbidden` `no_approved_data_class: SYS-020` | Expected today: the catalogue records no class. Nothing was sent |
| `timeout` `outcome_unknown` | The change may or may not have happened. Publishing again with the same `messageId` is safe; a workflow may start twice |
| `unavailable` `circuit_open` | Five failures in a row; calls resume after the open period (30 s) |
| `conflict` `lock_lost` | The message may be delivered again |
| a `malformed` report with `heldAside: false` | Nothing was moved; the service holds it aside after too many deliveries |

## Monitoring

One payload-free diagnostic for each operation (`data-model.md` §10), given to the host's `onDiagnostic`: target, operation, outcome, reason, duration, retries, request id, counts and dropped field names. No body value, token, lock token or message id. Alerts and dashboards for a hosted environment are F-011's.

## Rollback

Revert the feature's merge commit: it removes the connector, the mock and its start part (the generic `mock-SYS-020` part returns), the identity mock's second client, the shared limiter export and the generator modules, and restores the previous pack version and seeds. Then `npm run generate` to confirm; if a later feature has raised the pack since, regenerate at a new version. There is no store, cloud resource or data migration to undo. Part of the feature cannot be rolled back on its own: seeds and code move together.
