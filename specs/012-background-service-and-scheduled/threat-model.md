# Threat model (D04): Background Service and Scheduled Work (F-012)

**Status**: Draft for the security lead (role held by the product owner under WVR-001). **Plan**: [plan.md](./plan.md). **Source**: NFR-SEC-S03 (threat model covers the background service and CON-09), GTE-SEC-03.

## Elements and trust boundaries

| ID | Element | Trust boundary crossed |
|---|---|---|
| E1 | Job-control interface (`services/background/src/api`) | Caller (scenario engine, test, BFF) → background service |
| E2 | Background service domain and scheduler | Inside the service |
| E3 | In-memory stores (run history, work items, held-aside items) | Inside the service process |
| E4 | CON-09 connector | Background service → Power Automate / flows mock |
| E5 | Flows mock | Test process → mock (loopback) |
| E6 | Support-alert and audit routes (CON-13 test double; F-008 later) | Background service → security monitoring |
| E7 | Recipient guard and hub-user list | Background service → identity data (SYS-001) |
| E8 | Pack generator and flows seed | Repository build → mock |
| E9 | Stand-ins (`tests/stand-ins/`), including the mock-token caller verifier | Test code → product interfaces |

## Security threats (STRIDE)

Each threat has a control and a test with a pass and a fail criterion. TS ids are in `test-strategy.md`.

| ID | Element | STRIDE | Threat | Control | Test | Pass | Fail |
|---|---|---|---|---|---|---|---|
| T-01 | E1 | Elevation of privilege | A non-administrator (or the scenario engine) uses a manual trigger in a client environment | `JOB_TRIGGER_RULE=client` accepts only `hub-administrator`, checked in the service on every request (BE-09); with no environment profile the rule is `client` | TS-03, TS-39 | 403, no run, audit record and `refused` entry | anything runs |
| T-02 | E1 | Spoofing | A real Entra token, or a forged caller kind in the body, is accepted | Caller kind comes only from the verified token; the body has no caller field (`additionalProperties: false`); in simulation only `MOCK-TOKEN-` tokens bound to a persona, checked by a verifier that lives in `tests/stand-ins/` and is passed to `main.ts` as a required argument | TS-03, TS-25, TS-39 | 401 for a real or missing token | accepted |
| T-03 | E1 | Repudiation | An administrator denies triggering, sending back or discarding | Audit record with `userId` and time for every use and every refusal (BE-21, D-B2) | TS-03, TS-14 | one audit record per action | missing record |
| T-04 | E1 | Denial of service | Trigger flood starts many runs or exhausts Power Automate capacity | One active run per job (409); 60 requests per minute per caller (429); CON-09 headroom | TS-11, TS-24, contract 429 test in TS-03 | 409/429 returned; no second run | parallel runs |
| T-05 | E3 | Information disclosure | A person identifier, hub-user list entry or refused recipient is written to the run history or logs | Run history schema has no person field and refuses undeclared properties; recipient guard returns counts only; log helper accepts ids and categories only (BE-20) | TS-03, TS-16 | search finds none | any found |
| T-06 | E6 | Information disclosure | A support alert carries business content (for example restricted text from a held-aside item) | `SupportAlert` has five fields, `additionalProperties: false`; built from ids and category only | TS-09 | alert validates with exactly five fields | extra field |
| T-07 | E4 | Information disclosure | CON-09 sends a field SYS-007 may not receive | Data-class filter before every send (CF-09); `TriggerRunRequest` declares no field | TS-18 | field absent at mock | present |
| T-08 | E4 | Tampering | A malformed or hostile reply is mapped into hub state | Reply validated against the contract shape; mismatch → `bad_data`, item held aside; a `nextLink` is followed only on the configured origin (T-20) | TS-12, TS-22 | `bad_data`, item kept | mapped |
| T-09 | E5 | Spoofing | The flows mock accepts a real token, or issues one that works elsewhere | Only `MOCK-TOKEN-` run-bound tokens (F-002 CHK035, CHK036); mock never deployed | TS-25, TS-33 | 401; no mock in product build | accepted |
| T-10 | E4 | Elevation of privilege | CON-09 set to `live` from a simulation environment | `selectConnectorMode` refuses live outside a client environment; certification by a person (NFR-INT-12) | TS-25 | explicit refusal | live set |
| T-11 | E2, E7 | Information disclosure | A job sends a message to an outside person or organisation | No port for sending outside exists; notifications only through `RecipientGuard` to hub users (NFR-INT-13, D20) | TS-16, TS-17 | zero outside items; every attempt refused | any sent |
| T-12 | E3 | Information disclosure | Held-aside content read by an administrator or support without elevation | Content read needs an approved elevation (D-Q5, NFR-SEC-A05); audit record of every read and refusal | TS-14 | 403 without elevation | content returned |
| T-13 | E9 | Tampering / elevation | A stand-in (test role check, test elevation) reaches a deployable package and grants access | Stand-ins only in `tests/stand-ins/`; layout test and dependency rules | TS-33 | zero imports from product code | any import |
| T-14 | E2 | Tampering | Clock moved or schedule setting changed to skip or repeat work | Missed times run once (D-Q4); idempotency key per item; schedules are settings reviewed with the environment profile | TS-11, TS-15 | once only | repeated work |
| T-15 | E4 | Denial of service | A failing backend causes retry storms | Bounded retries with back-off, retry time honoured, circuit breaker (CF-10, IA-09, IA-10) | TS-10, TS-22, TS-23 | no call inside the open period | calls continue |
| T-16 | E8 | Tampering | A hand-edited seed or a seed from another pack version is loaded | Seed rebuilt by script and compared; mock refuses another `packVersion` (SYN-SEED-04) | TS-34, TS-37 | refused / identical rebuild | accepted |
| T-17 | E6 | Denial of service / repudiation | Audit log unavailable, so actions go unrecorded | Actions that must be audited fail closed with 503 | TS-14 | 503 and no change | action done unrecorded |
| T-18 | E4 | Information disclosure | Target outside Australia used | Residency check refuses the target (CF-12, FR-008) | TS-19 | refused | built |
| T-19 | E1 | Information disclosure | `/health/ready` is unauthenticated and lists each dependency's state | Reply holds states only, no detail (BE-15); in a client environment the interface is reachable only from the private network (**ADVISORY**: the security lead confirms the network rule at F-011) | TS-40 | reply validates with states only | a detail, id or address in the reply |
| T-20 | E4 | Information disclosure (E4/E5) | A hostile or malformed reply sets `nextLink` to another host, and the connector sends the bearer credential there | The connector follows a `nextLink` only when its origin (scheme, host, port) equals `CON09_BASE_URL`; otherwise `bad_data` and no request is made | TS-22 | `bad_data`; the second host's request log is empty | any request, or the credential, reaches another origin |
| T-21 | E1, E2 | Spoofing / elevation of privilege | The service starts in a client environment with the mock-token verifier or the `simulation` trigger rule, so a mock token reaches the manual trigger and the held-aside actions | No environment profile means rule `client`; `main.ts` refuses to start when the profile is a client environment and the verifier is the mock-token one or the rule is `simulation` (the pilot profile stays `simulation`, D-A09); the mock-token verifier is in `tests/stand-ins/` and `main.ts` takes the verifier as a required argument | TS-39 | start-up fails with an explicit error naming the profile; with no profile the rule reads `client`; no product file imports the mock-token verifier | the service starts and answers a mock token in a client profile |

