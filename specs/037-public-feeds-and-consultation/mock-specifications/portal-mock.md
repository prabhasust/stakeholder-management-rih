# Mock specification (D15) — portal mock (SYS-023)

**Folder**: `mocks/sys-023-consultation-portal/` (test code only; never deployed). **Mock version**: 1.0.0. **Copies**: SIM v1.5 §5.5 portal row, because no real portal is approved (SIM Q7); reviewed when one is. **Contract**: `contracts/consultation-portal-mock.openapi.yaml`. **Listener**: its own, plain HTTP on 127.0.0.1, port 3449 (setting `CONSULTATION_PORTAL_MOCK_PORT`; 0 in tests) (ADR-F037-01). **Status**: Proposal for G3.

Files: `server.ts` (`createConsultationPortalMock`: listener, token check, request log, status view), `routes.ts`, `state.ts`, `faults.ts`, `portal-engine-intake.ts`, `description.ts`.

## Token check

As the feeds mock (`findRunByCredential`, credentials issued on a run of seed `sys-023` only): no, unknown, expired or other-seed token → 401; persona not allowed → 403. The shared mock-control router is not changed.

## State per run

Built from seed `sys-023`: the seeded submissions with receipts, statuses and re-based `lodgedAt`, and the item held back for the engine. It also loads, through F-002's seed loader, the consultation identifiers and titles of seed `sys-013`, which are the consultations a lodging may name (no call to the feeds mock at run time). Lodgings made during the run are added to that run only. Reset returns to the seed.

## Business rules it applies

| Rule | Behaviour | Source |
|---|---|---|
| PP-01 | `getSubmissionReceipt` only for `MOCK-PORTAL-SERVICE-PERSONA`; any other persona of a `sys-023` run 403; any other token 401 | FR-023 |
| PP-02 | `lodgeSubmission` over HTTP only for a seeded hub user's token of the run. Every other persona (the CON-16 identity, `MOCK-TEST-PERSONA` and every other fixed persona, simulation-cast personas included) gets 403 `hub_identity_lodging_refused`, written to the request log | FR-006, FR-020, IT-127 |
| PP-03 | A lodging gets `receiptId` `RCPT-` + the first 8 upper-case hex characters of SHA-256(run id + lodging number), `lodgedAt` = simulated now, `status` `received`; it keeps the lodger's scope, General, the lodger as responsible person, and `MOCK-PORTAL-SERVICE-PERSONA` as its only viewer | FR-025, Q2 |
| PP-04 | Lodging at a closed consultation is recorded as `received` | edge case |
| PP-05 | A lodging for an unknown consultation → 404 | contract |
| PP-06 | The same `Idempotency-Key` twice in a run keeps one receipt and answers with it | duplicate mode, API-08, DEC-F037-07 |
| PP-07 | `setSubmissionStatus` and `GET /status` only with a `MOCK-TEST-PERSONA` token; status moves forward only (`received` → `under_review` → `closed`), else 409 | P-07 |
| PP-08 | Text must carry "SIMULATED DATA – NOT A REAL COMMUNICATION"; otherwise 400 | SIM-DAT-09 |
| PP-09 | A missing or non-UUID-v4 `x-request-id` or `Idempotency-Key`, or an undeclared query parameter or body field → 400 (after it is logged) | contract |

## Fault modes (implemented by this mock)

Not the shared helper. On `lodgeSubmission` and `getSubmissionReceipt`: `down` 503; `slow` 10,000 ms; `throttled` 429 `Retry-After: 2`; `bad_data` a success status whose JSON body is the `payload` string of `FAULT-SYS-023-MALFORMED` (a lodging is still recorded once); `duplicate` the lodging is delivered twice (PP-06) and a read answers once. `FAULT-SYS-023-DUPLICATE.duplicateOf` names the seeded submission it copies (`PACK-ITEM-740001`). Never on `setSubmissionStatus` or `/status`.

## Scenario engine intake

`user.action` with action `lodge-submission` for `SYS-023`. The step's `user` is a simulation-cast person, mapped to a seeded hub user:

| Simulation cast person | Seeded hub user |
|---|---|
| `sim.engager01@evo-sim.example` (`PERSON-002`, `MOCK-PERSON-002`) | the first seeded hub user, in the identity seed's order, whose only scope is Network and whose clearance is General: `0e5a1000-0000-5000-8000-716cdfc6d2b0` (**Observed** in `seeded-hub-users.json`, pack 2.19.0; checked again at T002 f) |

The event is accepted only when the address is in this table and the run's persona is the persona of that row. The lodging is then made as the mapped hub user under the rules PP-03 to PP-08, with the content of the step's `submission` item (`realInterfaceForm`). Anyone not in the table, including the hub's own identities and the fixed test personas, is refused with 422 `event_refused`. The reasons as built: `action-not-supported`, `person-not-mapped`, `persona-mismatch`, `item-not-in-seed`, `item-is-not-a-submission`, `item-already-served`, `item-already-played`, `marking-missing`, `unknown-consultation`, `item-missing`. A run whose mock is not running fails the intake with 500 (`target-error` for the engine). Each event, accepted or refused, is one entry of the log (path `intake:user.action`, origin `scenario_engine`, no receipt identifier).

The receipt is held in the engine's run, so CON-16 reads it with the credential the engine gives its service identity (ADR-F037-05, US3-6). A test gets the receipt identifier from the mock in process; it is not written to the engine's run log.

The sample names `PACK-ITEM-740003` (`servedFrom: engine`), an F-037 pack item in the `PACK-ITEM-7nnnnn` range (data-model §2), so the engine's merged contracts and run log accept it with no change (plan feedback 2, B5). A `submission` is recognised by its `itemId` in the run's seed; any other identifier, the cast's placeholder `PACK-ITEM-024` included, is refused with 422 `event_refused`.

## What it leaves out

Drafts and review comments (content type 13, OI-05), attachments, a consultations interface (Decision Q1), withdrawal.

## Request log and status view

As the feeds mock: its own per-run log with every parameter, header and body field name, persona, reply status and origin, no entry limit. **The receipt identifier is redacted**: the path is logged as `/gov/submissions/{receiptId}` and `/gov/submissions/{receiptId}/status` (DEC-F037-16). A full run shows no hub write: every accepted lodging has origin `seeded_user` or `scenario_engine` (T-LDG-03, SC-003).

## Sources used

See `plan.md` "Sources used".
