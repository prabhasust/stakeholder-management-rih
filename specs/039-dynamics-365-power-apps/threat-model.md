# Threat model (D04): Dynamics 365, Power Apps and Power Pages connectors (F-039)

**Ready for review.** Drafted 2026-12-18 for the security lead (GTE-SEC-03 at G3). Every control has a test with a pass and fail criterion in `test-strategy.md`.

## Scope and data flows

| Element | Kind | Trust boundary crossed | Data classes |
|---|---|---|---|
| E-01 App-action routes `/api/v1/app-actions/*` (CON-20 door) | New inbound entry point on the BFF | Power App (outside the hub, Power Platform) → BFF | Existing record fields minus `restricted` and `opinion`; today none (SYS-024 `data_classes: []`) |
| E-02 Caller-application check (every `/api` route) | Change to the BFF token step | as E-01 | `security` (token claims) |
| E-03 Dynamics routes `/api/v1/dynamics/*` | New BFF routes | Browser → BFF | `public`, `general`, `general-personal` (none today) |
| E-04 CON-19 connector | New connector, acts as the user | BFF → Dynamics 365 (SYS-015) or its mock | as E-03 |
| E-05 CON-21 connector and job `portal-submission-read` | New connector and job, acts as the service | Background service → Power Pages table (SYS-019) or its mock | `public`, `general`, `general-personal` (none today); identifiers kept |
| E-06 Shared catalogue reader and location rule | New shared module | Reads a governance file | `general` |
| E-07 Three mocks; identity-mock clients `srih-sim-power-app`, `srih-sim-portal-reader` | Test only | Loopback | Synthetic |
| E-08 Pack generator and answer key | Build time | Repository | Synthetic |

The data classes come from the spec's "Data and classification" table (D06).

## Security threats (STRIDE per element)

| ID | Element | Threat | Likelihood | Impact | Control | Test / evidence (pass / fail) | Owner |
|---|---|---|---|---|---|---|---|
| S-01 | E-01 | Spoofing: a caller without a valid user token calls an action | Medium | High | F-004 token checks on every request; 401 | T-CALLER-04: 401 for no, expired or foreign token / any 200 | Security lead |
| S-02 | E-01 | Spoofing: a token from an unlisted application calls the app-action routes | Medium | High | `azp` must be in `CON20_POWER_APP_CLIENT_IDS`; empty list trusts nothing | T-CALLER-02, T-CALLER-05: 403 / any 200 | Security lead |
| S-03 | E-02 | Elevation: a Power App calls the ordinary web routes and receives `restricted` or `opinion` content that Q8 forbids | **High** (without the change the BFF cannot tell the callers apart, R-10) | High | Fail closed: one central check in the token step lets only a `web-app` token through on every non-app-action route and refuses `power-app` and `unknown`; an `azp` not in `CON20_POWER_APP_CLIENT_IDS` is `unknown`, so a second or renamed Power App, an empty list or a mistyped list is refused | T-CALLER-01 (`power-app`) and T-CALLER-06 (`unknown` `azp`) over every route in the route table; T-CALLER-07 (second listed client id); T-CALLER-05 (empty list): 403 and log / any route answers 200 | Security lead |
| S-04 | E-04 | Spoofing or elevation: CON-19 uses an identity that can see more than the user | Low | High | The port takes only the user's token; no client secret exists; 401 is never retried with another identity | T-IT69-VIEW (mock log shows the user's `oid`); T-ERR-01 / any call with another identity | Architect |
| T-01 | E-03, E-04 | Tampering: a crafted `pageToken` or `@odata.nextLink` sends the connector to another host | Low | Medium | `pageToken` signed; next link followed only on the same origin | T-PAGE-01: `bad_data` and 0 calls / any call off-origin | Architect |
| T-02 | E-01 | Tampering: a malformed or oversized call | Medium | Low | Input limits; pattern on `actionId`; unknown parameters 400 | T-FLT-11: 400 / 200 | Tech lead |
| R-01 | E-01, E-02 | Repudiation: a refused Power App call leaves no trace | Low | Medium | `request.refused` line and `access.denied` event (door `backend-for-frontend`) for every refusal | T-IT116, T-CALLER-01: one line and one event per refusal / missing | Security lead |
| I-01 | E-01 | Information disclosure: `restricted` or `opinion` content in a reply to a user cleared for it | Medium | High | PAR-01 and PAR-02 drop them whatever the caller's clearance | T-IT116-VIEW, T-CAN-01, T-PAR-01: 0 such values / any | Compliance owner |
| I-02 | E-01, E-03, E-04, E-05 | Information disclosure: a field of a class the target is not approved for leaves the hub | Medium | High | Catalogue read on every call; empty list → nothing passes; unknown class dropped | T-DCF-01 to 03 (3 of 3 held back); T-IT69, T-IT116, T-IT117 / any held-back field present | Compliance owner |
| I-03 | E-04, E-05 | Information disclosure: data processed outside Australia | Medium | High | Location from the catalogue in every mode; placeholder never Australia | T-LOC-01, T-CAT-01: refused, 0 calls / any call | Compliance owner |
| I-04 | E-01 | Information disclosure: a count or "more" hint reveals hidden records | Low | Medium | PAR-06: no count; hidden and missing give the same 404 | T-PAR-01; T-MCK-03 / a count or a distinct status | Security lead |
| I-05 | E-04, E-05 | Information disclosure: tokens, credentials or field values in logs | Low | High | Payload-free diagnostics; `SecretStore`; tokens never logged | T-RID-01 checks the log holds no token or value / any | Security lead |
| I-06 | E-04 | Information disclosure: a non-work field (personal phone, identifier) reaches the hub | Low | High | `$select` only mapped columns; unmapped dropped | T-MAP-02 / any unmapped field passed | Compliance owner |
| D-01 | E-01 | Denial of service: a busy Power App exhausts the per-address limit for every Power App user | Medium (sandbox, live) | Medium | Per-address limit today; per-user limit before sandbox (DEC-F039-14) | T-SBX-03 precondition / — | Tech lead |
| D-02 | E-04, E-05 | Denial of service: the target down or throttling | Medium | Low | Time limit, retry with `Retry-After`, breaker; the hub keeps working | T-FLT-01 to 10 | Architect |
| E-01a | E-05 | Elevation: CON-21's identity writes to the site or replies to a submitter | Low | High | GET-only client; read-only role on one table; no write in the port | T-MCK-08: 0 writes / any | Security lead |
| E-02a | E-06 | Elevation: the test-only catalogue view used outside tests | Low | High | Entry passed only as a code argument by tests; refused unless simulated and `NODE_ENV=test`, which is a second guard and never the source of the entry (never read from settings or the environment) | T-TOV-01 / accepted anywhere else | Security lead |

