# Threat model (D04): Public Feeds and Consultation Portal Connectors (F-037)

**Status**: draft for the security lead (G3). **Method**: STRIDE per element, LINDDUN for the new data flows, plus connector and injection cases. **Scope**: simulated mode; live threats are listed where a control is designed now.

## Elements and boundaries

| ID | Element | Trust boundary crossed |
|---|---|---|
| E1 | CON-15 and CON-16 (`connectors/public-sources/`), in the caller's process | B1 caller → connector (in process) |
| E2 | Feeds mock (`/directory`, `/policy`), own loopback listener | B2 connector → source (HTTP loopback in simulation; HTTPS to a public source in live) |
| E3 | Portal mock (`/gov`), own loopback listener | B2; B3 seeded user or engine → portal |
| E4 | Settings `public-sources.simulation.json` | read at start |
| E5 | Pack generator, seeds, answer key | build time only |
| E6 | Engine intake for SYS-013 and SYS-023 | B3 engine → mock (loopback, mock token) |

## Security threats (STRIDE)

Each test passes only on the stated observation; anything else fails it.

| ID | Element | STRIDE | Threat | Control | Test: pass / fail |
|---|---|---|---|---|---|
| S-01 | E2, E3 | Spoofing | A hub user, the retail-side probe identity or a forged token reads public items or receipts | PF-01 / PP-01: only the reading service persona; a token not issued on a run of that seed 401, other persona 403 | T-ACC-01: service gets items; hub user and `MOCK-RETAIL-PROBE-SERVICE` get 403, a real-issuer-shaped token and no token 401, none with an item. Fail: any item returned |
| S-02 | E3 | Spoofing / Elevation | The hub (CON-16 identity) lodges at the portal | No lodge operation on the port; PP-02 refuses any persona that is not a seeded user and logs it | T-OPS-01 (no write function); T-LDG-01: 403 `hub_identity_lodging_refused` and a log entry with the persona. Fail: 201 or no log |
| S-04 | E6 | Spoofing / Elevation | A simulation-cast or test persona lodges, or changes a directory person, through the engine intake | Explicit one-row mappings; address and run persona must agree; person and item must match | T-ENG-01, T-ENG-03: anyone outside the mapping or a mismatch is `target-refused`, nothing added. Fail: state changes |
| S-05 | E6 | Information disclosure / Elevation | The credential the engine grants the connector is used on another run or leaks into logs | Issued on one run only; handed over in process; never written to a log, report or reply | T-ENG-03: not found in any run log or report; another run's data not readable with it. Fail: either |
| S-03 | E1 | Spoofing | A caller passes another identity's token | No token parameter; credential only from the factory's `ServiceCredentialSource` | T-SHR-01: port signatures have no token field (type test) and calls carry only the configured credential. Fail: a caller-supplied value reaches `Authorization` |
| T-01 | E2 | Tampering | A malformed or hostile reply corrupts what the caller gets | Contract validation per item and per reply; 1 MiB ceiling; malformed item rejected and reported | T-FLT-03: good items returned, one `rejected` entry at the right position; whole-bad reply → `bad_data`. Fail: malformed item passed on |
| T-02 | E4 | Tampering | The approved list is widened to an unapproved host, or an address that looks like loopback sends the token elsewhere | `settings.ts` parses the URL: `https`, or `http` with host exactly 127.0.0.1; user information refused; source check before any call; settings are human-reviewed infra files | T-SRC-01: unlisted source and the four bad addresses → `not_allowed`, no request, no credential asked for. Fail: any request sent |
| T-03 | E6 | Tampering | An engine event half-applies a change into a down mock | Intake applies all or nothing; refused events change nothing | T-ENG-01 (down variant): state unchanged after a refused step. Fail: partial change visible |
| R-01 | E3 | Repudiation | A lodging cannot be traced to its origin, or its log entry is dropped | The mock's own log, no entry limit: persona, origin, status, request id | T-LDG-03: accepted lodgings in the logs equal submissions added, each `seeded_user` or `scenario_engine`. Fail: a write with no entry or hub origin |
| R-02 | E1, E2 | Repudiation | A read cannot be matched between connector and source | One `x-request-id` in the connector diagnostic and the mock log | T-RID-01: same id in both. Fail: missing or different |
| I-01 | E1 | Information disclosure | A hub record or a person's name is sent to a public source | Outbound fields fixed per operation; F-002 class filter drops others and logs the name; the mock records every received name | T-DCF-01: received names are within the declared set; an undeclared one fails the assertion. Fail: any undeclared name |
| I-02 | E1, E2, E3 | Information disclosure | Item content (names, emails) or a receipt id ends up in logs | Payload-free diagnostics; mock logs hold names only and redact the receipt id (DEC-F037-16) | T-PRIV-01, T-MCK-01: no `personName`, `workEmail` or `RCPT-` value in any diagnostic or mock log. Fail: any found |
| I-03 | E5 | Information disclosure | The answer key reaches the hub or a mock | Dependency rule: no import of `data/synthetic/answer-key/` from `mocks/`, `connectors/`, `services/`, `apps/` | T-KEY-03: dependency-cruiser rule passes; a planted import fails it. Fail: rule not enforced |
| I-04 | E5 | Information disclosure | Real people, addresses or identifiers enter the seeds | Screened cast only; `gov-sim.example`; safety checks; markings | T-SEED-08: every item passes F-003's safety checks. Fail: any check fails |
| D-01 | E1 | Denial of service | A slow or down source holds the caller's job | 5,000 ms per try, 2 retries, 45,000 ms whole-call budget, breaker 30,000 ms | T-FLT-04, T-FLT-05, T-FLT-07: `timeout` / `unavailable` within the budget; breaker opens after 3. Fail: call outlives budget |
| D-02 | E1 | Denial of service | A huge reply or endless paging | 1 MiB ceiling; `limit` 200; `no_progress` failure | T-FLT-03 (oversize variant), T-POS-03. Fail: oversize parsed, loop without error |
| D-04 | E3 | Denial of service | A very large lodging body | 64 KiB body limit, 413; text 20,000 characters | T-CTR-01 (413 variant). Fail: accepted |
| D-03 | E1 | Denial of service | A long `Retry-After` stalls the job | Honour up to 30,000 ms, else `throttled` with the wait | T-FLT-01 (long variant). Fail: waits more than 30,000 ms |
| E-01 | E1 | Elevation | `live` or `sandbox` enabled in simulation | F-002 `selectConnectorMode`; `sandbox` refused; location check | T-MODE-01, T-MODE-02, T-LOC-01: refused, connector reports `disabled`. Fail: starts |
| E-02 | E2 | Elevation | The service identity switches feed modes or statuses | Test controls only for `MOCK-TEST-PERSONA` | T-MCK-03: service persona gets 403 on both controls. Fail: 204 |
| X-01 | E1, E2 | Injection (data as instructions) | Feed text reads like an instruction | Content is data; never interpreted by mock or connector; returned unchanged | T-INJ-01: an item whose title is an instruction is returned byte-identical and nothing else happens (no extra request in the log). Fail: changed or acted on |
| X-02 | E2 | Lose or double items | Same-time items lost or repeated across reads | ADR-F037-03 | T-POS-01, T-POS-02: each item exactly once across reads. Fail: missing or repeated |

