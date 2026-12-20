# Threat model (D04): SaaS Product Connector (F-041)

**Status**: Draft for the security lead at G3. STRIDE per element, LINDDUN for the new data flows, plus connector and AI-text cases. Each threat has a control and a test with a pass and fail criterion (tests in `test-strategy.md`). Simulated mode only; real-product threats that the mock cannot show are listed as residual. **Source**: NFR-SEC-S03 (the webhook entry point is an inbound entry point), SAAS-07 to SAAS-09, IA-09, IA-16, CF-09, DC handling table.

## Elements

| ID | Element | Kind |
|---|---|---|
| E-01 | Webhook entry point `POST /webhooks/saas` (BFF) | **Inbound entry point** from outside the client (NFR-004) |
| E-02 | CON-23 → SYS-017 (or mock) | **Outbound flow** to a third party |
| E-03 | BFF routes `/api/v1/saas/*` | Inbound, signed-in users |
| E-04 | `packages/saas-domain` stores (in memory) | Data store |
| E-05 | Jobs `saas-send`, `saas-webhook-readback` (F-012) | Process acting as the service |
| E-06 | SaaS mock and its control action | Test-only process |
| E-07 | Secrets `saas-service-key`, `saas-webhook-secret` | Secret store (`LocalVaultStandIn`; key vault when hosted) |

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| S-01 | E-01 | Spoofed delivery from anyone on the network | HMAC-SHA256 over `t.body` with the per-environment secret; `timingSafeEqual`; one `401` for every reason | T-WH-02, T-WH-03: pass = `401`, nothing stored, one security event; fail = stored or `202` |
| S-02 | E-02 | Mock or product accepts a credential that works elsewhere | API key only; the mock refuses bearer tokens and the probe credential; key made up per start | T-ID-02: pass = all `401`; fail = any accepted |
| S-03 | E-03 | A user with no token, or a non-administrator, asks for a send, reads changes or reads health | F-004 token check, F-006 hub-administrator check; `403` logged and sent as `access.denied` | T-AUTH-01 to T-AUTH-03: pass = `401` or `403` with one event; fail = served |
| T-01 | E-01 | Replay of a captured delivery | 300 s window on `t`; `putOnce` by `eventId`; outcome store `already_recorded` | T-WH-04, T-WH-05: pass = late `401`, repeat one effect; fail = second outcome |
| T-02 | E-02, E-03 | A retry after a time-out, or a repeated `POST` to the hub, creates a second record | `Idempotency-Key` = `sendRequestId` to the product; required `Idempotency-Key` on the hub route; F-012 item key | T-FLT-06, T-SEND-04: pass = 1 record; fail = 2 |
| T-03 | E-01, E-02 | Tampered body or hostile text in a reply acted on | Contract validation (undeclared properties refused); text is data; outcomes hold no content | T-WH-07, T-FLT-04, T-INJ-01: pass = `400`/`bad_data`, no behaviour change; fail = stored or acted on |
| T-04 | E-05 | Delivery after the approved list, the location or the source record changed | Location, list, a fresh source read and the filter run again at delivery (data-model §4.2) | T-HLD-02: pass = `not_sent`, nothing at the mock; fail = sent |
| T-05 | E-02 | A caller lowers a field's class through the field-to-class map | The map only raises; an unclassed custom field is `prohibited` | T-DCF-04: pass = unchanged class; fail = field sent |
| R-01 | E-01, E-03 | A refusal or a send cannot be traced | A `request.refused` log line and a counted `access.denied` event (`door=webhook-entry-point`) for **every** refused delivery, whatever its status; `SendRequest.requestedBy` and `requestIdentifier` | T-WH-02, T-WH-07, T-WH-09, T-SEND-02: pass = every refusal counted; fail = one missing |
| I-01 | E-02 | Restricted, opinion, security, prohibited or personal data leaves | Empty list refuses all (Q1 C); hard deny; ring-fenced or restricted source → all fields `restricted`; `linkedStakeholderRef` in the never-sent set; dropped fields logged by name and class only | T-SEND-01, T-DCF-01, T-DCF-02: pass = zero such fields in the received-fields record; fail = one |
| I-02 | E-07 | Key or secret in code, logs, browser or repository | `SecretStore`; payload-free diagnostics; no web import; gitleaks | T-SEC-02, T-WEB-01: pass = not found; fail = found |
| I-03 | E-01 | Reply reveals why a delivery was refused (oracle for forging) | One `401` body; reason in the log only | T-WH-03: pass = identical bodies; fail = differ |
| I-04 | E-03 | SaaS record content shown to users | Change route returns ids and times only; health returns names only | T-CTR-01: pass = schema with no content fields; fail = extra property |
| D-01 | E-01 | Flood of deliveries or large bodies, filling the security event path | Rate limit first (60 per minute per address); 4,096-byte limit before the signature check; `429` refusals combined into one counted event per window; `202` before work | T-WH-09: pass = `413`/`429`, counts complete, events bounded; fail = accepted or a refusal lost |
| D-02 | E-02 | Slow or failing product blocks the hub, or its sends wait unseen | 9,000 ms total budget; breaker; items wait in F-012 up to the retry limit, then support is alerted | T-FLT-02, T-FLT-03, T-HLD-01, T-HLD-03: pass = hub answers, alert at the limit; fail = hub blocked or no alert |
| D-03 | E-02 | Endless paging | At most 20 pages (`too_many_pages`) | T-READ-03: pass = `bad_data`; fail = loops |
| EP-01 | E-01 | The webhook route is reached by the web app or used without a secret in another mode | Not under `/api`; no web import; secret required to start in every mode | T-WEB-01: pass = none; fail = found |
| EP-02 | E-02 | The test-only approved list or location reaches product use | Factory throws unless simulated and `NODE_ENV=test`; never in settings | T-DCF-03: pass = throws; fail = accepted |
| EP-03 | E-02 | Connector switched to live or sandbox without approval | Disabled connector for `live` in simulation and for `sandbox`/`live` while the location is the placeholder | T-MODE-02, T-MODE-03: pass = no call; fail = enabled |
| EP-04 | E-06 | Mock deployed to a client or its code imported by product | Not in `infra/`; dependency rule `product-code-never-imports-mocks` | T-SEC-01: pass = absent; fail = present |
| EP-05 | E-03 | The probe's test-only state route is mounted outside a test | Backend refuses `testRoutes` unless simulated and `SRIH_TEST_HARNESS=1` (F-013 LS-08); the file is under `tests/`; counts only | T-RFP-02, T-SEC-01: pass = `404` on a plain start and no product import; fail = served |