## Privacy threats (LINDDUN) for new data flows

New flows that touch personal information: the hub-user list read for the recipient check (`general-personal`), and the person identifier in audit records (`security`).

| ID | Flow | LINDDUN | Threat | Control | Test | Pass | Fail |
|---|---|---|---|---|---|---|---|
| P-01 | Hub-user list → recipient guard | Linkability | Refused recipients and list entries linked to runs in logs | Never written to run history or logs (D-B1); counts and reason category only | TS-16 | none found in run history, request log or logs | any found |
| P-02 | Audit records | Identifiability | Run history entries identify the administrator | Run history holds `auditRecordRef` only (D-B2) | TS-03, TS-14 | no person field | person field present |
| P-03 | Audit records | Non-compliance | Audit records kept or read beyond purpose | Class `security`; read by compliance reviewers only; sent only to SYS-011 (D-CLS) — enforced by F-008; F-012 uses a test double | F-008 tests; TS-03 here checks class | class `security` on every record | other class |
| P-04 | Held-aside content | Disclosure of information | Held-aside items keep personal content past its retention | Keeping period is the source record's retention rule; never deleted on its own, but content released when the source rule says (D-Q5); compliance owner reviews in D14 | TS-14 (kept), D14 review | kept until acted on | deleted on its own |
| P-05 | Discard reason | Unawareness | Administrator writes personal or business content in a free-text reason | DEC-F012-05 (b): the run history holds a fixed reason category only; optional free text (500 characters) goes to the audit record (`security`) only; run-book guidance; flagged to the compliance owner in D14 | TS-14 | run history and discard replies hold the category and no free text; audit record holds the text | free text found in run history, a reply or a log |

No AI behaviour, scoring, ranking or profiling is added, so the D12 assessment is not triggered (spec governance flags).

## Residual risks for the security lead

1. Durable stores are not chosen (DEC-F012-02): data at rest protection is assessed at F-011.
2. Real token validation and role checks are stand-ins until F-004 and F-006: client-environment protection is proved only in the SC-008 test configuration.
3. The copied Power Automate interface is accepted for simulated mode only and is unconfirmed against vendor documentation (DEC-F012-03; OI-02, carried to F-036).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
