# Test strategy (D07): Dynamics 365, Power Apps and Power Pages connectors (F-039)

**Ready for review.** Proposal for G3, 2026-12-18.

**Levels**: unit, contract, simulation against the three mocks with the five fault modes, access and ring-fencing (the probe), and security. There is no end-to-end screen test because F-039 adds no screen. There are no AI tests because no AI runs in the hub or the mocks. There is no performance test because no budget applies (NFR verification plan).

**Suites**: everything below runs in the **simulated** suite (every change, no tenant, no internet: T-OFF-01). Sandbox tests are packaged for a person (FR-035); they are not evidence until a person runs them. Mock results are early warning only. Evidence for access rules comes from sandbox or the client's Test environment (NFR-INT-11, SIM-MCK-16).

**Rules**:
- **Test first**: each test is run and seen to fail before its code. The command and the failure are recorded as Observed in `implementation-notes.md` (P10).
- **Names**: each test name starts with its test id and the requirement id (for example `T-IT69 [FR-002] …`).
- **Data**: the synthetic pack and the three seeds only. The data-class filter plants are fixtures inside the tests (FR-034).
- **Answer key** (P10): every test on seeded items takes its expected result from the answer key, counts the cases it ran, and fails when the count is 0.
- **Start path**: the three mocks, the app-action and Dynamics routes and the job are reached at least once through `startSystem()` (P10 served-when-started).
- **Test-only catalogue view**: tests marked **[view]** build the connector, or the BFF in the test harness, with `testOnlyCatalogueEntry` (DEC-F039-03). They read the answer key's `withTestOnlyCatalogueView` block. Tests not marked **[view]** use the catalogue as it stands and the `asCatalogued` block.

## Tests

### Switch-over tests (one per system; ADR-F039-04)

| Id | Requirement / scenario | What a caller observes (pass) | Fails when |
|---|---|---|---|
| T-IT69 | FR-002, FR-013; Story 1 sc. 1-2 (deferred until OI-01: fail-closed result tested now) | Through the started system as U1 and U2: `GET /api/v1/dynamics/contacts` gives **503 unavailable**. The Dynamics mock's request log has **0** entries. `health()` gives `{unknown, disabled}`. Every result equals `asCatalogued.T-IT69` | Any call reaches the mock; any record is returned; 0 answer-key cases ran |
| T-IT116 | FR-004, FR-005, FR-013; Story 2 sc. 1-2, 5 | The app client mock runs all 20 scripted calls through the started BFF. Each outcome equals `asCatalogued.T-IT116`: allowed calls give **200, `items: []`, `heldBack: "no_class_approved"`**; calls by users without the role give **403 not_allowed**, identical to the web app's body for the same user, with one `request.refused` line and one `access.denied` event each | Any outcome differs; any record content in a reply; a refusal not logged; fewer than 20 cases ran |
| T-IT117 | FR-007, FR-008, FR-013; Story 3 sc. 1 (deferred until OI-01: fail-closed result tested now) | The `portal-submission-read` job, started by `test-runner` in the started background service, ends `refused` with `location_not_approved`. The portal site mock's log has **0** entries. The handed-on store count stays 0 | Any call reaches the mock; any submission is handed on |
| T-CAT-01 | FR-013; Story 5 sc. 4, edge case | `recordedLocationIsAustralia`: `Australia`, `Australia geography` and the four regions are accepted. `<must be Australia>`, `""`, `undefined`, `Australia <tbc>` and `New Zealand` are refused. `readCatalogueEntry` reads SYS-015, SYS-019 and SYS-024 as today's catalogue holds them | A placeholder is accepted |
| T-CAT-02 | FR-032, A-08 | The answer key's `catalogueVersion` equals the catalogue's `version` | They differ, so a stale key cannot pass a switch-over test |

### Data-flowing tests under the test-only view [view]

These become the expected results once OI-01 is recorded (A-09). They run now to prove the machinery.

