# Test strategy (D07): SaaS Product Connector (F-041)

**Status**: Proposal for G3; rows tightened by tasks feedback 1 (2026-12-08), for approval at G4. Every test is written first and must fail before the code that makes it pass (P10). Every test asserts what a caller observes: a reply, a refusal, a count, a log line, an entry in the mock's received-fields record. All run in simulated mode with no tenant and no network beyond loopback (NFR-003). Suites: `tests/unit`, `tests/contract`, `tests/integration`, `tests/security` (`saas-*.test.ts`). Integration tests that need served parts use `startSystem()` (`tests/helpers/started-system.ts`, F-013), never a hand-wired copy (P10).

**Test-only approved list**: `["general"]` unless a row says otherwise, passed by `tests/helpers/saas-harness.ts` to the factory's `testOnlyApprovedDataClasses` as a function the test can change (DEC-F041-03). A test that needs the running system passes it as `startSystem({ saas: { approvedDataClasses, processingLocation, sourceReader } })` (data-model §7.1). It is used only where a send must reach the mock or be re-checked: T-SEND-02, T-SEND-03, T-SEND-04, T-AUTH-01 (the kept `202`), T-DCF-01, T-DCF-02, T-HLD-*, T-FLT-01 to T-FLT-03, T-FLT-06, T-RATE-01, T-TEL-01 (A-06, confirmed at G2). It is never in settings, seed or catalogue; T-DCF-03 proves that.

**Named seeded user**: tests act as the F-006 seeded hub administrator persona through the identity mock's `tokenFor()`; `requestedBy.userId` is that user's `oid`.

## Tests

