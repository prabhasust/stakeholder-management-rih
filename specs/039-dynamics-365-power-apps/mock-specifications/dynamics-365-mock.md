# Mock service specification (D15) — Dynamics 365 mock

**Ready for review.** Proposal for G3, 2026-12-18. `mocks/dynamics-365/SPEC.md` will point here.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Dynamics 365 mock (`mocks/dynamics-365/`, part `dynamics-365-mock`, HTTPS `127.0.0.1:3464`) |
| Stands in for | `SYS-015` |
| Serves connector | `CON-19` |
| Wave | 3 |
| Version of this mock | 1.0.0 |
| Real interface it copies | Dataverse Web API v9.2 for Dynamics 365 Customer Engagement apps [Confirm version at the first sandbox run] |

## 2. Operations offered

| Operation | Real address and method | Notes |
|---|---|---|
| `listAccounts` | `GET /api/data/v9.2/accounts` | `$select` must equal the contract's; paging DYN-04 |
| `readAccount` | `GET /api/data/v9.2/accounts({id})` | hidden and missing both 404 |
| `listContacts` | `GET /api/data/v9.2/contacts` | as above |
| `readContact` | `GET /api/data/v9.2/contacts({id})` | as above |

Contract file: `specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml`. OData parsing reuses `mocks/record-store/odata-query.ts`; error bodies reuse `mocks/record-store/reply.ts`.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| 10 accounts, 40 contacts, 2 fault fixtures | `data/synthetic/seeds/sys-015.json` (kinds `dynamics-account`, `dynamics-contact`) | the seed, dates re-based to T |
| Request log (DYN-06) | — | empty |

A seed from another pack version is refused and the mock does not serve (F-002 `loadMockSeed`).

## 4. Access copy

| Rule copied | How |
|---|---|
| Only the user's own token works | DYN-01: the identity mock's user token (`idtyp` user), verified with the run's keys (`verifyMockToken`). An app token, a missing token or a foreign token gives 401 |
| A user sees only records Dynamics 365 would show them | DYN-02: the item's `seedViewers` (the seed's own list of seeded users; `permittedViewers` holds the pack item's two personas) must hold the caller's `oid`. Otherwise it is left out of lists, and a read gives 404 |
| Missing or unreadable sensitivity | The item is treated as the most restrictive level (P7) and only its responsible person sees it. The seed check also fails (T-SEED-02) |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 with an OData error |
| Slow | Reply after 10 s |
| Throttled | 429 with `Retry-After: 1` and the OData error |
| Bad data | 200 with the malformed fixture's body (not valid JSON) |
| Duplicate | The duplicate fixture's item appears on two pages |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| Security roles, business units, teams, sharing, field-level security | The real access decision | T-SBX-01 (a person) |
| `$filter`, `$orderby`, `$expand`, `$count`, FetchXML, change tracking | Not used by CON-19 | — |
| Real service protection limits | Throttling headroom | T-SBX-01 |
| Create, update, delete, batch | Not offered by CON-19 | — |
| Customised columns of a client's environment | Mapping | Data owner |

These are added to SIM §13 through its owner (FR-024).

## 7. Safety checks

- [x] Holds synthetic data only (planned; T-SEED-05)
- [x] Accepts mock tokens only; refuses a real token (T-MCK-02)
- [x] Lives under `mocks/`; no product code imports it; not in any deployable package (T-MCK-07)
- [x] Starts with the other mocks from one command, with no tenant and no internet (T-MCK-01)
- [x] Carries the "SIMULATED DATA" marker (seed `marker`; status page)

(Ticked as planned design; evidence at G5.)

## 8. Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | T-CTR-01 (G5) |
| Each fault mode behaves as specified | T-MCK-04 |
| A real-looking token is refused | T-MCK-02 |
| Same contract tests give the same result in sandbox | T-SBX-01 (a person) |
