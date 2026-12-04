# Run book — F-013 record screens framework and the started system

**Ready for review.** For a developer or tester on a workstation, in simulated mode only. No tenant, no internet, no
deploy. Source: `specs/013-record-screens-framework/` (spec FR-001 to FR-007, FR-033; plan; `quickstart.md`) and the
code under `scripts/local-system/`. The steps are the ones TS-01 to TS-08 exercise.

## 1. Start everything

```sh
npm run start:local
```

One command starts every part built so far, in this order, each on loopback (127.0.0.1) only:

1. `mock-control` — the one mock-run manager every mock shares (`http://127.0.0.1:3000`)
2. `identity-mock` — the sign-in service stand-in (F-004)
3. `record-store` — the records mock (F-005)
4. `document-store` — the documents mock (F-007)
5. together: `direct-call-proxy`, `scenario-engine`, `ring-fence-probe`, and one `mock-SYS-…` part per seeded or
   seedless backend mock (F-043, F-003, F-008)
6. `backend` — the backend-for-frontend (F-004, F-006, F-008, F-010, F-013 doors)
7. `flows-mock` — the flows mock (F-012)
8. `background-service` — the background service, given a flows-mock run credential (F-012)
9. `web-app` — the web app (F-010 shell, F-013 building blocks and the simulated-only proving pages)

The command keeps running. Stop it with Ctrl+C; every part stops.

**Refused before anything starts:** a profile or connector mode `live` (for example `CON09_MODE=live`). The command
prints `Live mode is not allowed in a simulation environment. Nothing was started.` and exits 1.

The mock-control credential is written to `.sim-output/simulation-control-token` (file mode 0600). It is never printed.
It is a mock credential made fresh at each start; it opens nothing outside this computer.

## 2. Reading the result lines

Every line starts `local-start:`.

| Line | Meaning |
|---|---|
| `local-start: part=<name> url=<url> result=ready` | that part answered its readiness check |
| `local-start: ready-in-seconds=<n>` | every part is ready; `n` must be under 300 (NFR-INT-09) |
| `local-start: elapsed-seconds=<n>` | always the last line, on success and on failure |
| `local-start: part=<name> result=failure reason="<words>"` | that part did not start; every part already started is stopped, and the command exits 1 |
| `local-start: result=failure reason="The start took longer than 5 minutes."` | the whole start passed 300 s; everything is stopped |
| `local-start: refused reason="<words>"` | a mode or option was refused before any part started |

No line ever carries a credential, a `MOCK-TOKEN-` value or a bearer token (TS-01). If you see one, stop and report it
as a security defect.

## 3. The door inventory

```sh
npm test -- tests/system/door-inventory.test.ts
```

It starts its own system on free ports (it does not need `npm run start:local` running), calls every operation of every
contract the backend and the background service serve, and fails naming `METHOD path (operationId)` for any operation
that is unwired (404 on a declared path, 501, or 503 with no fault set). It also checks that no F-013 door accepts a
create, change or archive, and that no `/api/test/` path answers in the command's system (TS-05). The list of served
contracts, and of contracts left out with the reason, is `scripts/local-system/served-contracts.ts`.

### The access probe and the record doors (FR-005)

```sh
npm test -- tests/system/access-probe-records.test.ts
```

The record doors need a started backend, a token for each seeded user and the records each user may not open. The
shared test helper writes these into a plan file (`writeRecordDoorPlan()`, mode 0600, because it holds bearer tokens),
and the probe runs every record door from it: `npm run probe -- --profile test-only-target --record-doors <plan>`.
The result line then holds `recordDoors=pass` or `recordDoors=fail` and the record-door report path. Run without
`--record-doors`, or with a plan whose backend does not answer, the line says `recordDoors=not-tested` and
`result=incomplete`, and the command exits 1: an untested door is never reported as a pass.

## 4. Resetting the mocks

- **Simplest:** stop the command and start it again. Every start builds every mock from its seed, with a new
  mock-control credential and new cursor key (old list cursors stop working; the list goes back to page 1).
- **Without a restart** (the `default` run):

  ```sh
  curl -s -X POST -H "Authorization: Bearer $(cat .sim-output/simulation-control-token)" \
    -H "Content-Type: application/json" -d '{}' http://127.0.0.1:3000/v1/mock-runs/default/reset
  ```

  A reset clears that run's fault mode, rebuilds its state from its seed and empties its request log. The records mock
  has a run of its own, whose id and credential the command does not print (only the test helper holds them, as
  `records.runId` and `records.controlCredential`); to put the records back to the seed by hand, restart the command.
  Tests use the helper's `records.reset()` (`tests/helpers/started-system.ts`).
- **Fault modes** (`none`, `down`, `slow`, `throttled`, `bad_data`, `duplicate`) are set the same way with
  `PUT /v1/mock-runs/<runId>/fault` and `{"mode": "<mode>"}`.

## 5. When a part fails

1. Read the `part=<name> result=failure reason="…"` line: the reason is in plain words.
2. Common causes and what to do:
   - **A port is in use** — another start (or another program) holds it. Stop the other start; `lsof -i :<port>` shows
     who holds it.
   - **The identity seed is refused** (for example a pack version the directory review has not approved) — run
     `npm run generate`, then check that the generation has its directory review under
     `governance/approvals/004-sign-in-with-entra/` (a person records it; F-004 FR-033).
   - **The background service's liveness check did not answer 200** — re-run; if it repeats, run
     `npm test -- tests/integration/start-background.test.ts` for the detail.
   - **The start took longer than 5 minutes** — the computer is overloaded or short of disk space; check `df -h`, free
     space, and start again.
3. The command has already stopped every part. Nothing is left running.

## 6. Following one request through the logs (FR-033)

Every request from the web app carries an `X-Request-Id`. The same identifier is in:

1. the browser's request (developer tools, Network, the request's headers);
2. the backend's log lines (`requestId`), written to the command's output;
3. the record store connector's diagnostic line (`"source":"record-store-connector"`, `requestIdentifier`), with the
   operation, outcome, time taken and retry count;
4. the records mock's request log (`GET /v1/mock-runs/<runId>/status`, `requestLog[].requestIdentifier`).

To follow one request, copy the identifier from the browser and search the command's output for it. No log line holds
a search keyword, a masked value or an opinion field (TS-24); if you find one, report it as a defect.

## 7. Rollback

1. Revert the F-013 merge commits, with the CR-F013-01 (F-005 record store sort and search) and CR-F013-02 (F-006
   contract) commits among them.
2. Run `npm run generate` to rebuild pack 2.4.0 and its seeds.
3. There is no data migration, no cloud resource and no tenant change to undo.

If PROPOSAL CR-F013-04 (one comparison in `connectors/shared/retry.ts`) was accepted at G5, it goes with the revert; if
it was rejected, it was already removed.

Features built on the building blocks after F-013 must be reverted first.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/013-record-screens-framework/spec.md` | G2 approved, changed at plan (SCH list) | see the G5 pack |
| `scripts/local-system/system-definition.ts` | this branch | see the G5 pack |
| `scripts/local-system/start-system.ts` | this branch | see the G5 pack |
| `mocks/simulation-settings/sim-local.json` | this branch | see the G5 pack |