## Privacy threats (LINDDUN per new flow of personal data)

| ID | Flow | Threat | Control | Test / evidence | Owner |
|---|---|---|---|---|---|
| P-01 | Dynamics contact work details → BFF → user | Data disclosure to a user Dynamics 365 would not show them | The read acts as the user; Dynamics decides; nothing cached (IA-12) | T-IT69-VIEW (pass: only `visibleTo`) | Compliance owner |
| P-02 | Contact details kept by the hub | Non-compliance: copies outside the system of record | Returned to the caller only; no hub record created or changed (FR-018) | T-IT69-VIEW record-store log has no write | Compliance owner |
| P-03 | Portal submitter names → background service | Identifying: submitter names kept by the hub | Only identifiers kept; counts only in the run result | T-IT117-VIEW and T-JOB-01 inspect the store and the run result (identifiers and counts only) | Compliance owner |
| P-04 | Hub records → Power App | Unawareness: the user does not know the app sees hub data | Same rules as the web app minus Q8; notice update when a functional requirement arrives (privacy PA-03) | `privacy-assessment.md` §6 | Compliance owner |
| P-05 | Out-of-date titles | Linking: an inaccurate title linked to a hub person | The title is returned as Dynamics 365 holds it and never written to the hub (FR-018) | T-IT69-VIEW | Compliance owner |

## Connector and mock threats

| Threat | Control | Test |
|---|---|---|
| Credential theft (CON-21 client credential) | Read by name from the `SecretStore`; simulated value made at start; never in code or logs | T-RID-02 (no secret in logs); gitleaks |
| Scope wider than needed | CON-21: read on one table (ADR-F039-02); CON-19: user token only; CON-20: closed action list | T-CALLER-03; connector specification §4 |
| A data class sent to a target not approved for it | Catalogue read per call | T-DCF-01 to 03 |
| A replayed or repeated call | No kept reply; each repeat decided again (P7) | T-FLT-12 |
| A connector set to live by mistake | `selectConnectorMode`; `start-system.ts` refuses | T-MODE-01 |
| A mock that accepts a real token or ships with the product | `verifyMockToken` against the run's keys; mocks under `mocks/`, not imported by product code, not in inventory | T-MCK-02, T-MCK-07 |
| A hostile value in a Dynamics or portal field acted on | Values are data only: contract validation; nothing is interpreted; no AI reads them | T-CTR-01, T-CTR-02 |

## AI-specific threats

Not applicable: no AI runs in the hub or the mocks for this feature. Build-time writing of the six submission templates by the coding agent is covered by WVR-002 (E09 for the reviewer).

## Residual risk

- S-03 depends on the `azp` claim [Confirm]. Until a person confirms the claim name for the Power App's custom connector tokens in Evo-Sim (DEC-F039-12), the control is proven against the mock only.
- The caller rule fails closed (DEC-F039-13, decided at plan feedback 1; the security lead confirms at G3): only `web-app` is accepted on web and Dynamics routes. The cost is that a mistyped web client id setting refuses the web app (an outage, not a leak). Remaining exposure: the web client id itself is trusted, and the `azp` claim name is unconfirmed (above).
- D-01 stays until DEC-F039-14.

Accepted by: (security lead, at G3)