## Privacy threats (LINDDUN) for the new data flows

| ID | Flow | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| P-L1 | Send to SYS-017 | **Linking**: the linked stakeholder reference ties SaaS records to a person | Never sent (OI-01) | T-DCF-01: pass = absent from the received-fields record; fail = present |
| P-I1 | Send to SYS-017 | **Identifying**: the requesting user's identity disclosed | `requestedBy` stays in the hub; not in the payload or headers | T-DCF-01 header check: pass = no user id in the call; fail = present |
| P-D1 | Send to SYS-017 | **Disclosure** to a third party (DC-14) | Empty list: nothing sent; privacy assessment | T-SEND-01: pass = no call; fail = call |
| P-U1 | Webhook outcomes | **Unawareness**: records about records kept without purpose | Outcomes hold ids, time and result only; in memory | T-WH-01 schema check: pass = four fields; fail = content |
| P-N1 | Logs and telemetry | **Non-compliance**: values in diagnostics | Payload-free diagnostics; span and metric fields fixed | T-TEL-01: pass = no value; fail = value |
| P-D2 | Support alert to SYS-011 | **Disclosure**: the item ref carries content to the monitoring tool | Item ref only: job id plus a hub UUID or the product's event id limited to `[A-Za-z0-9:-]` | T-HLD-02, T-HLD-03: pass = alert holds the six fields only; fail = content |

## Residual (for the security lead)

| ID | Residual | Why it remains | Owner, gate |
|---|---|---|---|
| RES-01 | A real product's signature scheme, rate limits and residency are unknown | No product named (FS O19); replaced through the connector specification | Architect, before any sandbox |
| RES-02 | In-memory stores lose pending sends and outcomes when the process stops | Hosted store not built (DEC-F041-06) | Architect, before any hosted run |
| RES-03 | Rotation is a rule with no mechanism to carry it out: no real key or secret exists yet | DEC-F041-12 decided (90 days, or the vendor's schedule if shorter); applies from the first real key | Security lead, before any sandbox |
| RES-04 | The mock cannot judge an offer's scope (the hub sends none) | DEC-F041-13 (accepted); the connector's filter is the control | Security lead, before any sandbox |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