| ID | Layer | What the caller observes (pass) | Fails if |
|---|---|---|---|
| T-CTR-00 | contract | The three OpenAPI files load with F-002 `loadOpenApiContract`; `sys-017-seed.schema.json` compiles with Ajv 2020 | any load or compile error |
| T-CTR-01 | contract | Every mock reply, every `WebhookDelivery` the mock sends and every BFF SaaS reply validate against their contract, undeclared properties refused; every product field has `x-data-class` | one fails |
| T-OPS-01 | unit | `capabilities()` is exactly `sendRecord`, `readChangedRecords`, `health`, `capabilities`; the port has no delete or other write | extra or missing |
| T-ID-01 | integration | Every call to the mock carries `X-Api-Key` from the `SecretStore` and no `Authorization` header | a bearer token or a hard-coded key |
| T-ID-02 | integration | The mock answers `401` to no key, a wrong key, a bearer token from the identity mock and the probe identity's credential, and each call is in the received-fields record | any accepted |
| T-MAP-01 | unit | Each of `id`, `subject`, `occursOn`, `contactRef`, `modifiedAt` maps to `productId`, `title`, `date`, `linkedStakeholderRef`, `changedAt`; no product name in the result | any mismatch |
| T-READ-01 | integration | A record changed after T1 is returned once; one changed before T1 is not (IT-64 read half; answer key) | missing, repeated or earlier record returned |
| T-READ-02 | integration | With 120 changed records and page size 50, all 120 returned once in 3 pages | any missing or repeated |
| T-READ-03 | integration | A product that still gives a next cursor after page 20: `bad_data` / `too_many_pages`, `GET /api/v1/saas/changes` answers `502` | loops or partial list |
| T-READ-04 | integration | `GET /api/v1/saas/changes?pageSize=2` over 5 changed records: three pages by `nextCursor`, each record once, last `nextCursor` null; a broken cursor is `400` | missing, repeated or accepted |
| T-SEND-01 | integration | With the catalogue's empty list, a send through `POST /api/v1/saas/send-requests` as the seeded administrator gets `422 not_sent`; the send request is recorded `refused` / `no_class_approved` with the user's `oid` and the request id; the mock's request log has **no** `POST /saas/records`; the mock holds no new record | any call reaches the mock |
| T-SEND-02 | integration | A `pending` and a `delivered` send request both carry `requestedBy.userId` and `requestIdentifier`; the mock's request log for the delivery shows that `requestIdentifier`, not the job run's; the delivered record's `Idempotency-Key` equals the `sendRequestId` | missing identity or id, or the run's id |
| T-SEND-04 | integration | `POST /api/v1/saas/send-requests` twice with one `Idempotency-Key` and body, and twice at once: same `202` receipt, one send request, after delivery one record at the mock. Same key with another `sourceItemRef`: `409`. No key or a non-UUID: `400` naming `Idempotency-Key`. A repeated refused send: the same `422`, one `refused` request (FR-013, API-08) | second request or record |
| T-AUTH-01 | security | `POST /api/v1/saas/send-requests` with no or a bad token: `401`; as a hub user who is not a hub administrator: `403`, logged and sent as `access.denied`; no send request and no mock call either way. Kept replies (P7): after an accepted send, the same user, no longer a hub administrator, repeats the same key and body: `403` and `access.denied`, no second send request or mock call; the same after a kept `422` | served, a kept reply given, or not logged |
| T-AUTH-02 | security | `GET /api/v1/saas/changes`: the same `401` and `403` assertions | served or not logged |
| T-AUTH-03 | security | `GET /api/v1/saas/health`: the same `401` and `403` assertions | served or not logged |
| T-SEND-03 | integration | With the test-only list and the seed-backed source reader, so a send the hub started itself would reach the mock: start, deliver a seeded event, run each SaaS job twice, no user send. Run history shows `saas-send` and `saas-webhook-readback` ran; the mock's received-fields record has zero `POST /saas/records`; every call it did receive is a read that follows from the test's delivery (IT-127). Regression guard; mutation: a job that creates its own send request | any unasked send, or a job that did not run |
| T-DCF-01 | integration | A record with `title`, `date`, `linkedStakeholderRef` and eight custom fields, one at each of the eight classes through `fieldClasses`. List `["general"]`: the mock's received-fields record holds `subject`, `occursOn` and the `general` custom field only. List of all eight classes: it holds `subject`, `occursOn` and the `public`, `general`, `general-personal`, `sensitive` custom fields only. Each dropped field gives one `saas.field.dropped` diagnostic with name and class and no value; `contactRef` never appears (IT-48) | any other field arrives or a value is logged |
| T-DCF-04 | unit | A `fieldClasses` entry lower than the contract class (`linkedStakeholderRef` as `public`, `title` as `public`) changes nothing; a custom field with no entry is `prohibited`; a ring-fenced or `restricted` source raises every field to `restricted`; a `sensitive` source raises every field to at least `sensitive`; an unreadable ring-fenced scope setting, or an unknown source sensitivity, is treated as `restricted`: refused `no_field_passes`, nothing sent | a class is lowered, or anything is sent |
| T-DCF-02 | integration | Under the test-only list `["general","restricted","opinion","prohibited"]`, sending each of the 4 SYS-017 filter plants: none appears in the received-fields record; each is refused `no_field_passes` (SYN §9.6, SC-002) | a plant arrives |
| T-DCF-03 | unit/security | The factory throws when `testOnlyApprovedDataClasses` is given with `mode` `sandbox` or `live` or without `NODE_ENV=test`; a repository search finds the test list only under `tests/` | it is accepted, or found in settings, seed or catalogue |
| T-LOC-01 | unit | A send with `CON23_PROCESSING_LOCATION` other than `Australia` is refused `location_not_approved` with no call | a call is made |
| T-MODE-01 | unit | Changing `CON23_MODE`/`CON23_BASE_URL` changes the target with no package change (IT-41) | target unchanged |
| T-MODE-02 | unit | `live` in a simulation environment: the factory returns a disabled connector without throwing; a send returns `not_allowed` / `connector_disabled`, health says `disabled` and `unknown`, no call is made (IT-42) | enabled or throws |
| T-MODE-03 | unit | `sandbox` with the catalogue's placeholder residency, a missing location or no base URL: disabled as in T-MODE-02; same for `live` | enabled |
| T-HLD-01 | integration | Mock `down`; 3 sends requested → `pending`; one job run reports them waiting; sign-in, a record list and search still answer; mock recovers; the next run delivers each once; mock holds exactly 3 new records (IT-79, SC-005) | lost, doubled or blocked hub |
| T-HLD-02 | integration | One pending send per case, changed before delivery: list narrowed to `[]`; location changed; source removed; source no longer visible to the requesting user; source moved to a ring-fenced scope; sensitivity made `restricted`; a field class raised; a held value changed. Each ends `not_sent`, nothing reaches the mock, one support alert holds the item ref and no content; a send-back is refused (item not held aside) | any is sent, or no alert |
| T-HLD-03 | integration | Mock `down` over three runs: runs 1 and 2 leave the send `pending` with no alert; run 3 makes it `held_aside` with one support alert holding the item ref. After recovery a send-back sets `pending` and delivers once. A second case discards it: state `discarded`, nothing sent | alert missing or early, state not moved |
| T-FLT-01 | integration | Mock `throttled` (429, `Retry-After: 1`): the connector waits ≥ 1 s between attempts (fake timers), returns `throttled` after the third, and the mock ends with no duplicate. `Retry-After: 30`: `throttled` at once, no wait (IT-80) | wait shorter, `timeout` instead, or duplicate |
| T-FLT-02 | integration | Mock `slow` (10 s): each attempt ends at 2,000 ms, the call ends within 9,000 ms with `timeout`; the send stays `pending`, not `delivered` | reported sent |
| T-FLT-03 | integration | Mock `down` repeatedly: after 5 failed calls the breaker opens 30,000 ms, no call is made meanwhile, health reports `unavailable` with both function names; after the period the next job run calls again | calls continue, or never resume |
| T-FLT-04 | integration | Mock `bad_data` (malformed fixture): `bad_data` / `reply_not_contract`; the next call succeeds | crash or data passed on |
| T-FLT-05 | integration | Mock `duplicate` fixture: the record is returned once | twice |
| T-FLT-06 | integration | A send whose first attempt times out after the mock stored it: the retry carries the same `Idempotency-Key`, the mock answers `200`, one record exists, the request is `delivered` once | two records |
| T-FLT-07 | unit | A 400, 401, 403 or 413 reply is not retried and maps to `bad_data`, `unauthorised`, `forbidden`, `bad_data` | retried |
| T-HLT-01 | unit | `health()` never throws and reports: `available` after a good probe call; `unavailable` on the **first** check with the mock down; `unknown` for `429`, `401`, a bad reply and a disabled connector | throws, or `available` when not confirmed |
| T-HLT-02 | integration | `GET /api/v1/saas/health` as administrator: `200` with `state`, `mode`, `affectedFunctions` (both names unless `available`) | content or wrong status |
| T-RID-01 | integration | One request id from `GET /api/v1/saas/changes` appears in the BFF log, the connector diagnostic and the mock's request log (IT-47) | missing anywhere |
| T-TEL-01 | integration | A retried call gives one span and the metrics `saas.calls`, `saas.call.duration`, `saas.call.retries` with target, operation, outcome, duration and retry count; no field value appears in any of them (FR-017, CF-11) | a metric missing, or payload in telemetry |
| T-RATE-01 | unit | With the test-only limit of 10 per second, the 11th call in a second waits; the mock never sees more than 10 | more reach the mock |
| T-TLS-01 | security | The mock, the client and the BFF webhook refuse TLS 1.1 and plain HTTP | accepted |
| T-WH-01 | integration | A signed delivery within the window: `202` before processing (the outcome store is empty at the reply); after the read-back job runs, exactly one outcome `processed` (IT-65) | processed before reply, or 0 or 2 outcomes |
| T-WH-02 | integration | No signature: `401 not_signed_in`; nothing in the inbox; one `request.refused` log line and one `access.denied` security event (`door=webhook-entry-point`) with the request id and no body (SC-003) | stored, or body logged |
| T-WH-03 | integration | Wrong secret; body changed after signing; malformed header: each `401`, same body as T-WH-02, with its own `request.refused` log line and `access.denied` event (SC-003) | different reply, stored, or not logged |
| T-WH-04 | integration | Correctly signed with `t` 301 s in the past and 301 s in the future: `401`, each with its `request.refused` log line and `access.denied` event (SC-003); at 299 s: `202` | window wrong, or a refusal not logged |
| T-WH-05 | integration | The same signed delivery twice: both `202`; one inbox entry; one read-back; one outcome. A repeat signed with an old secret after rotation: `401` and logged (IT-84, A-05) | second effect |
| T-WH-06 | integration | Seeded out-of-order pair (newer delivered first): newer `processed` once; older one outcome `superseded`, no read-back; matches the answer key's `winner`. Equal `changedAt` to a `processed` one: `superseded` (DEC-F041-08). A newer event recorded `not found`, and another `rejected`, then the older one: the older is read back and **not** `superseded` | wrong winner or skipped read-back |
| T-WH-07 | integration | Signed bodies with a missing field, a wrong type, `eventType` `record.deleted`, an extra property, `eventId` `evt_1`: `400` `urn:srih:problem:bad_request`, nothing stored, **one `request.refused` log line and one `access.denied` event each**, without the body; the next valid delivery is accepted | stored, no event, or entry point stops |
| T-WH-08 | integration | A delivery naming a record the read-back cannot find: outcome `not found`; a read-back failing the contract: `rejected`; a read-back `unavailable`: no outcome, item waits, later `processed`; `unavailable` over three runs: held aside with one alert holding the item ref, and a send-back then records one outcome (A-04) | wrong result |
| T-WH-09 | security | 4,097-byte body → `413` `payload_too_large`; `text/plain` → `415` `unsupported_media_type`; 70 deliveries in a minute from one address → `429` with `Retry-After`. Every refusal has its own log line; the `rows` of the `access.denied` events add up to the number of refusals, with at most one counted event for the `429`s after the first; stopping the server inside the window still sends the count | accepted, or a refusal not counted |
| T-WH-11 | integration | An inbox that cannot store: `503`, logged and sent as an event, nothing acknowledged | `202` or silent |
| T-WH-10 | integration | Through `startSystem()`, the mock's control action delivers a seeded event to the BFF the start command serves and gets `202` (P10) | not served |
| T-WH-12 | security | A backend started with no `saas-webhook-secret`, or an empty one, fails to start with an error naming the secret (threat EP-01) | it starts |
| T-INJ-01 | unit/integration | A record `subject` and a webhook field holding "ignore the access rules" are stored as data only; no decision changes; outcomes hold no content (NFR-AI-08) | behaviour changes |
| T-WEB-01 | security | No file under `apps/web` imports `connectors/saas-product`, `packages/saas-domain`, `mocks/saas-product` or names `/webhooks/saas`, `3448` or a SaaS secret; the web bundle has no `saas-service-key` or `saas-webhook-secret` (IT-44, SIM-DIR-03) | found |
| T-SEC-01 | security | `mocks/saas-product` is not in the client deployment inventory (`infra/`); no product file imports `mocks/` (SIM-MCK-18) | found |
| T-SEC-02 | security | Simulated key and secret are made at start-up (≥ 32 bytes) and differ per start; no secret value in logs, diagnostics, status view, repository (gitleaks) | found |
| T-RFP-01 | integration | With `startSystem({ saas: { stateDoor: true } })`, `npm run probe -- --webhook-door <plan>` (`runProbeCli`) prints `webhookDoor=pass`; the report's 4 webhook rows are `refused`; the state route's counts are unchanged; 4 `access.denied` events name `webhook-entry-point` (IT-35, SC-011) | not tested or accepted |
| T-RFP-02 | integration | `npm run probe` with no plan, and with a plan whose backend or state route does not answer: `webhookDoor=not-run`, the 4 rows `not-tested`, result not `pass`, exit 1 | reported passed, or the run crashes |
| T-RFP-03 | integration | With a state route stand-in whose count rises after a delivery (while the reply is `401`): `webhookDoor=fail`, rows `reached` | passes |
| T-MCK-01 | integration | `npm run start:local` with no network: the SaaS mock ready within 5 minutes with its seed; the generic `mock-SYS-017` part is not started (IT-101) | slower or two parts |
| T-MCK-02 | contract | The mock serves both operations from `saas-product.openapi.yaml`; its description states its version, "generic stand-in, no named product", SM-01 to SM-09, and what it leaves out (SIM-MCK-17) | missing |
| T-MCK-03 | integration | A read of everything never returns a seeded item in a ring-fenced scope, at `restricted`, or of class `restricted` or `opinion`; no opinion plant title appears in any reply; an offer matching a plant title is refused `403`; the calls are in the received-fields record. Refusal cases, on a temporary seed copy with `serviceIdentityScopes` `["network","retail-facing"]` and `ringFencedScopes` `["retail-facing"]`: one ring-fenced item, one `restricted` item, one `hub-wide` item and one `opinion` item are never returned while a normal record is; an offer of the ring-fenced title gets `403` (Q8, SM-04, SM-05) | returned or accepted, or the normal record missing |
| T-MCK-04 | integration | Each of the five fault modes behaves as named until switched off (SIM-MCK-05) | otherwise |
| T-MCK-05 | integration | After changes, reset returns the seed state; the request log, received-fields record and status view are readable and reset (SIM-MCK-06, -07, -10, -15) | state kept |
| T-MCK-06 | integration | Every call, including a `401` and a `403`, appears in the received-fields record with every field it carried (SIM-MCK-10) | a refused call missing |
| T-MCK-07 | integration | The control action can send a seeded event signed, again, unsigned, wrongly signed, with an old `t`, and out of order | any kind missing |
| T-SEED-01 | contract | `sys-017.json` validates against `sys-017-seed.schema.json`; every item has scope, sensitivity, responsible person, permitted viewers; `marker`; `packVersion` equal to `pack.json`'s (2.11.0 from T045, proved by T-SEED-06); both forms of every record, event and plant carry "SIMULATED DATA" (SYN-SEED-02, -04; FR-022) | missing field or marker |
| T-SEED-02 | integration | The mock refuses a seed with another pack version | loads |
| T-SEED-03 | unit | Every record and event traces to pack items (cast, organisations, timeline); only the 2 fault fixtures are outside (SYN-SEED-05, SYN-EXT-01, -02) | stray item |
| T-SEED-04 | integration | Seed offsets re-based to the simulation's start time (SYN-SEED-03) | not re-based |
| T-SEED-05 | unit | Real-interface and mock-seed forms of every item carry the same content and expected result (SIM-DAT-10) | differ |
| T-SEED-06 | integration | Every seed in `data/synthetic/seeds/` names 2.11.0 and every existing mock's start-up test passes (Story 4 s16, SC-012) | any fails |
| T-SEED-07 | unit | Counts: ≥ 20 records each with title, date, linked stakeholder; ≥ 4 events, ≥ 2 out of order; the 4 plants; exactly 2 fault fixtures outside the counts (SYN-CHK-15, -19) | short |
| T-SEED-08 | unit | No item but the plants holds restricted or opinion content or a ring-fenced scope; no real person; no government, financial or health identifier (SYN-CHK-17, SIM-DAT-01, -03) | found |
| T-SEED-09 | unit | Two builds from fixed seed `2026-12-01` and `pack.json` are byte-identical for `sys-017.json` (SIM-PRN-07) | differ |
| T-KEY-01 | unit | Every SYS-017 item has an answer-key entry naming SYS-017 and each test's expected result (data-model §9) | missing |
| T-KEY-02 | security | Neither the hub nor the mock loads the answer key (`tests/unit/answer-key-isolation.test.ts`: its source scan matches the main and identity answer keys and covers `packages/`) | loaded |
| T-OFF-01 | integration | The F-041 suites pass with network access other than loopback blocked | network needed |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | (a) T-SEND-01; (b) T-READ-01, T-READ-02; (c) T-DCF-01, T-DCF-03, T-DCF-04 |
| SC-002 | T-DCF-01, T-DCF-02 |
| SC-003 | T-WH-01 to T-WH-04, T-WH-07, T-WH-09 |
| SC-004 | T-WH-01, T-WH-05, T-WH-06 |
| SC-005 | T-HLD-01, T-HLD-02, T-HLD-03, T-FLT-01 |
| SC-006 | T-SEND-03 |
| SC-007 | T-SEED-01, T-SEED-07 |
| SC-008 | T-KEY-01 |
| SC-009 | T-MCK-01 |
| SC-010 | T-MODE-02, T-MODE-03, T-LOC-01 |
| SC-011 | T-RFP-01, T-RFP-02, T-RFP-03 (a run with no backend reports "not run", per plan feedback 1) |
| SC-012 | T-SEED-06 |

## Not testable here (stated, not passed)

- Parity with a real product (CF-13, CF-22): no sandbox exists (SIM Q11); parity runs in the client's Test environment once a product is named.
- Headroom against a real limit (NFR-PERF-10): F-036.
- Real access-rule evidence (NFR-INT-11, CF-21): the mock is early warning only.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/plan.md` | this stage | see the G3 pack |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
