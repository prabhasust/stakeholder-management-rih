# Run book: F-005 record store connector, records mock and canonical model

**Status**: Draft for the code gate. Every command below is marked **Run** (seen to work in this session) or **Not run**.
Simulated mode only: no tenant, no network beyond this computer, no real data (FR-005, FR-033, SIM-MCK-14).

## Start the mocks

| Step | Command | Result |
|---|---|---|
| Smoke start of the other mocks | `npm run start:local -- --smoke` | **Run**: `smoke seeds=24 ... result=success` |
| Start every mock, the records mock included, until stopped | `npm run start:local` | **Not run** as a long process. `tests/integration/records-mock-start.test.ts` starts it from a cold process and **Run** passed; the records mock listens on `https://127.0.0.1:3443` (set `CON08_SIMULATED_URL` to change it) |

## Regenerate the pack and the seeds

| Step | Command | Result |
|---|---|---|
| Generate pack 2.2.0 and all seeds | `npm run generate` | **Run** earlier in this session; it rewrote `pack.json`, `canonical-hashes.json`, `answer-key/writing-audit.json` and `seeds/sys-006.json` |
| Check the pack against the catalogue | `npm run validate` | **Run**: `Pack validation passed; showcase remains pending` |

If the records mock refuses to start because its seed was built from another pack version (SYN-SEED-04), run `npm run generate` again and start it again.

## Read the records mock's state

The records mock shares the F-002 run manager. Its request log and fault mode are read through the mock-control status view of the run (`MockRunManager.status(runId)`): the log holds, for each request, the request identifier, the field names received, the data classes and the outcome. It holds no value, no record id and no token. **Run**: `tests/integration/record-store-request-id.test.ts` reads it.

Fault modes are set on the run (`setFault(runId, mode)`): `down`, `slow`, `throttled`, `bad_data`, `duplicate`, `none`. **Run**: `tests/integration/record-store-fault-*.test.ts`.

## Roll back

Revert the feature's merge commit. One revert restores pack 1.0.0, its 24 seeds and removes the connector, the mock, the canonical model and the gateway together. **Not run** (no merge exists yet). No tenant, store or cloud resource is touched, so nothing else needs undoing.

## Settings (CON08_*)

| Setting | Meaning |
|---|---|
| `CON08_MODE` | `simulated` (default) or `sandbox`. `live` is refused in every environment of this product |
| `CON08_SIMULATED_URL`, `CON08_SIMULATED_CA_PATH` | The records mock and its throw-away certificate |
| `CON08_SANDBOX_URL` | Set by a person in the UST simulation tenant; no default |
| `CON08_REQUEST_LIMIT_PER_SECOND` | Required in sandbox mode; its product value is F-036's |
| `CON08_PROCESSING_LOCATION` | Must be `Australia`; anything else stops the factory |

## When the store is down

`health()` returns `unavailable`. Diagnostics show `unavailable` or `timeout` outcomes, and after 5 failed calls the circuit stays open for 30 seconds. Nothing is queued or copied; the user saves again. Monitoring and alerts are F-011's.