## Privacy threats (LINDDUN) for the new data flows

New flows: (P1) directory changes holding invented officials' names, work emails and titles from the feeds mock to the caller; (P2) submission receipts from the portal to the caller; (P3) the generator writing those people into seeds.

| ID | Flow | LINDDUN | Threat | Control | Test: pass / fail |
|---|---|---|---|---|---|
| L-01 | P1 | Linking | Directory data linked to hub records without a person deciding | Connector makes no match (FR-004); matching and suggestions are F-044's, with a steward deciding | T-DIR-03: records mock log shows no call during reads. Fail: any records call |
| I-P1 | P1 | Identifying | Real officials identified | Only the screened invented cast (SYN-SAF) | T-SEED-08 |
| N-01 | P1, P2 | Non-repudiation (for the subject) | Logs keep who changed role, for longer than needed | Payload-free diagnostics; mock log is in memory per run | T-PRIV-01; mock log cleared on reset (T-MCK-01) |
| D-P1 | P1 | Detecting | Reading a person's history reveals more than work details | Only work fields: name, work email, organisation, branch, title, acting (DC `general-personal`); no opinion, score or sentiment (`sentiment: null`) | T-SEED-01: each kind's forms are closed; an added field is refused. Fail: extra field accepted |
| DD-01 | P1, P2 | Data disclosure | Wider audience than needed | One viewer per item (the service identity); every other caller refused | T-ACC-01, T-RFP-01 |
| U-01 | P1 | Unawareness | Officials do not know their public data is read | Public directory data only; NFR-PRV-01 review of contact updates is F-044's | `privacy-assessment.md`; F-044 |
| NC-01 | P3 | Non-compliance | Content written by an AI without a waiver | Templates and screened cast only; no AI (FR-027, Q5) | T-SEED-08 checks every new text against the template set. Fail: text not from a template |

## Residual risks for the security lead

- RR-01: real public sources are unknown (OI-03); the live identity, TLS and location are designed, not proven.
- RR-02: OI-04 receipt-identifier class; handled most restrictively (never logged) until decided.
- RR-03: mock-control and the two new listeners are plain HTTP on loopback in simulation. Another process of the same user could read synthetic data in transit.

## Sources used

See `plan.md` "Sources used".
