# Mock service specification — Teams mock — `mocks/teams/SPEC.md`

**Ready for review (G3).** D15 template 2.7.0. `mocks/teams/SPEC.md` points here. Source: FR-030 to FR-032, FR-044;
SIM v1.5 §5.16 Teams row, SIM-MCK-01 to SIM-MCK-18, SIM-M365-01 to 05; research R-08, R-10; contract
`contracts/teams-activity-graph.openapi.yaml`.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Teams mock (`mocks/teams/`), HTTPS on 127.0.0.1:3458 |
| Stands in for (catalogue ID) | `SYS-003` |
| Serves connector | `CON-04` |
| Wave | 1 |
| Version of this mock | 1.0.0 |
| Version or date of the real interface it copies | Microsoft Graph v1.0 `sendActivityNotification` [Confirm] |

It replaces the generic `mock-SYS-003` readiness part in `scripts/local-system/system-definition.ts` (ADR-F032-05) and
is built on F-002's `MockRunManager`, request log, fault modes, status view and seed loader.

## 2. Operations offered

| Operation | Real address and method it copies | Notes |
|---|---|---|
| `sendActivityNotification` | `POST /v1.0/users/{userId}/teamwork/sendActivityNotification` | 204; body validated against the contract |
| Control (F-002): run, reset, fault mode, request log, status | mock control conventions | not Teams addresses; test only |
| `teams.meeting` engine intake | none (F-043 intake registry) | holds a meeting with transcript; no connector route serves it |

Contract file (the same one the connector's contract tests read): `specs/032-notifications/contracts/teams-activity-graph.openapi.yaml`.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Activity notifications already sent (per recipient) | content type 28 | seed state |
| Meetings with transcripts (at or below `general`) | content types 5, 6 | seed state |
| Tenant users (seeded hub users) and guests | seeded hub users file | seed state |
| Access plant(s), fault fixtures (duplicate, malformed) | SYN §9.6 | seed state |
| Messages received in this run, request log | the run | empty |

Seed: `data/synthetic/seeds/sys-003.json` (profile `contracts/teams-seed.schema.json`), dates re-based from T at start
(SYN-SEED-03).

## 4. Access copy

| Rule copied | How |
|---|---|
| TM-01 Only mock tokens of kind `service` | Unknown or real token → 401 `InvalidAuthenticationToken`; mock token of another kind → 403 `Forbidden` |
| TM-02 A notification is seen only by its recipient | Held under the recipient; the request log and any per-user view show a message only for its recipient |
| TM-03 Recipient must be a tenant user | Not a seeded tenant user → 404 `NotFound`; a seeded guest → 403 `Forbidden` |
| TM-04 Throttling on its own | Above 30 requests per 1,000 ms → 429 `TooManyRequests`, `Retry-After: 1` (P-03; reason: the value F-017 chose for the Outlook mocks, DEC-F017-06, so one simulated Graph limit is used; SIM v1.5 gives no Teams value). A mock setting |
| TM-05 No de-duplication | A repeat is a second message; duplicate mode delivers or holds two copies |
| TM-06 Seed version | A seed whose `packVersion` differs from the pack refuses to load; reset returns the seed state |
| TM-07 `teams.meeting` intake | Holds a meeting and transcript hosted by the government or client side as the step says; content at or below `general`; served to no connector route |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 `ServiceUnavailable` on every call |
| Slow | Replies after 10 seconds |
| Throttled | 429 `TooManyRequests` with `Retry-After` |
| Bad data | 204 replaced by a 200 with a body that fails the contract |
| Duplicate | Holds two copies of the message and logs both; never removes one |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| Post a message to a channel or chat | Release 2; no carrier (OI-F032-R2CARRIERS) | n/a until Release 2 |
| Signal that a meeting ended | Release 2 (OI-F032-R2CARRIERS) | n/a |
| Return a transcript | Release 2 (FS-R2-08, OI-F032-R2CARRIERS) | n/a |
| Read chat | Release 2 (OI-F032-R2CARRIERS) | n/a |
| Tab sign-in context | F-018 (FS-CAP-08) | F-018 |
| Real permission and consent checks | The mock checks token kind only | Person, sandbox (OI-01) |
| Real throttling numbers and Retry-After values | TM-04 is a proposal | Person, sandbox; F-036 |
| Teams app installation needed for the activity type | Real sends can fail without it | Person, sandbox |

## 7. Safety checks

- [ ] Holds synthetic data only
- [ ] Accepts mock tokens only; refuses a real token
- [ ] Lives under `mocks/`; no product code imports it; not in any deployable package
- [ ] Starts with the other mocks from one command, with no tenant and no internet
- [ ] Carries the "SIMULATED DATA" marker on anything it returns for display

Status view (P-04): counts of messages received, faults served and resets; never message text or a recipient.

## 8. Tests

| Test | Result |
|---|---|
| T-MCK-01 starts with `npm run start:local`, ready within five minutes, no network (Story 8 sc. 1) | not run |
| T-MCK-02 addresses, field names, error format from the contract (sc. 2) | not run |
| T-MCK-03 self-throttle 429 with Retry-After (sc. 3) | not run |
| T-MCK-04 seed built by script, pack version, simulated marker, access fields (sc. 4) | not run |
| T-MCK-05 refuses a seed of another pack version (sc. 5) | not run |
| T-MCK-06 every seed item is in the pack, except the two fixtures; type 5/6 above general counted (sc. 6) | not run |
| T-MCK-07 offsets re-based at start (sc. 7) | not run |
| T-MCK-08 seed counts at least the Story 8 sc. 8 minimums, from the answer key | not run |
| T-MCK-09 access plants: no message holds a plant value; in-hub entry only for the permitted viewer (sc. 9) | not run |
| T-MCK-10 every seed item at or below `general` (sc. 10) | not run |
| T-MCK-11 real-interface form equals seed form; build twice identical (sc. 11) | not run |
| T-MCK-12 safety scan: simulation domains, no identifiers, no names, marker (sc. 12) | not run |
| T-MCK-13 reset returns seed state (sc. 13) | not run |
| T-MCK-14 description lists version, copied interface, rules and left-out items (sc. 14) | not run |
| T-MCK-15 a real token is refused (sc. 15) | not run |
| T-MCK-16 not in the client deployment inventory; separate folders (sc. 16) | not run |
| T-MCK-17 status view has no text or recipient (sc. 17) | not run |
| T-MCK-18 pack 2.35.0 in every seed; every mock starts from its re-derived seed (sc. 18) | not run |
| T-MCK-19 sample `teams.meeting` scenario played; transcript at or below general (sc. 19) | not run |
| T-MCK-20 duplicate mode holds two copies; removes none (sc. 20) | not run |
| Same contract tests in sandbox (run by a person) | not run |

## Sources used

As `plan.md` "Sources used".
