# Connector specification (D11) — CON-20 Power Apps (inbound: the app calls the hub)

**Ready for review.** Proposal for G3, 2026-12-18. `connectors/power-apps/SPEC.md` will point here. CON-20 is unlike the other connectors: the hub makes **no** outbound call to Power Apps. The "connector" is the hub's door for a Power App:
- the closed action list;
- the caller-application rule;
- the reply filter, in `connectors/power-apps/`;
- the BFF routes that use them (ADR-F039-03).

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Power Apps |
| Connector ID | `CON-20` |
| Target system | `SYS-024` |
| Wave | 3 |
| Mock service | App client mock, `mock-specifications/app-client-mock.md` (a caller, not a service) |
| Acts as | **The signed-in user** of the Power App: their own user token for the hub's API, client application listed in `CON20_POWER_APP_CLIENT_IDS` |
| Owner | Architect; security lead |
| Requirement IDs served | FR-004 to FR-006, FR-010, FR-012 to FR-014, FR-016, FR-017, FR-034, FR-035; IT-116; NFR-SEC-A12, NFR-SEC-L01, NFR-RF-01 |
| Live in release | none |
| Approvals | None |

## 2. Pattern and port

- Pattern: inbound to the BFF (the catalogue's `"inbound: the app calls the hub"`). IA-01 row: "hub access rules must be applied to the result".
- Port: `filterAppReply`, `isOfferedAction`, `callerApplicationOf` (`contracts/connector-ports.md`).
- Called by: the BFF route `/api/v1/app-actions/{actionId}`.

## 3. Operations

| Operation | Direction | Endpoint (hub) | Sync | Idempotent? |
|---|---|---|---|---|
| `list-stakeholders` | read | `GET /api/v1/app-actions/list-stakeholders` | yes | yes (no effect) |
| `read-person` | read | `GET /api/v1/app-actions/read-person?id=` | yes | yes |
| `read-organisation` | read | `GET /api/v1/app-actions/read-organisation?id=` | yes | yes |
| `list-organisation-people` | read | `GET /api/v1/app-actions/list-organisation-people?id=` | yes | yes |

No create, change or delete is offered (FR-004; Q3).

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| The Power App's signed-in user | delegated user token for the hub's API (`access_as_user`), `azp` = the Power App's client id [Confirm] | The user's hub role, exactly as in the web app (the `view` right of F-006) | No new Graph scope. `CON20_POWER_APP_CLIENT_IDS` set by a person per environment |

## 5. Data

| Field | Data class | Returned? | Reason |
|---|---|---|---|
| Fields of existing hub records | their canonical class | Only an approved class for SYS-024, minus `restricted` and `opinion`, minus masked fields | PAR-01 to PAR-06; FR-006, FR-013 |

- Approved classes (catalogue): **none**. Every allowed call gives `items: []`, `heldBack: "no_class_approved"`.
- Processing location: Australia geography (recorded).

## 6. Limits and behaviour

| Item | Value | Source |
|---|---|---|
| Rate limit | The BFF's per-client-address limit (120 per minute in the simulated profile). A per-user limit before sandbox (DEC-F039-14) | `services/bff/src/api/rate-limit.ts` |
| Time-out, retry, breaker | Not applicable to CON-20 itself: it calls no backend. The reused handler's own record reads use CON-08's limits | FR-011 (inapplicable part recorded, as A-03) |
| Paging | ≤ 50 items per page | contract |

## 7. Errors

| Condition | Hub reply | Log |
|---|---|---|
| No, expired or foreign token | 401 `not_signed_in` | `request.refused` with the token reason |
| Client application not a listed Power App | 403 `not_allowed` | `caller_not_allowed_on_route` |
| Action not offered | 403 `not_allowed` | `action_not_offered` |
| Role does not grant `view` | 403 `not_allowed`, the same body the web app gives for a list. For a read of one record the web app answers 404 (one body for hidden and missing); a Power App is told 403 instead, which says nothing about any record | `role_refused`; F-006's access log and `access.denied` |
| Malformed call (unknown parameter, bad id, `pageSize` outside 1 to 50, `id` on `list-stakeholders`) | 400 `bad_request`, the HTTP form of the category `bad_data` (one table, `connectors/power-apps/error-category.ts`; the other eight categories keep their own codes) | `bad_request` |
| Record hidden or missing | 404 `not_found` | as web app |
| Records store down | 503 `unavailable` | as web app |
| Door off (`CON20_MODE=live`) or no door given to the BFF | 503 `unavailable` | `connector_disabled` |

## 8. Modes

| Mode | Setting | Available? |
|---|---|---|
| simulated | `CON20_MODE=simulated`; `CON20_POWER_APP_CLIENT_IDS` = `srih-sim-power-app` | Built |
| sandbox | the Evo-Sim Power App's client id, set by a person | By a person |
| live | — | Refused |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract | T-CTR-03 | T-SBX-03 |
| Faults (bad data, duplicate; the others are left out, A-03) | T-FLT-11, T-FLT-12 | — |
| Classification filter | T-DCF-03, T-PAR-01 | — |
| Request identifier | T-RID-03 | T-SBX-03 |
| Switch-over | T-IT116 | — |
| Caller rule | T-CALLER-01 to 07 | T-SBX-03 |

## 10. What the simulation cannot prove

- The Power Platform custom connector's token and its `azp` value.
- Power Platform's outbound addresses (rate limit).
- Data loss prevention policy effects (MS-04).
- The app's own handling of what it receives.

## 11. Operations

A refused call is visible in the BFF log and the security events. Nothing is queued.

## 12. Certification checklist

All twelve items of the D11 template, unticked.

Certified by: ____  Date: ____