| Id | Requirement / scenario | Pass | Fails when |
|---|---|---|---|
| T-IT69-VIEW | FR-001, FR-002, FR-018; Story 1 sc. 1, 2, 5 | Each user gets exactly the `visibleTo` records. U1 gets 404 or an empty result for both access plants, and U2 gets both. The mock log shows each call with that user's own token (`oid`). Each `titleOutOfDate` contact returns the Dynamics 365 title. The record store mock's log has **no** write | A record outside `visibleTo`; another identity used; a hub record written |
| T-IT116-VIEW | FR-004 to FR-006; Story 2 sc. 1, 5; SC-001 | 20 of 20 outcomes match `withTestOnlyCatalogueView.appCallOutcome`. Allowed replies hold exactly `returnedFields`. **0** `restricted` or `opinion` values appear, including for SEED-USER-002 and SEED-USER-004 (cleared for restricted) | Any mismatch |
| T-IT117-VIEW | FR-008; Story 3 sc. 1-3; IT-117 | The first read hands on 30 of 30, once each. The second read hands on 0. Under the duplicate fault the duplicated submission is handed on once. The mock log shows the service client only | Any id handed on twice or lost |
| T-EXO-01 | FR-008, edge case "read fails part way" | Unit, stub client: a failure on page 2 gives page 1's items plus `interruptedBy`. The next read gives the rest and none twice. An item that fails the contract is `rejected` and not recorded | — |
| T-CAN-01 | FR-006, FR-032; Story 2 sc. 4 | Every offered action is called by a user cleared for the existing restricted canary plant, and by a user out of scope of the other canary. **Neither** canary phrase appears in any reply, under the view or as catalogued | A canary phrase in any reply |

### Connector behaviour (FR-010 to FR-016, FR-034)

