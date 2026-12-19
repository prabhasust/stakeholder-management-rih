# Mock service specification (D15) — App client mock (Power Apps caller)

**Ready for review.** Proposal for G3, 2026-12-18. `mocks/power-apps-client/SPEC.md` will point here. This mock is a **caller**, not a service (SIM 5.17: "a script that calls hub actions as a named user"; A-03).

## 1. Identity

| Field | Value |
|---|---|
| Mock name | App client mock (`mocks/power-apps-client/`, part `app-client-mock`, HTTPS `127.0.0.1:3466` for its control, status and log) |
| Stands in for | `SYS-024` (a Power App calling the hub) |
| Serves connector | `CON-20` |
| Wave | 3 |
| Version | 1.0.0 |
| Real interface it copies | A Power Platform custom connector calling an HTTPS JSON API with OAuth 2.0 delegated user tokens [Confirm] |

## 2. Operations offered

| Operation | Copies | Notes |
|---|---|---|
| `runScript` (control, `POST /_srih/runs/{runId}/script`) | — | Runs the 20 scripted calls of `sys-024` against `https://127.0.0.1:4443/api/v1/app-actions/{actionId}` |
| `status` (`GET /_srih/status`) | — | What it sent and received (FR-021) |
| `requestLog` (`GET /_srih/runs/{runId}/log`) | — | Per call: call id, user alias, action, status, request id, **field names and classes received** (never values) (APC-03; FR-025) |
| `reset` | — | Clears the log and outcomes |

The contract it calls is `contracts/f039-bff.openapi.yaml` (`callAppAction`). It validates every reply against it.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| 20 scripted calls + 2 fault fixtures | `seeds/sys-024.json` (kind `power-app-call`) | the seed |
| Outcomes and received field names | — | empty |

## 4. Access copy

| Rule copied | How |
|---|---|
| Each call is made as its named user through a Power App client | APC-01: a token from the identity mock's test-token route with `clientApp: "power-app"` for that user (F-004 contract 1.2.0) |
| Control and status require a mock token | The mock-control credential of the run, as every F-002 mock |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down, slow, throttled | **Left out** (A-03, Q6): a caller has no service to slow down |
| Bad data | One call is sent malformed (an unknown query parameter) |
| Duplicate | One call is sent twice |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| Down, slow and throttled modes | A-03 | — |
| The custom connector's real token flow and `azp` | ADR-F039-03 S-03 | T-SBX-03 |
| Power Platform outbound addresses and DLP policy | Rate limit, MS-04 | T-SBX-03 |
| Any app screen | Out of scope | — |

## 7. Safety checks

- [x] Synthetic data only · [x] Tokens only from the identity mock · [x] Under `mocks/`, never deployed · [x] One start command · [x] Records field names, never values (planned; evidence at G5)

## 8. Tests

T-IT116, T-IT116-VIEW, T-DCF-03, T-FLT-11, T-FLT-12, T-RID-03, T-MCK-01, T-MCK-05.
