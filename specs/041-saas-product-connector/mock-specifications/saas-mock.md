# Mock specification (D15): SaaS product mock

**Status**: Proposal for G3. **Code**: `mocks/saas-product/` (test-only; never deployed; never imported by product code). **Address**: `https://127.0.0.1:3448` (DEC-F041-14), TLS ≥ 1.2, `.local/tls` certificate. **Version**: `saas-mock 1.0.0`, stated in its description. Copies a **generic stand-in interface, no named product** (SIM A7, SIM §13). Uses F-002's run manager, fault modes, request log, status view, seed loader and control server. **Source**: FR-019, FR-020; SIM §5.9, SIM-MCK-01 to SIM-MCK-18.

## Rules

| ID | Rule |
|---|---|
| SM-01 | Serves `GET /saas/records` and `POST /saas/records` exactly as `contracts/saas-product.openapi.yaml`; validates its own replies against it |
| SM-02 | Requires the made-up key in `X-Api-Key`; refuses any other credential (`Authorization` header, the probe identity's credential, a wrong key) with `401`; never issues a credential |
| SM-03 | Keeps state for the run; starts from `sys-017.json`; reset returns to the seed; refuses a seed from another pack version |
| SM-04 | **Q8** (accepted), reads: returns only items whose `scope` is in its start setting `serviceIdentityScopes` (default `["network"]`), not in its start setting `ringFencedScopes` (default `["retail-facing"]`, the mock's own copy: the seed holds no such list; the seed folder is a start setting too), whose `sensitivity` is not `restricted` and whose `dataClass` is not `restricted` or `opinion`. **Filter plants are never loaded as product records** (the two opinion plants are `general` sensitivity in `network` scope, so the class rule is what keeps them out): the mock keeps only their titles, for SM-05. A change read never returns opinion content |
| SM-05 | **Q8** (accepted), offers: refuses `403` an offer whose `subject` equals the title of a seeded filter plant or ring-fenced item (DEC-F041-13) |
| SM-06 | **Received-fields record**: every call, including refused ones, is recorded with its method, path, request id, header names (no key value), every query name and value, and every body field name and value; a body that is too large or is not a JSON object is kept as text (a body over 256 KiB is recorded without its content); readable by tests through the control interface; reset with the run (SIM-MCK-10) |
| SM-07 | `Idempotency-Key`: a repeat returns `200` with the first `id` and creates nothing |
| SM-08 | Five fault modes (F-002): `down` (503 / refused), `slow` (10 s), `throttled` (429, `Retry-After: 1`), `bad_data` (the malformed fixture), `duplicate` (the duplicate fixture in a change read) |
| SM-09 | **Webhook sender** (control action `deliver`): sends a seeded event (without the seed's "SIMULATED DATA" marker, which the contract does not allow) to the configured hub address, signed with the simulation secret using its own HMAC code; variants `signed`, `repeat`, `unsigned`, `wrong_signature`, `late` (t − 301 s), `out_of_order` (sends a pair newer-first) |

## Controls

Reset, fault mode and status go through the shared mock control server, as for every mock. The received-fields record, the status view and the `deliver` action are also there, inside any `sys-017` run: `GET /v1/mock-runs/{runId}/saas/received-fields`, `GET …/saas/status-view`, `POST …/saas/deliver` with `{ "variant", "eventId" }`. Tests may call the same controls in process.

## What it leaves out (stated in its description)

A real product's authentication flow, rate limits, error bodies, field set, webhook retries and signature scheme; deletes and other writes; returning an offered record in a change read (a record needs a contact reference, which the hub never sends); judging the scope of an offered record that matches no seeded item (the hub sends no scope).

## Status view

Counts of records, offers received, refused calls and webhook deliveries sent; no field values.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `data/synthetic/seeds/sys-017.json` | Pack 2.10.0 | `5ec1783ee74e` |