| Id | Requirement | Pass |
|---|---|---|
| T-OPS-01 | FR-010; Story 5 sc. 1 | Each connector answers `health()` and `capabilities()` as in `connector-ports.md`. A disabled connector makes no call |
| T-ERR-01 | FR-010 | Every failure each connector can raise (driven by the stub client and the fault modes) is one of the nine categories |
| T-MODE-01 | FR-012; SC-007; Story 5 sc. 3 | `CON19_MODE`, `CON20_MODE` or `CON21_MODE` set to `live` is refused by the factory and by `npm run start:local` (`LocalStartRefused`), and the connector stays off |
| T-MODE-02 | FR-012 | Changing `simulated` to `sandbox` changes only settings: the same factory and package are used. Sandbox without its settings gives `setting_missing` |
| T-LOC-01 | FR-013; Story 5 sc. 4; IT-49 | With the location outside Australia, missing or a placeholder, every operation of CON-19 and CON-21 is `forbidden: location_not_approved` in simulated, sandbox and live settings, with 0 calls. CON-20 replies `heldBack: location_not_approved` |
| T-TOV-01 | DEC-F039-03 | `testOnlyCatalogueEntry` is passed only as a code argument by a test, and is refused unless the mode is simulated and `NODE_ENV=test`; `NODE_ENV` is a second guard, never the source of the entry (no setting or environment variable carries it). The environment factories and `startSystem()` never pass it (checked on the started system's settings) |
| T-DCF-01 | FR-013, FR-025, FR-034; SC-006 (CON-19) [view with `public`, `general`, `general-personal`] | A test-supplied mock reply holds a planted `restricted` record, an `opinion` field and a field of an unapproved class (`sensitive`). **3 of 3** are absent from what CON-19 passes to the hub. The test first checks that all three are in its input |
| T-DCF-02 | as T-DCF-01 (CON-21) | 3 of 3 absent from `handedOn` |
| T-DCF-03 | as T-DCF-01 (CON-20) | A planted ring-fenced record, `opinion` field and field of an unapproved class are absent from the reply. The app client mock's received-fields record shows **0** of them (SC-006, Story 5 sc. 4) |
| T-PAR-01 | FR-006, DEC-F039-10 | Unit, `filterAppReply`: PAR-01 drops a restricted or ring-fenced record for a cleared caller. PAR-02, PAR-03 and PAR-04 drop fields. PAR-05 with an empty catalogue gives `items: []` and `heldBack: no_class_approved`. PAR-06 gives no count |
| T-MAP-01 | FR-015 | CON-19 mapping, column to field (data-model §3.1) |
| T-MAP-02 | FR-003; Story 1 sc. 4 | A reply column not in the mapping (`mobilephone`, `birthdate`, `governmentid`) is not passed on and is named in `omittedFieldNames`. Only work details remain |
| T-MAP-03 | FR-015 | CON-21 mapping (data-model §3.2) |
| T-FLT-01 to T-FLT-05 | FR-011, FR-020; SC-002; Story 5 sc. 2 (CON-19 [view]) | **Throttled**: the next call waits at least the mock's `Retry-After`. **Slow**: `timeout` at 2,000 ms per attempt. **Down** repeatedly: breaker open, `unavailable`, no call during the period. **Bad data**: `bad_data`, reported, then the next item is processed. **Duplicate**: one item returned once. 0 lost, 0 twice, against `faultTests` |
| T-FLT-06 to T-FLT-10 | as above (CON-21 [view]) | The same five modes. A submission is never lost or handed on twice across a fault and the next read |
| T-FLT-11 | FR-020 (CON-20 bad data) | A malformed call from the app client mock (an unknown parameter) gives **400 bad_request**, logged; nothing changes |
| T-FLT-12 | FR-020 (CON-20 duplicate); edge case | The same call twice is decided twice against the current settings (a settings change between the two is honoured). It has no effect, because reads only |
| T-RID-01 | FR-014; Story 5 sc. 5 (CON-19 [view]) | One `X-Request-Id` from the web-app test client is in the BFF log, the connector diagnostic and the Dynamics mock's log |
| T-RID-02 | FR-014 (CON-21 [view]) | The job run's request id is in the diagnostic and the portal mock's log |
| T-RID-03 | FR-014 (CON-20) | The app client mock's request id is in the BFF log and the app client's log |
| T-CTR-00 | FR-016; P5 | The three OpenAPI files parse, references resolve, and every property, parameter and header has `x-data-class`. `f039-seed.schema.json` compiles (Ajv 2020) |
| T-CTR-01 | FR-016, FR-024; Story 5 sc. 7 (CON-19) | Contract tests run against the Dynamics mock: every reply validates against `dynamics-365-webapi.openapi.yaml` (undeclared properties refused) |
| T-CTR-02 | as above (CON-21) | Against `power-pages-submissions.openapi.yaml` |
| T-CTR-03 | FR-004; P5 | Every app-action and Dynamics route reply (200, 400, 401, 403, 404, 429, 502, 503, 504) validates against `f039-bff.openapi.yaml`. Every item property name in an `AppActionReply` is in the canonical model and is not `restricted` or `opinion` |
| T-WEB-01 | FR-017; SIM-DIR-03; Story 5 sc. 6 | Through the direct-call proxy, the web app cannot reach `127.0.0.1:3455`, `:3456` or `:3457` or a Dynamics or Power Pages host. The same request through `/api/v1/dynamics/*` reaches the BFF |
| T-TLS-01 | FR-016 (limits) | The shared client refuses `http:` and TLS below 1.2 |
| T-PAGE-01 | FR-001, FR-007; IA-13; threat T-01 [view] | Paging follows `@odata.nextLink` to the end within `CONnn_MAX_PAGES`. A next link on another origin, or a `pageToken` that does not verify, gives `bad_data` and 0 further calls |

### Caller application (ADR-F039-03)

| Id | Requirement | Pass |
|---|---|---|
| T-CALLER-01 | FR-006 (no wider access) | A `power-app` token (its `azp` listed in `CON20_POWER_APP_CLIENT_IDS`) on `/api/v1/register/stakeholders`, `/api/v1/dynamics/contacts` and every other `/api` route in the route table gives **403 not_allowed**, log reason `caller_not_allowed_on_route`, and an `access.denied` event |
| T-CALLER-02 | FR-005 | A `web-app` token on `/api/v1/app-actions/list-stakeholders` gives 403 with the same reason |
| T-CALLER-03 | FR-004; Story 2 sc. 3 | `GET /api/v1/app-actions/create-person` gives 403 `action_not_offered`. `POST`, `PATCH` and `DELETE` on `/api/v1/app-actions/*` give 404. The record store mock's log has no write |
| T-CALLER-04 | FR-005 | No token, an expired token or a token from another issuer gives 401 on app-action routes, exactly as on web routes |
| T-CALLER-05 | ADR-F039-03 | `CON20_POWER_APP_CLIENT_IDS` empty: every app-action call gives 403, and a token from the Power App client (now `unknown`) gives 403 on every web route and every `/api/v1/dynamics/*` route too |
| T-CALLER-06 | FR-006; S-03; DEC-F039-13 | A token whose `azp` is neither the web client nor listed in `CON20_POWER_APP_CLIENT_IDS` (`unknown`; test value `test-azp-not-listed`) gives **403 not_allowed**, log reason `caller_not_allowed_on_route`, and an `access.denied` event on **every** `/api` route in the route table: web routes (`/api/v1/register/*` and the rest), `/api/v1/dynamics/*` and `/api/v1/app-actions/*`. The test builds the route list from the route table, so a new route is covered. No route answers 200 |
| T-CALLER-07 | DEC-F039-13 | Two client ids in `CON20_POWER_APP_CLIENT_IDS`: a token from each gives 200 or the action's own refusal on `/api/v1/app-actions/*` and 403 on every web and Dynamics route. A third client id not in the list gives 403 everywhere (as T-CALLER-06). A `web-app` token still gives 200 on web routes, so the rule is not blanket refusal |

### Mocks (FR-019 to FR-027)

| Id | Requirement | Pass |
|---|---|---|
| T-MCK-01 | FR-026; SC-005; Story 6 sc. 1 | `npm run start:local` on a machine with no internet serves all three mocks with every other mock within 5 minutes. The parts `dynamics-365-mock`, `portal-site-mock` and `app-client-mock` replace `mock-SYS-015`, `mock-SYS-019` and `mock-SYS-024` |
| T-MCK-02 | FR-019, FR-023; Story 6 sc. 2 | Each mock refuses a missing token, a token not issued by the identity mock, a real-looking token, and the wrong token type (an app token at the Dynamics mock, a user token at the portal mock) |
| T-MCK-03 | FR-023; Story 6 sc. 3 | The Dynamics mock returns exactly the seed's `permittedViewers` view for each seeded user. Hidden and missing give the same 404 |
| T-MCK-04 | FR-020; Story 6 sc. 4 | Throttled gives 429 with `Retry-After`. Slow delays the reply by 10 s. Down gives 503. Bad data gives a malformed reply. Duplicate repeats an item |
| T-MCK-05 | FR-021, FR-022; Story 6 sc. 5 | After calls, the status page shows what was received. Reset returns the seed state. The request log is readable by tests |
| T-MCK-06 | FR-024; Story 6 sc. 6 | Each mock's description states its version, the real interface version it copies, and its left-out list (mock specifications §6) |
| T-MCK-07 | FR-027; Story 6 sc. 7 | No client-environment deployment inventory lists the three mocks. `mocks/` is not imported by product code (dependency-cruiser) |
| T-MCK-08 | FR-007, FR-018; SC-008; Story 3 sc. 4; IT-127 | After a full [view] read, the portal mock's log holds only GET list and read: 0 writes and 0 items addressed to a submitter |
| T-JOB-01 | FR-007; P10 | The started background service lists `portal-submission-read` with no schedule; `test-runner` starts it |
| T-PROBE-01 | FR-006 (the probe covers the new caller); P10 | `npm run probe -- --record-doors <plan>` with the plan written by `startSystem()` runs the four app actions as each probe user with a `power-app` token and the four Dynamics routes. Each reports `tested`, with 0 leaks |

### Seeds and answer key (FR-028 to FR-033)

| Id | Requirement | Pass |
|---|---|---|
| T-SEED-01 | FR-028, FR-031; SC-003; Story 4 sc. 1 | `sys-015`: 10 `dynamics-account` + 40 `dynamics-contact` + 2 fixtures. `sys-024`: 20 `power-app-call` + 2. `sys-019`: 30 `portal-submission` + 2. Exactly 2 out-of-date titles, exactly 2 access plants, at least 4 calls by users without the role |
| T-SEED-02 | FR-030; Story 4 sc. 2 | 100% of items carry `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` and an integer `dateOffset`. Every viewer is a seeded user or `SERVICE-CON-21`. A missing sensitivity fails the seed check |
| T-SEED-03 | FR-030; Story 4 sc. 3 | Each mock refuses a seed from another pack version and does not serve |
| T-SEED-04 | FR-030, FR-033; Story 4 sc. 4 | Each item is in the pack (or a listed fixture). Its `realInterfaceForm` and `mockSeedForm` agree |
| T-SEED-05 | FR-029; Story 4 sc. 5 | No item is `restricted` or ring-fenced or holds an `opinion` field. Every contact and submitter is in the cast. Every submission text is one of the six procedural templates. Every item carries the simulated-data marking |
| T-SEED-06 | FR-030, FR-033; Story 4 sc. 7 | A hand edit of any of the three seeds is reported by `npm run reconcile` as not matching the pack build |
| T-SEED-07 | FR-030 | Two builds give byte-identical seeds |
| T-KEY-01 | FR-032; SC-004; Story 4 sc. 6 | 100% of new items and fixtures have an entry with `seededBackends`, `asCatalogued`, `withTestOnlyCatalogueView` and `faultTests` |
| T-KEY-02 | FR-032 | Every `power-app-call` entry lists `leftOut: ["restricted","opinion"]` |
| T-KEY-03 | FR-032 | No product module imports the answer key (dependency-cruiser and a grep test) |
| T-OFF-01 | FR-026 | The whole F-039 suite passes with outbound network blocked except loopback |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-IT69, T-IT116, T-IT117 (as catalogued, now); T-IT69-VIEW, T-IT116-VIEW, T-IT117-VIEW (data flowing, the expected results once OI-01 is recorded) |
| SC-002 | T-FLT-01 to T-FLT-12 |
| SC-003 | T-SEED-01, T-SEED-02 |
| SC-004 | T-KEY-01 |
| SC-005 | T-MCK-01 |
| SC-006 | T-DCF-01 to T-DCF-03 |
| SC-007 | T-MODE-01 |
| SC-008 | T-MCK-08 |

## By a person (sandbox; not evidence until run)

| Id | What | Precondition |
|---|---|---|
| T-SBX-01 | T-CTR-01 and T-FLT-01 to 05 against Dynamics 365 in Evo-Sim (CON-19) | A UST Dynamics 365 licence (SIM Q12, D-01). If there is none, record "no sandbox" and prove CON-19 in the client's Test environment (FR-035, SIM-SBX-03) |
| T-SBX-02 | T-CTR-02 and T-FLT-06 to 10 against a Power Pages site in Evo-Sim (CON-21) | Location recorded (OI-01), application user created (ADR-F039-02) |
| T-SBX-03 | T-IT116 with a real Power App custom connector in Evo-Sim (CON-20) | `CON20_POWER_APP_CLIENT_IDS` set to the Evo-Sim app; per-user limit (DEC-F039-14) |

Sign-off: the QA lead signs the simulated suite at G5. A person signs the sandbox results at G6 or before release.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 | `8e0acd978bf1` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/templates/D07-test-strategy.md` | 2.7.0 | template |
