# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. F-003 adds a build-time synthetic pack generator and mock seeds. **Proposal (F-048, G3):** F-048 grows the pack to the SDS §9.1 Local size, adds name screening against an office-holder list, and adds a reconciliation against one table of required values. **Proposal (F-012, plan gate):** F-012 adds the background service, its job-control interface, the flow connector CON-09 and the flows mock, run locally in simulated mode only (section "F-012 background service"). **Proposal (F-043, plan stage):** F-043 adds three test-only local parts under `mocks/` — the scenario engine, the retail-side probe and the direct-call fault proxy — and extends the shared mock-control interface to version 1.1.0 (see "F-043 scenario engine and simulation"). None of these creates a product business record, external integration, cloud resource or shared mock host.

**Proposal (F-011, plan stage):** F-011 adds the description of the Azure hosting as code: per environment, one published entry point, the web app, the backend-for-frontend and the background service in Container Apps, a key vault, a registry and a log store; for the UST internal profile, the shared mock hub. Where the product runs is an environment profile; a person deploys. See section 7.

**Proposal (F-004, plan stage):** F-004 adds the first running product components: the web app's sign-in, the backend-for-frontend's token check (`GET /api/me`), the directory connector CON-01 for SYS-001, and the identity mock with its generated seed. It still creates no business record, store or cloud resource. See "F-004 sign-in and directory boundary" below.

**Proposal (F-005, plan-gate review):** F-005 adds the hub's first real integration: the canonical record model (`packages/canonical-model/`), the record store connector CON-08 to Dataverse (SYS-006) acting as the signed-in user, the records mock that copies the Dataverse Web API, a backend-for-frontend records gateway, and the records seed. It creates no cloud resource and provisions no Dataverse environment; where the real Dataverse solution is built is decision DEC-F005-02 in `specs/005-record-store-connector-and/plan.md`.

**Proposal (F-008, G3):** F-008 adds the first backend connectors (CON-12, CON-13, CON-14), their mocks, the shared module `packages/security-domain`, elevation routes in the backend-for-frontend and three background jobs (section "F-008"). Everything runs in simulated mode; nothing is deployed.

**Proposal (F-006, plan-gate review):** F-006 adds the access model: one pure access decision (`packages/access-model/`) used by the backend-for-frontend and the background service; an access layer in the backend-for-frontend that reads seven access settings rows per request, decides, masks, logs and sends security events; the access log as an append-only record-store table; a bound store action that changes a record's scope or sensitivity with its children and links in one step; and the generator's single seeded user set. It creates no cloud resource and no new service. See "F-006 access model".

**Proposal (F-007, plan-gate review):** F-007 adds the document store connector CON-05 to SharePoint Online (SYS-004), acting as the signed-in user for every user operation, including the removal of the old item in a move across scopes (the service only for folder set-up; tasks feedback 1/2 item 1), the documents mock that copies the Graph drive API, a backend-for-frontend documents gateway, and the documents seed. Labels are applied and read through CON-12 (F-008). It creates no cloud resource and sets nothing to live. See "F-007 document store boundary" below.
**Proposal (F-009, plan stage):** F-009 makes hub access follow Entra ID group membership within one hour: a scheduled directory pick-up in the backend (CON-01, read only), per-request confirmation of the token's groups, events to the security monitoring tool, and support-administrator access through F-008's elevation check. It adds no service, store, region or permission; F-012 job control goes through a backend relay so it follows the same hour. See "F-009 joiners, movers and leavers" below.

**Proposal (F-019, plan stage):** F-019 adds the hub's one path to its assistant: the assistant connector CON-11 to SYS-009 (Copilot Studio), acting as the signed-in user, one new conversation per question and no copy of questions or answers; the assistant mock (scripted answers, no model); a backend-for-frontend assistant module that checks every cited source with F-006's access decision and withholds the whole answer on any failure; and the AI controls (AI switch, AI Field Mode Off or Suggest, Auto refused). Simulated mode only; sandbox stays blocked until the permission, the processing location and an AI spend cap are recorded. See section 10.

**F-010 (built, awaiting G5):** F-010 adds the web app shell (the frame every screen sits in) in place of F-004's signed-in page, `GET /api/me` 1.1.0 with the caller's hub role names and environment mode, environment profile 1.1.0 (shell settings and the group-to-role mapping), and the shared design-token package `packages/design-tokens/`. It adds no service, connector, mock, store, region or direct call. See "F-010 web app shell" below.

**Proposal (F-017, plan stage):** F-017 adds the Outlook mail connector CON-02 and calendar connector CON-03 (`connectors/outlook-mail/`, `connectors/outlook-calendar/`), their Graph-copying mocks on loopback 3445 and 3446 in place of the generic `mock-SYS-002` and `mock-SYS-021` parts, two BFF gateways with no route, scenario-engine intakes for mail and calendar events, and five ring-fence probe sub-doors. Every call that reaches Outlook acts as the signed-in user on `/me` paths; no service identity, no store, no region and no direct call are added. See "11. F-017 Outlook mail and calendar connectors" below.

**Proposal (F-028, plan stage):** F-028 adds the Ask pane to the web app (header, Teams bar and phone bottom bar), a non-modal side region whose questions and replies live only in browser memory; a `declined` outcome from the assistant's decline topics through CON-11, the ask route and the AI query entry; a read route for the suggested questions held in one setting row; and the assistant's configuration as a versioned file in `assistant/` that a person loads into the real agent in the sandbox. It adds no connector, mock, store, region, permission or direct call. See "13. F-028 Ask pane and assistant configuration" below.

**Proposal (F-034, plan stage):** F-034 fills F-010's Admin item with the admin area: reference lists through F-014's reference-value doors (extended), a settings catalogue (`packages/settings-catalogue/`) with a generic settings door that never touches access settings, a whole-hub usage report and the success-measures page (count-only queries by the backend service identity after the administrator's view of a new `totals` class), and an access-report page for the compliance reviewer over F-008's existing door. It adds four Dataverse tables, two access-log value columns, and create-only weekly usage marks written on `GET /api/me` and after the directory pick-up. It also limits retired reference values to the hub administrator and adds current names of codes to record views. No connector, region, licence, permission or direct call is added. See "15. F-034 Administration" below.

**Proposal (F-030, plan stage):** F-030 adds the briefing pack. It is a Briefings page and a pack page in the web app, and a BFF briefing module that builds a pack from the subject's directly linked records, read as the user. For a user offered AI lines, the module asks CON-11's new operation `proposeBriefingLines`, which carries record ids only, and re-checks every citation. It writes AI Suggestion log rows through F-020's log writer (create only). It downloads a Reviewed pack as Word (F-027's writer) or PDF (a new in-house writer). A signed pack seal lets the service decide "Reviewed" while nothing of a pack is stored. Briefing from a meeting sits behind F-018's calendar switch, which ships off. It adds no store, table, region, licence, permission or direct call. See "31. F-030 briefing pack" below.

**Proposal (F-029, plan stage):** F-029 adds the hub's assistant interface for other assistants, CON-18 for SYS-018 (Microsoft 365 Copilot and approved local agents). It is an inbound route group in the backend-for-frontend (`/api/v1/assistant-interface/`) that asks the hub's assistant through F-019's checked path as the signed-in user. A reply leaves only when it is wholly `general` or `sensitive`; otherwise the caller gets "ask in the hub". The interface is read-only. It is open only to assistants on an approved list in the environment profile (1.5.0), which in this build holds only the assistant client mock's identities. Every other route now refuses a token issued to an assistant client. The feature also adds the assistant client mock (a script, SIM 5.17). It adds no store, region, permission or direct call, and the hub calls no assistant. It runs in simulated mode only. See "35. F-029 Assistant interface for other assistants" below.

## 2. Repository layout

**Proposal:** The repository uses the following work areas:

```text
apps/web/
services/bff/
services/background/
connectors/
mocks/
contracts/
infra/
data/
packages/        # shared code: canonical-model (F-005), design-tokens (F-010), navigation-catalogue (F-010)
tests/
```

This layout separates future browser, backend, connector, mock, contract, infrastructure and test concerns. Source: F-001 plan, approved baseline `SIM` section 10.1 and repository standards layout.

## 3. Processing locations

| Container or area | Processing location | Status |
|---|---|---|
| `apps/web` | Developer workstation (loopback HTTPS); UST Azure, Australian region, when F-011 hosts it | F-004: sign-in (built) |
| `services/bff` | Developer workstation (loopback HTTPS); UST Azure, Australian region, when F-011 hosts it | F-004: token check, `/api/me` (built) |
| `connectors/entra-directory` (CON-01) | Developer workstation or CI runner | F-004: read-only directory connector (built) |
| `mocks/identity` | Developer workstation or CI runner, loopback HTTPS | F-004: identity mock, test only (built; F-048 seed merged) |
| Entra ID tenants Evo-Sim, Gov-Sim (SYS-001) | Microsoft; location to record (catalogue placeholder, O-02) | Sandbox only, run by a person |
| `services/background` | Developer workstation or CI runner, loopback (F-012); hosted Australian region decided at F-011 | F-012 background service, in-memory stores |
| `connectors` | N/A | Placeholder, not running |
| `connectors/power-automate` | Inside the background service | F-012 CON-09; simulated mode only in this build |
| `mocks/flows` | Loopback on developer workstation or CI runner | F-012 flows mock (SYS-007); test-only |
| `connectors/shared` | Developer workstation or CI runner | F-002 framework; no vendor SDK or mock import |
| `mocks/shared` | Developer workstation or CI runner | F-002 test-only processes and isolated in-memory runs |
| `mock-control` | Loopback on developer workstation or CI runner | Local test trust boundary; synthetic metadata only; F-043 proposes 1.1.0 (clock, engine event intake, origin) |
| `connectors/record-store` (CON-08) | In the backend-for-frontend process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-005; calls SYS-006 (Australia geography) or the records mock |
| `services/bff/src/records` | As `services/bff` | F-005 records gateway; no HTTP route yet (F-013) |
| `packages/canonical-model` | Repository and the processes that import it | F-005 shared record model; F-006 adds tables `access-log-entry` (`srih_accesslogentry`) and `incomplete-move` (`srih_incompletemove`) (built, ADR-002 and ADR-006 still `proposed`) |
| `packages/access-model` | Inside the BFF and background service processes | F-006, built: the one access decision; pure, no network |
| `services/bff/src/access` and `/api/v1/` access routes | As `services/bff` | F-006, built in simulated mode: settings read, decision, masking, access log, security events |
| `mocks/record-store` | Loopback HTTPS on workstation or CI runner | F-005 test-only records mock; synthetic data; never deployed |
| SYS-006 Dataverse | Australia geography | Sandbox only, run by a person; never live in this build |
| `connectors/document-store` (CON-05) | In the backend-for-frontend process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-007 proposal; calls SYS-004 (Australia) or the documents mock; calls CON-12 in-process |
| `services/bff/src/documents` | As `services/bff` | F-007 proposal: documents gateway; no HTTP route yet (F-024) |
| `mocks/document-store` | Loopback HTTPS on workstation or CI runner, port 3444 | F-007 proposal; test-only documents mock; synthetic data; never deployed |
| SYS-004 SharePoint Online | Australia (catalogue, NFR-ARC-02) | Sandbox only, run by a person; never live in this build |
| `mocks/scenario-engine` (incl. government side, test-only target) | Loopback on developer workstation or CI runner, port 3001 | F-043 proposal; test-only, never shipped |
| `mocks/ring-fence-probe` | Inside the scenario engine process | F-043 proposal; test-only, read-only |
| `mocks/direct-call-proxy` | Loopback on developer workstation or CI runner, port 3002 | F-043 proposal; test-only, never shipped |
| `.sim-output/` | Local disk of the same machine; git-ignored | F-043 proposal; run logs, run and probe reports |
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `data/synthetic` generator with a supplied office-holder list (F-048, proposed) | The data designer's own machine only; list in memory only | Never in the pipeline or a shared or hosted environment; location rule is decision DEC-05, option A (an Australian machine only, review-only), 2026-12-01 |
| `tests` | Developer workstation or CI runner | Test code |
| `packages/security-domain` | Developer workstation or CI runner; UST Australian region when F-011 hosts it | F-008 proposal: elevation rules, approval check, event builder, outbox rules, ports |
| `services/bff` elevation routes, `services/background` jobs | As above | F-008 proposal |
| `connectors/audit-labels`, `connectors/security-monitoring`, `connectors/privileged-access` | Inside the services above | F-008 proposal; simulated mode only |
| `mocks/sys-010-…`, `mocks/sys-011-…`, `mocks/sys-012-…` | Loopback on workstation or CI runner | F-008 proposal; test-only |
| Dataverse tables `srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox`, `srih_readcursor` | Australia geography (SYS-006) | F-008 proposal (ADR-001); reached through CON-08 from F-005; not created in this build |
| `services/bff/src/directory-access` (directory pick-up, membership record in memory) | As `services/bff` | F-009 proposal; no store |
| `connectors/assistant` (CON-11) and `services/bff/src/assistant` | In the backend-for-frontend process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-019 proposal; no store, no cache, no question or answer text kept |
| `mocks/assistant` | Loopback HTTPS on workstation or CI runner, port 3447 (F-017's Outlook mocks hold 3445 and 3446) | F-019 proposal; test-only; scripted answers; calls no model; never deployed |
| SYS-009 Copilot Studio assistant and Microsoft-hosted models | **Not recorded** (catalogue placeholder; OI-02 of F-019) | Sandbox only, by a person, and only after the location is recorded Australia, the permission approved and an AI spend cap in force; never live in this build |
| `connectors/outlook-mail` (CON-02), `connectors/outlook-calendar` (CON-03) | In the backend-for-frontend process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-017 proposal; call SYS-002 / SYS-021 as the signed-in user, or the mocks; keep nothing |
| `services/bff/src/outlook` | As `services/bff` | F-017 proposal: mail and calendar gateways; no HTTP route (F-018) |
| `mocks/outlook-mail`, `mocks/outlook-calendar` | Loopback HTTPS on workstation or CI runner, ports 3445 and 3446 | F-017 proposal; test-only; synthetic data; never deployed; replace the generic `mock-SYS-002` / `mock-SYS-021` parts |
| SYS-002 Outlook mail, SYS-021 Outlook calendar | Microsoft; location to record (catalogue placeholder, OI-03) | Sandbox only, run by a person; never live in this build |
| `apps/web/src/features/ask` (Ask pane) | The user's device; served as `apps/web` | F-028 proposal; questions and replies in browser memory only; nothing in browser storage |
| `services/bff` suggested-questions route | As `services/bff` | F-028 proposal; reads one `general` setting row as the user |
| `assistant/` (assistant configuration) | Repository only; read by tests | F-028 proposal; never read at run time; a person loads it into SYS-009 in the sandbox |
| SYS-009 conversation transcripts (90 days) | **Not recorded** (the client's environment, to confirm; F-028 DEC-F028-09) | Sandbox and live only, by a person; nothing kept in simulated mode |
| `connectors/azure-integration` (CON-22) | In the calling hub process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-040 proposal; acts as the service; keeps no message between calls; sends nothing while SYS-020 has no approved data class |
| `mocks/azure-integration` (messaging mock) | Loopback HTTPS on workstation or CI runner, port 3451 | F-040 proposal; test-only; synthetic data; never deployed; replaces the generic `mock-SYS-020` part |
| SYS-020 Azure integration services (Service Bus namespace, held-aside queue, workflows) | **Not recorded** (catalogue placeholder `<Australian region>`; F-040 OI-03) | Sandbox only, by a person, after the region, permission (OI-02) and limits (OI-06) are recorded; never live in this build |
| `apps/web/src/features/admin`, `apps/web/src/features/access-report` | The user's device; served as `apps/web` | F-034 proposal; nothing kept in browser storage |
| `services/bff/src/admin`, `packages/settings-catalogue` | As `services/bff` | F-034 proposal; settings, usage, measures, manual results, usage marks; count-only service queries |
| Dataverse tables `srih_interactiontype`, `srih_ratingvalue` (CR-03), `srih_measureresult`, `srih_weeklyactivity`; access-log columns `srih_oldvalue`, `srih_newvalue` | Australia geography (SYS-006) | F-034 proposal; reached through CON-08; records mock in simulated mode; not created in this build |
| `scripts/migrations/f034-existing-environment.ts` | A person's workstation against the sandbox; the records mock in simulated mode | F-034 proposal (CR-03); never run by an agent outside simulated mode |
| `connectors/dynamics-365` (CON-19), `/api/v1/dynamics/*` | In the backend-for-frontend process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-039 proposal; acts as the signed-in user; keeps nothing; **disabled in every mode** while SYS-015's location is a placeholder |
| `connectors/power-apps` (CON-20), `/api/v1/app-actions/*` | In the backend-for-frontend process (as above) | F-039 proposal; Power App caller only; reply filter PAR-01 to PAR-06; no record content while SYS-024 has no approved class |
| `connectors/power-pages` (CON-21), job `portal-submission-read`, handed-on identifier store (memory) | In the background service process (as above) | F-039 proposal; acts as the service; no schedule; **disabled in every mode** while SYS-019's location is a placeholder |
| `connectors/shared/catalogue-entry.ts`, `connectors/shared/dataverse-read-client.ts` | Inside the processes that import them | F-039 proposal; catalogue reader shared with CON-23 (CR-F039-01); GET-only Dataverse client |
| `mocks/dynamics-365`, `mocks/power-pages`, `mocks/power-apps-client` | Loopback HTTPS on workstation or CI runner, ports 3464, 3465, 3466 | F-039 proposal; test-only; synthetic; never deployed; replace the generic `mock-SYS-015`, `mock-SYS-019`, `mock-SYS-024` parts |
| SYS-015 Dynamics 365, SYS-019 Power Pages | **Not recorded** (catalogue placeholder `<must be Australia>`; F-039 OI-01) | Sandbox only, by a person, after OI-01; never live in this build |
| SYS-024 Power Apps | Australia geography (catalogue) | Sandbox only, by a person; never live in this build |
| `apps/web/src/features/briefings` (Briefings page, pack page) | The user's device; served as `apps/web` | F-030 proposal; the pack and its seal in browser memory only; nothing in browser storage; the file is the user's own download |
| `services/bff/src/briefings` (pack builder, seal, Word and PDF export) and `services/bff/src/reports/pdf` | As `services/bff` | F-030 proposal; reads as the user; keeps nothing; the seal key is in process memory only (ADR-F030-01) |
| `services/bff/src/assistant-interface` (CON-18) | As `services/bff` | F-029 proposal; inbound; no store; question and person names in memory per request only |
| `mocks/assistant-client` and `.sim-output/assistant-client/` | Developer workstation or CI runner, loopback; no port | F-029 proposal; test-only script (SIM 5.17); run record deleted at the next run |
| SYS-018 Microsoft 365 Copilot and approved local agents | **Not recorded** (catalogue `<must be Australia>`) | F-029: sandbox and live refused until recorded Australia with the FR-012 approvals; never live in this build |

**Proposal:** No component is deployed and no Azure region is used by F-001 to F-003. From F-011, the same components can be deployed by a person to Azure in the region the environment profile names, one of `australiaeast`, `australiasoutheast`, `australiacentral` or `australiacentral2` (section 7.3).

## 4. Delivery boundaries

GitHub-hosted runners execute build, lint, type-check and test for branch pushes and pull-request updates. Required merge checks block merge on failed, cancelled, timed-out or unable-to-start results. Fork and untrusted-branch jobs are read-only and secret-free.

**Proposal:** These boundaries implement plan decisions CHK019 through CHK021.

## 5. Data and integration boundary

F-001 has no business record, external system, `SYS-*` entry or `CON-*` entry. F-002 adds no specific backend, `SYS-*` entry or `CON-*` entry. F-005 adds the first: SYS-006 through CON-08 (see "F-005 record store boundary"). F-007 proposes SYS-004 through CON-05, calling SYS-010 through CON-12 for labels (see "F-007 document store boundary"). F-019 proposes SYS-009 through CON-11 (see section 10). No connector is live.

**F-002 containers**

```text
+------------------------+       loopback       +---------------------------+
| Connector framework    | --------------------> | Mock suite                |
| connectors/shared      | <-------------------- | mocks/shared              |
+------------------------+                      +-------------+-------------+
                                                           |
                                                           | isolated
                                                           v
                                                +----------------------+
                                                | Run state and logs   |
                                                | in memory only       |
                                                +----------------------+
                                                           ^
                                                           |
+------------------------+       loopback       +-------------+-------------+
| Mock-control caller    | --------------------> | Mock-control API         |
| test runner / developer| <-------------------- | OpenAPI 3.1 contract     |
+------------------------+                      +---------------------------+
```

**Mock-control trust boundary**

The mock-control API is a test-only loopback boundary. It accepts only run-bound mock persona credentials, applies run ownership and persona scope, validates every input, and returns payload-free status. No browser code, product build, real credential or outbound network route crosses this boundary.

**Data flows**

1. A connector call carries operation, caller reference, request identifier and allowed data classes to `connectors/shared`.
2. In simulated mode, the caller reaches `mocks/shared` on loopback through the approved mock-control contract.
3. The mock loads a synthetic seed, creates isolated run state and returns payload-free outcome metadata or synthetic mock data.
4. The mock-control API changes only the selected run: reset, fault, status or end.
5. The mock request log receives field names, classifications and outcomes only. Payload values and credentials are excluded.
6. Reverting F-002 removes these containers and flows; no business record or infrastructure state is migrated.

**Text sequence: normal mock run**

```text
Test runner -> Mock-control API: create run (personaId, seedName)
Mock-control API -> Run manager: authenticate persona and create isolated run
Run manager -> Seed loader: load synthetic seed
Seed loader --> Run manager: approved synthetic seed
Run manager --> Mock-control API: created status
Mock-control API --> Test runner: 201, runId, ready=true

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: synthetic operation
Selected mock -> Run state: apply scope and data class
Selected mock --> Connector framework: synthetic result
Connector framework --> Test runner: shared outcome
```

**Text sequence: fault run and failure path**

```text
Test runner -> Mock-control API: PUT fault mode bad_data
Mock-control API -> Run manager: validate ownership and persona
Run manager -> Selected mock: activate bad_data only for selected run
Selected mock --> Run manager: fault-active
Run manager --> Mock-control API: 204

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: operation
Selected mock --> Connector framework: malformed reply
Connector framework -> Connector framework: map to bad_data, do not lose item
Connector framework --> Test runner: shared bad_data failure

Alternative failure path:
Test runner -> Mock-control API: unauthenticated or wrong-run request
Mock-control API --> Test runner: 401 or 403; no state change

Alternative startup failure path:
Root command -> Mock suite: load contracts and health-check processes
Mock suite --> Root command: contract mismatch or timeout
Root command --> Test runner: unsuccessful exit; no ready result
```

**Shared-host boundary**

The shared Australian mock host is out of scope for F-002. F-011 delivers that deployment, carries `SIM-MCK-02`, `SIM-TEN-08` and `NFR-ARC-02`, and owns the Australian-region approval and release evidence. F-002 defines a deployable one-service shape but provisions no host. The F-011 design of the host (the **mock hub**) is in section 7.

## F-003 synthetic pack boundary

**Source:** F-003 revised spec and plan. F-003 adds repository build-time data tooling and generated seed files. It does not add a deployable product container or runtime external call.

```text
+----------------------+       fixed config/facts       +----------------------+
| Synthetic maintainer | -----------------------------> | F-003 pack generator |
+----------------------+                                +----------+-----------+
                                                                   |
                                                                   | validated pack + seeds
                                                                   v
                                                        +----------+-----------+
                                                        | data/synthetic       |
                                                        | JSON seed contracts  |
                                                        +----------+-----------+
                                                                   |
                                                                   | F-002 existing loader
                                                                   v
                                                        +----------+-----------+
                                                        | Isolated mock runs   |
                                                        | loopback/CI only     |
                                                        +----------------------+
```

**F-003 data flows**

1. The generator reads fixed synthetic configuration, world facts and organisation references.
2. It validates safety, source/check dates, pack version and simulated markings.
3. It emits one pack and seed files through the JSON schemas in `specs/003-synthetic-data-pack-and/contracts/`.
4. F-002's existing seed loader loads the seed into isolated mock run state.
5. The answer key remains outside mock business data and hub runtime data.
6. A failed reconciliation or prohibited-data check refuses output; it does not produce a partial ready seed.

**F-003 text sequence: normal generation**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Schema validator: validate pack and seed
Schema validator --> Pack generator: valid
Pack generator -> Safety checker: names, identifiers, facts and markings
Safety checker --> Pack generator: accepted
Pack generator -> Seed reconciler: compare item list and access metadata
Seed reconciler --> Pack generator: reconciled
Pack generator --> Maintainer: pack and seed files
```

**F-003 text sequence: generation failure**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Safety checker: validate source and prohibited identifiers
Safety checker --> Pack generator: rejected item or missing source
Pack generator --> Maintainer: no partial output
Pack generator --> Reviewer: validation report

Alternative phone failure:
Pack generator -> Fictional-range checker: find recorded ACMA range
Fictional-range checker --> Pack generator: no approved range
Pack generator --> Maintainer: omit phone and mark incomplete
```

## F-005 record store boundary

**Status:** Proposal for plan-gate review, updated for plan gate feedback #1 (2026-12-01). **Source:** `specs/005-record-store-connector-and/` (spec G2-approved and changed by that feedback; plan, data model, contracts and ADR-001 to ADR-004).

**F-005 containers (simulated mode)**

```text
+-------------+  request id   +----------------------+  port call, user token  +----------------------+
| Web app     | ------------> | BFF records gateway  | ----------------------> | CON-08 connector     |
| (no screen  |               | services/bff/src/    |                         | connectors/          |
|  in F-005)  |               | records              |                         | record-store         |
+-------------+               +----------------------+                         +----+-----------+-----+
                                                                                    |           |
                                                         uses F-002 framework       |           | HTTPS >= TLS 1.2
                                                         connectors/shared  <-------+           | delegated / mock token
                                                                                                v
+----------------------+   seed sys-006 (pack 2.2.0)   +-------------------------------+   +-----------------------+
| Pack generator       | ----------------------------> | Records mock (mocks/          |   | SYS-006 Dataverse     |
| data/synthetic       |                               | record-store) on the F-002    |   | sandbox, by a person  |
+----------+-----------+                               | run manager; same contract    |   | (Australia geography) |
           | answer key (tests only)                   +-------------------------------+   +-----------------------+
           v
+----------------------+         contract: record-store-webapi.openapi.yaml read by connector AND mock
| Test suites          |
+----------------------+
```

**Trust boundaries**

1. Gateway ↔ connector: in-process. The user's token crosses it and is never logged.
2. Connector ↔ record store or records mock: network. HTTPS with TLS 1.2 or higher; the user's own delegated token (a run-bound mock token in simulated mode); the data-class filter runs before anything is sent; an `http://` address is refused.
3. F-002 mock-control: unchanged loopback test boundary; the records mock shares its run manager and tokens.
4. Answer key: read by tests only; never by the mock or the hub.

**Data flows**

1. The web app's request id reaches the gateway, which calls CON-08 with the signed-in user's identity and that id.
2. CON-08 maps canonical fields to Dataverse columns (one mapping file), drops any field whose class SYS-006 may not receive, and calls the store with the id as `x-ms-client-request-id`.
3. The store (or mock) applies scope, clearance and column security for that user and the record rules RS-01 to RS-13 (RS-13 refuses any change of a record's scope or sensitivity after creation); it returns only rows the user may see, with secured columns empty.
4. CON-08 validates every reply against the contract, maps it back and returns a shared result. Nothing is cached, queued or copied.
5. At mock start, the run manager loads `sys-006.json`, refuses it if its pack version differs from the current pack, and re-bases its dates.

**Sequence 1: create a record as the signed-in user, with failure paths**

```text
Gateway -> CON-08: createRecord(table, fields) as user U, request id R
CON-08 -> CON-08: refuse if identity is a service; map; filter data classes; new id N
CON-08 -> Store: PATCH /{set}(N), If-None-Match: *, x-ms-client-request-id: R
Store -> Store: check U's privileges and rules RS-01..RS-08
Store --> CON-08: 204
CON-08 --> Gateway: success {id N, version}

Failure: rule broken
Store --> CON-08: 400 "SRIH:RS-03:srih_sensitivity"
CON-08 --> Gateway: bad_data, fieldName = sensitivity; nothing saved

Failure: the store was unavailable or throttled, so the same call repeats (never after a timeout, see sequence 4)
CON-08 -> Store: PATCH /{set}(N), If-None-Match: * (repeat, same N)
Store --> CON-08: 412 (N already exists, an earlier attempt was applied)
CON-08 -> Store: GET /{set}(N)
Store --> CON-08: 200 (row holds the values sent)
CON-08 --> Gateway: success (saved once); if the row holds other values, conflict
```

**Sequence 2: keyword search**

```text
Gateway -> CON-08: searchRecords("keyword") as U
CON-08 -> Store: POST /api/search/v2.0/query (seven tables, top <= 100, skip = cursor)
Store -> Store: match only rows U may see and columns U may read (never opinion columns, restricted free text or archived rows)
Store --> CON-08: 200 { Count (visible rows only), Value: [ {Id, EntityName, display column} ] }
CON-08 --> Gateway: hits, count and nextCursor (no hidden row, no hidden-field match, no count that includes hidden rows)

Failure: keyword over 100 characters
CON-08 --> Gateway: bad_data; nothing sent
```

**Sequence 3: save while throttled**

```text
CON-08 -> Store: PATCH ...
Store --> CON-08: 429, Retry-After: S
CON-08 -> CON-08: wait at least S (with back-off); retry if within the call budget
CON-08 -> Store: PATCH ... (same id or version)
Store --> CON-08: 204
CON-08 --> Gateway: success (saved once)

Failure: retries run out, or S exceeds the remaining budget
CON-08 --> Gateway: throttled, retryAfter S; nothing reported saved; nothing queued
```

**Sequence 4: save while slow**

```text
CON-08 -> Store: PATCH ...
Store -> Store: 10-second delay (slow mode)
CON-08 -> CON-08: attempt time limit (8 s, proposal) reached
CON-08 --> Gateway: timeout; never reported saved; nothing kept; the write is not retried inside the call (its outcome is unknown)
Note: a real store may still commit late; a repeat of the same call then completes once (DEC-F005-10, decided: never reported saved unless saved, never saved twice)
```

**Sequence 5: save while the store is down**

```text
CON-08 -> Store: PATCH ...
Store --> CON-08: 503 (repeated)
CON-08 -> CON-08: each call retries twice (500 ms doubling, with jitter); after 5 consecutive calls that ended unavailable or timed out, open the circuit for 30 s (proposal)
CON-08 --> Gateway: unavailable; row not in the store; nothing queued or copied
Gateway -> CON-08: next call while open
CON-08 --> Gateway: unavailable at once; no request sent
```

**Sequence 6: read a record the user may not see, and a hidden field**

```text
Gateway -> CON-08: readRecord(table, id) as U
CON-08 -> Store: GET /{set}(id)?$select=...
Store --> CON-08: 404 (same reply as a missing record)
CON-08 --> Gateway: not_found; no field of the record

Visible record, U without the opinion column profile
Store --> CON-08: 200 with srih_notes = null
CON-08 --> Gateway: record with notes empty

Change history of a record U may not see (or that does not exist)
Gateway -> CON-08: readChangeHistory(table, id) as U
CON-08 -> Store: GET /audits?$filter=_objectid_value eq id
Store --> CON-08: 404 (the same body as for a missing record; never an empty list)
CON-08 --> Gateway: not_found; no entry

Failure: conflict on change
Gateway -> CON-08: updateRecord(table, id, oldVersion, changes)
Store --> CON-08: 412 (version out of date)
CON-08 -> Store: GET /{set}(id) (does it already hold these values?)
CON-08 --> Gateway: conflict; the earlier change stays
```

**Sequence 7: records mock start**

```text
Root command -> Mock suite: start mock-control and records mock (one process, one run manager)
Records mock -> Seed loader: load sys-006.json
Seed loader -> Seed loader: compare packVersion with data/synthetic/generated/pack.json
Seed loader --> Records mock: seed accepted
Records mock -> Records mock: make throw-away TLS certificate; listen on 127.0.0.1:3443 (TLS >= 1.2)
Mock suite --> Root command: ready (within 5 minutes)

Failure: seed from another pack version, missing openssl, or contract mismatch
Mock suite --> Root command: unsuccessful exit; no ready result
```

**Sequence 8: change a record's scope or sensitivity after creation (refused)**

```text
Gateway -> CON-08: updateRecord(table, id, version, { sensitivity: "restricted" }) as U
CON-08 -> CON-08: scope or sensitivity in the changes
CON-08 --> Gateway: bad_data, fieldName = sensitivity, ruleId RS-13; no request sent; nothing saved

Failure path: a writer other than CON-08 (a flow, an import, a direct call) tries the same change
Writer -> Store: PATCH /{set}(id), If-Match: version, { srih_sensitivity: ... }
Store --> Writer: 400 "SRIH:RS-13:srih_sensitivity"; values, children and links unchanged
Note: who may change a scope or level, and the cascade to children and links, is designed in F-006
```

**Decisions that change this view, with their state**: DEC-F005-01 (scope of reference rows) decided; DEC-F005-02 decided (a new backlog feature builds the real solution and rules before the first sandbox run); DEC-F005-06 decided (RS-13); DEC-F005-05 (rate limit) open, before G4; DEC-F005-15 (vendor details to confirm) decided, a person confirms before G4. Full list: `specs/005-record-store-connector-and/plan.md`.

**Changed by F-006 (built in simulated mode):** sequence 8's "who may change a scope or level" is answered by F-006 sequence 3: a plain `PATCH` stays refused by RS-13, and the only way is the bound action `srih_ChangeScopeAndSensitivity`. The overlay contract calls it RS-14, an id F-008's table privileges already use; CR-F006-02 decides which one moves.

## F-006 access model

**Status:** Built at the F-006 implement stage, in simulated mode only; checked against the code at T104 (2026-12-04). Open tasks are listed in `specs/006-access-model/tasks.md`. **Source:** `specs/006-access-model/` (spec G2-approved; plan, research, data model, contracts, ADR-001 to ADR-006, all six still `proposed`). Everything runs in simulated mode on loopback with synthetic data. Access results are early warning until the real Dataverse solution exists (DEC-F005-02, DEC-F006-17).

**What is built** (**Observed** in the code at T104):

- `packages/access-model/`: the one access decision. Pure, no network.
- `services/bff/src/access/`: `access-controlled-records.ts`, the only way BFF code reaches records. It joins `access-request.ts` (the caller and the settings read), `record-facts.ts` (facts and masking), `access-logging-steps.ts` (entries and events), `access-reads.ts`, `access-changes.ts` and `access-scope-change.ts`. Also `access-log.ts` (write, hold, query) with `access-log-query.ts`, `access-log-gaps.ts` and `access-log-view.ts`; `refusal-log.ts`; `security-events.ts` and `security-event-outbox-sender.ts`; `access-settings-reader.ts`.
- `services/bff/src/api/`: `me-access-route.ts`, `access-settings-routes.ts`, `scope-change-route.ts`, `access-log-routes.ts` (with `access-log-request.ts`), `access-report-export.ts` (with `access-report-export-route.ts` and `access-report-csv.ts`), `idempotent-replies.ts`, `access-request-validation.ts`. `services/bff/src/server.ts` serves seven F-006 routes: `GET /api/v1/me/access`, `GET /api/v1/access/settings`, `PUT /api/v1/access/settings/{key}`, `POST /api/v1/access/settings/impact`, `POST /api/v1/records/{table}/{id}/scope-change`, `GET /api/v1/access-log/entries` and `POST /api/v1/access-log/exports`.
- **No route reads, lists, searches, exports or changes records.** Those operations are in `AccessControlledRecords`, called in process. The routes that will call it belong to later features. F-006's tests call it directly (`tests/support/access-world.ts`).
- Start: `services/bff/src/start-backend.ts` takes the access services from its caller. `scripts/start-local.ts` (`npm run start:local`) passes `createSimulatedAccessServices` from `scripts/simulated-access-services.ts`. That function builds them in simulated mode only. In any other mode it builds none, and every F-006 route answers 503. `scripts/start-background-simulated.ts` gives the background service `createAccessDecisionSource` over the seeded setting rows.
- CON-08 (`connectors/record-store/`): `changeScopeAndSensitivity` and `listAccessLogEntries` as the signed-in user; `appendAccessLogEntry` and `countRecords` as the backend service identity only.
- Records mock (`mocks/record-store/`): RS-09 and RS-10 worked out from the seeded settings (`access-settings-copy.ts`, `owning-team.ts`, `role-rights-copy.ts`); F-006's bound action (`scope-change.ts`) with held moves (RS-16); the access log table (RS-15: `record-rules.ts`, `access-log-list.ts`); the count-only read (RS-17, `operations.ts`).
- Background service: `services/background/src/adapters/access-decision-source.ts`.
- Platform check: `scripts/access/check-platform-match.ts` (`npm run check:access-platform`). In simulated mode it compares the settings with the records mock's description. It always prints "sandbox: not run".

**F-006 containers (simulated mode)**

```text
+-------------+ token (groups claim), +----------------------------------------+       +---------------------------+
| Web app     | request id            | BFF (services/bff)                     | decide| packages/access-model     |
| (F-010; it  | --------------------> |  F-004 auth (unchanged, runs first)    | ----> | (pure: rights table,      |
| does not    |  seven F-006 routes;  |  F-006 routes (api/)                   |       |  visibility, masking,     |
| call        |  no records route     |  AccessControlledRecords (access/):    |       |  receipts, link rule)     |
| /me/access  |                       |  settings read, decide, mask, log,     |       +-------------^-------------+
| yet)        |                       |  send event                            |                     | decide
+-------------+                       +----+---------------------+-------------+                     |
                                           |                     | after the entry     +-------------+-------------+
            as the user; log writes and    |                     v                     | Background service        |
            impact counts as the backend   |      +----------------------------+       | job actions (FR-025)      |
            service identity (create-only, |      | SecurityEventSender        |       | settings rows injected:   |
            count-only)                    |      | (adapter over F-008's      |       | seeded rows in the        |
                                           |      |  enqueueSecurityEvent; an  |       | simulated start; no store |
                                           |      |  in-process outbox in the  |       | read as the caller yet    |
                                           |      |  simulated start)          |       +---------------------------+
                                           v      +----------------------------+
                              +--------------------------+
                              | CON-08 record store      |
                              | connector                |
                              +------------+-------------+
                                           | HTTPS >= TLS 1.2; the user's mock token, or the service
                                           | persona's run-bound mock token (simulated mode only)
                                           v
+-----------------------------------------------------------------+    +-----------------------------+
| Records mock (copy of the rules): RS-09/RS-10 from the seeded   |    | SYS-006 Dataverse, sandbox  |
| settings; F-006 bound action "RS-14" (id clash, CR-F006-02)     |    | by a person; real security  |
| with held moves RS-16; access log table RS-15; count-only read  |    | roles, column profiles      |
| RS-17; srih_setting rows; srih_accesslogentry                   |    |                             |
+-----------------------------------------------------------------+    +-----------------------------+
```

Corrections made at T104 (was / now): the web app was drawn calling `/me/access`; no file under `apps/` calls it yet. The background service was drawn reading settings through CON-08 as the caller; it reads injected rows, and the store read waits for the on-behalf-of exchange. The event sender was drawn as a test stand-in; it is the outbox adapter `security-event-outbox-sender.ts`, and the simulated start queues events in an in-process outbox that nothing dispatches (**Observed**, `scripts/simulated-access-services.ts`).

**Trust boundaries**

1. Browser ↔ BFF: the token's `groups` claim is the only source of roles, scopes and clearance (D2). A query string is refused on every route but `GET /api/v1/access-log/entries`. A body is refused where the route takes none; where it takes one, it is at most 4,000 characters of JSON and an undeclared property is refused (400). So a role, scope, clearance or user id sent by the caller is never read (`server.ts`, `access-request-validation.ts`).
2. BFF ↔ `packages/access-model`: in process and pure; no network, no clock.
3. BFF ↔ CON-08 ↔ store: network, HTTPS. The signed-in user's own token for every user operation; the store enforces scope, clearance and column security again (two layers, ADR-005). The one exception: the backend service identity may create an access log entry and run the count-only impact query, and the store refuses it everything else (DEC-F006-20). The connector refuses a user's context on those two operations, and a service context on every other one (`connectors/record-store/port.ts`, `createServiceCallContext`).
4. Background service ↔ settings: the background service imports the BFF's settings reader and refusal log in process. It reads whatever settings store it is given. A store read as the caller in a client environment is not built (on-behalf-of exchange; `S/implementation-notes.md`, build round 4 item 9).
5. BFF → `SecurityEventSender`: one way; events carry no field value; a failure never undoes the log entry.
6. Simulated start: the records mock accepts the service persona's run-bound token only in simulated mode (T-LOG-11). `createSimulatedAccessServices` returns nothing outside simulated mode. The sandbox token source, the on-behalf-of exchange, is **not built**: there is no sandbox path for F-006 yet.
7. Answer key: read by tests only.

**Data flows**

1. Every request: F-004's checks first. Then each `AccessControlledRecords` operation, and each F-006 route, lists the `srih_setting` table as the user and keeps the seven access keys (no cache). The user's access is worked out from the token groups and those rows. Settings that cannot be read, or that fail the check, give no role (AM-10).
2. The role step runs before any record call. The store returns rows already filtered and masked; the BFF checks each row again with the hub's own rule (the second check) and masks hidden fields itself. A change to an existing record reads the record's facts as the user and decides before anything is written.
3. A read that returns a restricted record, a record in a ring-fenced scope or an opened opinion field writes one access log entry **before** the reply. More than 100 ids are written as linked parts, so every id is held. Every export, change, settings change, scope change, refusal (a user with no role included) and log read writes an entry too. **The backend service identity writes the entry** (create-only), so logging never depends on the caller's rights; the acting user is a field of the entry. A general read whose entry cannot be written is held in an in-memory queue of at most 50; a full queue, or a reply with a sensitive or restricted record, fails closed.
4. Not logged (**Observed**): a 400 for input outside the contract's limits; a 422 for a settings change that would leave the settings incomplete (an open reviewer decision, T124 item 2); a 400 for a scope change asked on a child or a link.
5. After the entry is written, its events go to the sender: `record.read`, `record.export`, `permission.change` (settings change, scope change), `admin.action` (repair) or `access.denied` (refusal). An allowed create, edit, archive, approve or log read sends none. The event key is `access:<logEntryId>:<partNumber>:<scope>`, one event per scope of the records (`security-events.ts`).

**Sequence 1: list records with a logged read, with failure paths** (built in `access-reads.ts` `listRecords`, `access-logging-steps.ts` `logReturnedRows`, `access-log.ts`)

F-006 has no HTTP route for records (see "What is built"). The caller is a later feature's route, or a test, holding `AccessControlledRecords.forCaller(...)` for the verified caller. The reply is a connector result: a value, or a failure category that the calling route turns into a status.

```text
Caller -> AccessControlledRecords: list(table, query) for verified caller U (token groups G, request id R)
ACR -> CON-08: listRecords(srih_setting) as U; keep the seven access keys
CON-08 --> ACR: rows; checkSettings = complete
ACR -> access-model: accessOf(G, settings) -> roles, scopes, clearance per scope, column profile
ACR -> ACR: role step (some role grants view on the table's class); a filter on a hidden field -> bad_data naming it
ACR -> CON-08: listRecords as U
CON-08 --> ACR: visible rows only, hidden fields null (store)
ACR -> access-model: canSee + mask each row (second check); loggedReadOf -> logged (2 restricted rows)
ACR -> CON-08 (backend service identity, create only): appendAccessLogEntry {read, allowed, receipt, actingUser U, ids, count 2, part 1 of 1}
CON-08 --> ACR: 204 (the store sets time and writer); held entries, if any, are written now with lateWrite=true
ACR -> Sender: record.read (detail door, requestId, rows=2)
ACR --> Caller: success, the page

Failure: settings unreadable, unusable or incomplete
ACR -> access-model: accessOf(...) on unusable settings -> no role
ACR -> CON-08 (service identity): entry {read, refused, receipt role}; Sender: access.denied
ACR --> Caller: not_allowed (on the routes, only the repair of sequence 4 stays open)

Failure: the log entry cannot be written (a sensitive or restricted record in the reply)
CON-08 --> ACR: failure (or timeout)
ACR --> Caller: log_unavailable; no row is returned; diagnostic log_unavailable

Failure: the log entry cannot be written (general read: ring-fenced scope or opinion field only)
ACR -> AccessLog: hold the entry (in memory, at most 50 entries; a restart loses them)
ACR --> Caller: success, the page
Queue full -> diagnostic queue_full; log_unavailable; no row is returned

Failure: more than 100 logged records in the reply
ACR -> CON-08: linked entries part 1 of n ... n of n (each at most 100 ids, count = the total); a part fails -> as the two cases above

Failure: a hub-wide sensitive or restricted record, user not cleared to that level
ACR -> access-model: canSee (clearance tested for hub-wide too) -> false; the row is dropped (for read by id: not_found, as for a missing record)

Failure: the sender fails
Sender --> ACR: error (outbox unreachable)
ACR -> ACR: diagnostic event_send_failed (no payload); the entry stays
ACR --> Caller: success, unchanged

Failure: a row the hub rule refuses comes back from the store
ACR -> ACR: drop the row; diagnostic access.mismatch; it is never shown
```

Search, the change feed, the change history and read by id follow the same steps (`access-reads.ts`). A search hit is read again as the user to get its facts, and kept hits are logged per table. The search total is the visible hits of the page only (an **Assumption** in the code, FR-029).

**Tests that exercise sequence 1:** `tests/security/access-log-unavailable.test.ts` (T-LOG-07, T-LOG-12 queue of 50 and lateWrite), `tests/integration/access-log-entries.test.ts` (T-LOG-02 logged reads, T-LOG-14 linked parts), `tests/security/access-hidden-fields.test.ts` (masking, the second check), `tests/security/access-visibility-routes.test.ts` (T-VIS-01 to T-VIS-03 hub-wide clearance, `access.mismatch`), `tests/security/access-search-logging.test.ts` (search hits), `tests/security/access-events-and-receipts.test.ts` (T-EVT-02 failing sender), `tests/security/access-fail-closed-and-repair.test.ts` (T-FC-01 unusable settings).

**Sequence 2: refused request (no role, or action not allowed)** (built in `access-reads.ts` `exportRows`, `access-logging-steps.ts` `refuse`, `refusal-log.ts`, `server.ts`, `me-access-route.ts`)

```text
Caller -> AccessControlledRecords: exportRows(table, query) as U (role engager; every row is a colleague's record)
ACR -> CON-08: listRecords as U; second check
ACR -> access-model: decideAction(export, record facts) per row -> all refused (the decision gives the receipt)
ACR -> CON-08 (backend service identity): entry {export, refused, receipt, actingUser U, recordCount 0, detail door=backend-for-frontend;requestId=R}
ACR -> Sender: access.denied (detail door, requestId, refusal=<receipt>)
ACR --> Caller: failure not_found, no rows
   # As built, a refused read-type operation (read, list, search, changesSince, readChangeHistory, export) is answered
   # not_found, so nothing shows that the record exists; no role, and a refused change, are answered not_allowed
   # (`categoryOf` in access-logging-steps.ts).
Partial export (some rows allowed): only the allowed rows; one allowed export entry whose detail adds refusal=<receipt>

Failure: the user holds no role (no hub group, or a group that maps to no role)
Web -> BFF: any /api route; F-004 refuses the verified token (no hub group)
BFF -> CON-08 (backend service identity): entry {read, refused, receipt role, actingUser U}   # logging does not depend on the caller's rights
BFF -> Sender: access.denied
BFF --> Web: 403 not_allowed
   (GET /api/v1/me/access does the same when the token's groups map to no role under the settings)
   (a token that fails verification names nobody, so no entry is written for it)

Failure: the record is out of scope, above clearance or missing
ACR --> Caller: not_found (one answer for all three); entry receipt scope, record as sent

Failure: the table or id sent does not match the table-name or uuid pattern
ACR -> CON-08: entry with recordTable / recordIds = invalid:<length>, receipt scope (same as the three cases above)

Failure: the entry cannot be written
ACR --> Caller: log_unavailable (the refusal still stands; nothing returned); on a route, 503 log_unavailable
```

**Tests that exercise sequence 2:** `tests/security/access-role-matrix.test.ts` (T-ACT-02, the refused export of a colleague's record), `tests/integration/access-me-route.test.ts` (T-ROLE-03, T-LOG-10 a user with no role), `tests/security/access-events-and-receipts.test.ts` (T-RCP-02, T-RCP-03 alike refusals and `invalid:<length>`), `tests/security/access-injection.test.ts` (T-INJ-01, T-TOK-02), `tests/security/access-export-create-log.test.ts` (partial export), `tests/integration/access-log-entries.test.ts` (T-LOG-03 an administrator's refused read names the role).

**Sequence 3: change a record's scope or sensitivity** (built in `scope-change-route.ts`, `access-scope-change.ts`, CON-08 `changeScopeAndSensitivity`, mock `scope-change.ts`)

The bound action is `srih_ChangeScopeAndSensitivity`. The overlay contract names its rule RS-14, but F-008's merged mock already uses RS-14 for its table privileges. Neither is renamed until CR-F006-02 is decided (`specs/006-access-model/change-requests.md`). Here "RS-14" means F-006's bound action.

```text
Web -> BFF: POST /api/v1/records/interactions/{id}/scope-change, Idempotency-Key K, {version, scope retail-facing, sensitivity sensitive} as S&E lead L
BFF -> BFF: input limits (table a no-parent business table, id a uuid, K a uuid, only the three properties)
BFF -> BFF: a repeat of K by L -> the first reply again, with no decision, store call, entry or event
BFF -> CON-08: settings read as L; readRecord(facts) as L
BFF -> access-model: decideScopeChange(L, facts, target) -> allowed (sees the record; se_lead; holds the target scope; cleared to the new level there)
BFF -> CON-08: changeScopeAndSensitivity(...) as L, If-Match version, LogRequestId R, LogDetail
CON-08 -> Store: POST .../srih_ChangeScopeAndSensitivity {Scope, Sensitivity, LogRequestId R, LogDetail}   (sent once, never retried)
Store -> Store: its own copy of the rule (se_lead, target scope held, cleared), then one step:
                record, 2 children, 3 links re-set by RS-03, one held IncompleteMove for each linked Document (1, RS-16),
                and the access log entry {scope-change, allowed, old/new scope and level, childrenReset 2, linksReset 3, documentsHeld 1}
Store --> CON-08: 200 {ChildrenReset 2, LinksReset 3, DocumentsHeld 1, Version, LogEntryId}
BFF -> Sender: permission.change, keyed on the LogEntryId the store returned   # the BFF writes no allowed entry of its own
BFF --> Web: 200 {id, version, scope, sensitivity, childrenReset, linksReset, documentsHeld}
Later: the records mock shows the held Document only to users who see both the old and the new scope, until the move completes (RS-16).
       Completing the move is F-007's; the mock has a test hook for it (completeHeldMoves).
       Gap: a Document read does not carry moveStatus. The Web API contract has no column for it (contract gap; T074, T075 open).

Failure: the record is out of scope, above clearance or missing
BFF --> Web: 404 not_found; entry refused (receipt scope); access.denied; nothing changed
Failure: not an S&E lead, target scope not held, new level not cleared
BFF --> Web: 403 not_allowed; entry refused; access.denied; nothing changed
Failure: a child record or a link
BFF --> Web: 400 naming scope; no entry, no event (a child or link changes only with its parent)
Failure: stale version
Store --> CON-08: 412 -> conflict; BFF --> Web: 409 conflict; nothing changed; the BFF writes a failed entry
Failure: the store's own rule refuses (403 SRIH:RS-14:<column>)
CON-08 -> BFF: not_allowed; BFF --> Web: 403; the BFF writes a failed entry
Failure: the log entry cannot be written inside the action
Store -> Store: nothing changed (every row is checked before any is written)
Store --> CON-08: 503 SRIH:RS-14:srih_accesslogentryid -> log_unavailable; BFF --> Web: 503 log_unavailable; no entry, no event
Failure: a held move cannot be written inside the action
Store --> CON-08: 503 SRIH:RS-14:srih_incompletemoveid -> unavailable; BFF --> Web: 503 unavailable; nothing changed; the BFF writes a failed entry
Failure: timeout or throttled
CON-08 --> BFF: timeout | throttled, not retried; BFF --> Web: 503 "outcome unknown" (type unavailable); no entry (the store may already hold one); the reply is not kept for K
Failure: no scope-change port given to the BFF
BFF --> Web: 503 unavailable
```

**Tests that exercise sequence 3:** `tests/integration/access-scope-change.test.ts` (T-SCH-01 to T-SCH-06, Idempotency-Key, never repeated, event key from LogEntryId, input limits), `tests/integration/records-mock-scope-change.test.ts` (the mock's bound action, its refusals, RS-16 held moves, the service persona refused), `tests/security/access-log-unavailable.test.ts` (T-LOG-07 a scope change while the log cannot be written), `tests/unit/access-scope-change.test.ts` (`decideScopeChange`).

**Sequence 4: change an access setting (administrator), and repair**

Built in `access-settings-routes.ts`; the decision is `decideSettingsChange` in `packages/access-model/settings-change.ts`.

```text
Web -> BFF: PUT /api/v1/access/settings/identity.hubGroupScopes, If-Match v, Idempotency-Key K, {value} as admin A
BFF -> BFF: input limits (one of the seven keys; If-Match 1 to 100 characters; body {value} only, at most 4,000 characters)
BFF -> BFF: a repeat of K by A -> the first reply again, nothing more saved, logged or sent
BFF -> CON-08: list srih_setting as A (no cache) -> rows, checkSettings -> complete, so mode normal
BFF -> access-model: decideSettingsChange(A, A's token groups, current, key, value, normal)
access-model --> BFF: allowed (hub_administrator; complete result; no self-grant)
BFF -> CON-08 (backend service identity): entry {settings-change, allowed, settingKey, oldValueHash, newValueHash}   # before the save
BFF -> CON-08: updateRecord(setting, row, If-Match v, value) as A
BFF -> Sender: permission.change (target: the setting row's id, never the key text)
BFF --> Web: 200 {key, version, takesEffect: next-request, logEntry: written}

Failure: result incomplete (a scope and level with no owning team), or no group left mapped to hub_administrator
BFF --> Web: 422 incomplete_settings naming the key; nothing saved; no entry (open reviewer decision, T124 item 2)
Failure: the caller is not a hub_administrator, or the change gives A's own token a role, scope, clearance or column profile, or widens A's own access through another role A holds
BFF --> Web: 403; nothing saved; refused entry; access.denied (a second administrator makes the change)
Failure: the log cannot be written, normal running
BFF --> Web: 503 log_unavailable; nothing saved (the entry is written before the save)
Failure: the save fails (stale If-Match, or the store unavailable)
BFF -> CON-08 (service identity): a failed entry after the allowed one; BFF --> Web: 409 conflict | 503 unavailable

Repair (the settings are unusable before the call, and the caller's token holds identity.repairAdministratorGroupId)
Web -> BFF: GET /api/v1/access/settings -> allowed to the repair group while the settings are unusable: {state, settings, versions, problems}
Web -> BFF: PUT .../identity.hubGroupRoles
BFF -> access-model: decideSettingsChange(..., mode repair, lastValidVersions undefined, repairGroupId)
   allowed only if the value maps the repair group to hub_administrator and nothing else
   GAP: the other repair, "restore the last saved valid version", is always refused (403, logged): the change history holds
   no values, so the BFF has no last valid version to pass (CR-F006-01, awaiting a decision)
BFF -> CON-08: save the row as the caller   # a repair is saved first, then logged (D5)
BFF -> CON-08 (service identity): entry {repair, allowed, detail ...;action=repair_map_group}
BFF -> Sender: admin.action, detail action=repair_map_group (action=repair_restore once a restore is possible)
   SYS-011 raises the single-event alert access_repair (T116, mocks/sys-011-security-monitoring/rules/access-repair.ts)
BFF --> Web: 200 {..., logEntry: written}
Failure: the entry write fails after the save
BFF -> AccessLog: hold the entry; reply 200 {logEntry: held-for-late-write} (no logEntry property when the queue is full)
Later: the next successful entry write also writes the held one with lateWrite=true;
       until then a reviewer's period query shows the change as outcome gap (from the setting row's change history; sequence 5)
Failure: the save fails -> a failed repair entry; 409 conflict | 503 unavailable
Failure: any other change in repair mode
BFF --> Web: 403; nothing saved; refused entry; access.denied

Impact preview (administrator)
Web -> BFF: POST /api/v1/access/settings/impact {key, value}   (any key but access.sensitivityLevels)
BFF -> CON-08: list srih_setting as the caller; not hub_administrator -> 403, refused entry, access.denied
BFF -> CON-08 (backend service identity): countRecords for each business table x 4 scopes x 3 levels; count only, no row
BFF -> access-model: previewSettingsImpact(...) -> four totals; user totals from the seeded users in simulated mode, null elsewhere; no directory call
BFF --> Web: 200 {usersGainingAccess|null, usersLosingAccess|null, recordsBecomingVisible, recordsBecomingHidden}
Failure: the current or proposed settings incomplete -> 422 naming the key
Failure: any one count fails -> 503 unavailable, no totals (never a partial sum)
```

**Tests that exercise sequence 4:** `tests/integration/access-settings-routes.test.ts` (T-SET-01 to T-SET-10), `tests/security/access-fail-closed-and-repair.test.ts` (T-FC-01, T-FC-03 map-repair-group and the restore refused while CR-F006-01 is open, T-FC-04), `tests/security/access-events-and-receipts.test.ts` (SC-018 one admin.action per repair), `tests/security/access-log-unavailable.test.ts` (T-LOG-07 a settings change while the log is down), `tests/integration/access-log-routes.test.ts` (T-FC-02 gap until the late write), `tests/integration/access-impact-route.test.ts` (T-IMP-01, T-IMP-02), `tests/unit/siem-rules/access-repair-rule.test.ts` (the access_repair alert).

**Sequence 5: "who saw what" (compliance reviewer)**

Built in `access-log-routes.ts`, `access-log-request.ts`, `access-log-query.ts`, `access-log-gaps.ts`, `access-report-export.ts`; CON-08 `listAccessLogEntries`; mock `access-log-list.ts` (RS-15).

```text
Web -> BFF: GET /api/v1/access-log/entries?record=srih_interaction:{id}[&cursor&pageSize<=100] as reviewer C
BFF -> BFF: input limits (only record, from, to, cursor, pageSize; each once)
BFF -> CON-08: list srih_setting as C -> C's roles; compliance_reviewer held
BFF -> CON-08: listAccessLogEntries as C (never the service identity): $filter on table and id, $orderby createdon asc, $top <= 100
Store -> Store: RS-15: only a compliance_reviewer lists entries; the service identity and every other user get 403
CON-08 --> BFF: entries (each checked against the overlay contract)
BFF -> CON-08 (service identity): entry {log-read, allowed, receipt role, queryRecord, entriesReturned n}   # what was asked and how many, never the content
BFF --> Web: 200 {entries in time order, nextCursor?} (linked parts of one request are separate lines; every id is held)
   # no event for an allowed log read (an Assumption in the code: EV-010 expects none)

Period query: ?from=...&to=... ; the BFF also reads the change history of each srih_setting row as C,
   and each settings change with no matching allowed settings-change or repair entry is listed with outcome gap
   (the matching rule is an Assumption in access-log-gaps.ts)

Failure: the caller is not the reviewer
BFF -> CON-08 (service identity): entry {log-read, refused, receipt role | action, the query asked}; Sender: access.denied
BFF --> Web: 403 not_allowed (503 log_unavailable if that entry cannot be written)
Failure: the store cannot list entries or the change history
BFF -> CON-08 (service identity): entry {log-read, failed, entriesReturned 0}; BFF --> Web: 503 unavailable
Failure: the log-read entry cannot be written
BFF --> Web: 503 log_unavailable; no entry is returned
Failure: a cursor that is not one the BFF issued -> 400 naming cursor

Export (paged): Web -> BFF: POST /api/v1/access-log/exports, Idempotency-Key K, {record | from, to, continuationToken?} as reviewer C
BFF -> BFF: more than 10 export calls a minute by C -> 429 with Retry-After (checked first)
BFF -> BFF: C's role decided afresh on every call; the continuation token is a position bound to C and the query, never an authorisation
BFF -> CON-08: listAccessLogEntries as C, in store pages of 100, up to 10,000 entries for this report page (stored entries only, no gap lines)
BFF -> CON-08 (service identity): entry {export, allowed, receipt role, page n, recordCount = lines in the page}; Sender: record.export
BFF --> Web: 200 text/csv; X-Continuation-Token when more remain
Failure: the caller is not the reviewer -> 403, refused export entry, access.denied
Failure: a token from another caller or another query -> 400 naming continuationToken
Failure: the store cannot list -> 503 unavailable
Failure: the page entry cannot be written -> 503 log_unavailable; no page is returned
```

**Tests that exercise sequence 5:** `tests/integration/access-log-routes.test.ts` (T-LOG-08, T-LOG-09, input limits, T-FC-02 gaps), `tests/integration/access-report-export.test.ts` (T-EXP-01 to T-EXP-03), `tests/integration/access-log-entries.test.ts` (T-LOG-14 who saw what finds every id of linked parts), `tests/security/access-log-integrity.test.ts` (T-LOG-05, T-LOG-06, T-LOG-11 RS-15 and the service identity), `tests/integration/records-mock-access-log.test.ts` (the mock's RS-15).

**Sequence 6: background job action (F-012, FR-025)**

Built in `services/background/src/adapters/access-decision-source.ts` and `services/background/src/domain/trigger-policy.ts`.

```text
Caller -> Background service: manual trigger, send-back or discard with token T (verifier gives callerKind, userId, T.groups)
Background -> AccessDecisionSource: mayTakeJobAction(T.groups, userId, action)   (a person; scenario-engine and test-runner keep F-012's simulation rule)
AccessDecisionSource -> settings store: list the srih_setting rows (the BFF's own reader, R-02); access-model accessOf, decideAction(edit, configuration)
AccessDecisionSource --> Background: allowed (hub_administrator)
Failure: not a hub administrator, or no groups claim -> refused; F-012's audit-log port records it.
         When the source is given a refusal log, it also writes a refused entry {job-action, door=background-service}
         with the service identity and sends access.denied. The simulated start gives it none, so there the refusal is in F-012's log only.
Failure: settings cannot be read -> refused (fail closed, AM-10)
Failure: no AccessDecisionSource given to the service, or no user id -> every person refused (the caller kind alone never allows a job action)
```

As built (2026-12-04): the settings store is injected (`startBackgroundService({ access })`). `scripts/start-background-simulated.ts` passes `seededSettingsStore()` from `tests/support/seeded-access-settings.ts`, which lists the seeded rows; the tests do the same. A store read as the caller in a client environment waits for the on-behalf-of exchange, which is not built (`S/implementation-notes.md`, build round 4 item 9).

**Tests that exercise sequence 6:** `tests/unit/background-access-decision.test.ts` (T-BG-01, with a refusal log given), `tests/security/access-one-decision.test.ts` (T-ONE-01: the BFF and the background service agree), `tests/integration/access-started-backend.test.ts` (T120: the simulated starts, both the backend and the background service).

**Known gaps, stated plainly** (**Observed** at T104):

- A Document read does not carry `moveStatus`. The overlay contract has no Web API column for it, so nothing maps it (contract gap; T074, T075 open). The held move itself is built in the records mock (RS-16).
- The AM-16 restore ("the last saved valid version") is always refused, pending CR-F006-01. Only "map the repair group" works.
- The rule id RS-14 names two rules: F-008's table privileges and F-006's bound action. Neither is renamed until CR-F006-02 is decided.
- The sandbox on-behalf-of token exchange is not built. F-006 runs in simulated mode only; outside it every F-006 route answers 503.
- In the simulated start, security events stay in an in-process outbox; nothing dispatches them to SYS-011.
- The records mock reads the access settings from the seed file once per process and never again (`access-settings-copy.ts`, `role-rights-copy.ts`), not from the stored `srih_setting` rows. A settings change through the route therefore changes what the BFF decides, but not what the mock filters (**Inferred** from the code; no test was found that covers this case).
- `MOCK_VERSION` in `mocks/record-store/description.ts` is still `1.0.0`, and its `RULES` list does not list F-006's bound action, RS-15, RS-16 or RS-17. The D15 delta asks for 1.1.0 and those rules (`specs/006-access-model/connector-impact.md` §3).

**Decisions that change this view, with their state**: DEC-F006-01 to DEC-F006-18 were confirmed in plan feedback 1 except where it changed them (DEC-F006-02, -07, -08, -10, -12, -15). DEC-F006-19 to -21 (hub-wide clearance reading, backend service identity, held document moves) are proposals for G3 (`specs/006-access-model/plan.md`). DEC-F006-17 (real Dataverse solution) is open, carried from DEC-F005-02. CR-F006-01 (restore source) and CR-F006-02 (RS-14 id) wait for a decision; CR-F006-03 was accepted (`specs/006-access-model/change-requests.md`). ADR-001 to ADR-006 all read `proposed`.

## F-007 document store boundary

**Status:** Built at the F-007 implement stage; corrected against the code at T080 (changes listed in `specs/007-document-store-connector/implementation-notes.md`, §4a T080). **Source:** `specs/007-document-store-connector/` (spec approved at G2 and changed to apply its note; plan, data model, contracts, ADR-001 to ADR-004).

**F-007 containers (simulated mode)**

```text
+-------------+ request id  +---------------------------+ parent {table,id}  +---------------------------+
| Web app     | ----------> | BFF documents gateway     | -----------------> | BFF records gateway       |
| (no screen  |             | services/bff/src/documents|   (as the user)    | -> CON-08 -> records mock |
|  in F-007;  |             +-------------+-------------+ <- scope, level -- +---------------------------+
|  F-024)     |                           | port call, user token, parent values (server-side only)
+-------------+                           v
                             +---------------------------+  applyLabels / readLabels  +---------------------------+
                             | CON-05 document store     | -------------------------> | CON-12 audit and labels   |
                             | connectors/document-store |   (as the user)            | (F-008) -> labels mock    |
                             +------+-------------+------+                            +---------------------------+
                                    |             | HTTPS >= TLS 1.2; user token (service token for
                 uses F-002 <-------+             | folder set-up only)
                 connectors/shared                v
+----------------------+  seed sys-004 (pack 2.3.0)  +-------------------------------+   +--------------------------+
| Pack generator       | --------------------------> | Documents mock                |   | SYS-004 SharePoint Online|
| data/synthetic       |  (pack 2.4.0; sys-010 drive | mocks/document-store          |   | sandbox, by a person     |
+----------+-----------+  per scope, CR-F007-02)     | 127.0.0.1:3444, F-002 run mgr |   | (Australia)              |
           | answer key (tests only)                 +-------------------------------+   +--------------------------+
           v                                         contract: document-store-graph.openapi.yaml, read by connector AND mock
+----------------------+
| Test suites, probe   |
+----------------------+
```

**Trust boundaries**

1. Documents gateway ↔ CON-05 ↔ CON-12 port: in-process. The user's token crosses them and is never logged. The parent's scope and sensitivity come from CON-08 on the server, never from the browser.
2. CON-05 ↔ SharePoint or the documents mock: network, HTTPS with TLS 1.2 or higher. The user's delegated token for every user operation; the service token (`Sites.Selected`, proposed) only for folder set-up (SIM §3.2 "folder set-up only"; SIM-CON-06; NFR-SEC-A11). The removal of an old item inside a cross-scope move is the user's own `DELETE`, after the user's remove check (DS-10); the documents mock refuses a service-token `DELETE`. The data-class filter runs before sending. The pre-authenticated download address is followed once and never leaves the connector.
3. F-002 mock-control: unchanged loopback test boundary; the documents mock shares its run manager and tokens.
4. Answer key: tests only.

**Data flows**

1. The gateway takes `{table, recordId}` for the parent, reads the parent through the records gateway as the user, and calls CON-05 with the parent's scope and sensitivity, the user's token and the request id.
2. CON-05 checks the user can open the target folder (and the old folder for a move), then that the folder's scope and level equal the parent's; then it calls SharePoint as the user, with the request id as `client-request-id`.
3. After a store or move, CON-05 calls CON-12 `applyLabels` with the label the mapping gives; on reads it calls `readLabels` and reports a mismatch.
4. Nothing is cached, queued or copied by the connector. The hub's Document record (with `driveId` and `driveItemId`) is saved by the storing feature through CON-08 (F-018, F-024).
5. Audit (FS-ACC-08, D5; tasks feedback 1/2 item 2): in simulated mode the documents mock records one audit event per read (`FileAccessed`), download (`FileDownloaded`), store and move step (`FileModified`) in the SYS-010 mock's per-run store for the same run, in F-008's `AuditLogRecord` shape, with the request id in the event id (`DOC-{client-request-id}-{nn}`); a label change is recorded the same way when the SYS-010 mock changes the label. CON-12's audit read returns these events; CON-05 keeps no access log.

**Sequence 1: store a file, with failure paths** (built in `services/bff/src/documents/documents-gateway.ts`, `connectors/document-store/document-store-connector.ts` `storeDocument`, `store-once.ts`, `access-checks.ts`)

```text
Gateway -> CON-08 (records gateway): readRecord(parent) as U          => scope N, sensitivity S
Gateway -> CON-05: storeDocument(hubDocumentId H, parent{N,S}, target{N,S}, file) as U, request id R
CON-05 -> SharePoint: GET /drives/dN/items/fS (target folder) as U
SharePoint --> CON-05: 200
CON-05 -> CON-05: parent == target? one parent? size <= 4 MiB? filter data classes
CON-05 -> SharePoint: PUT /drives/dN/items/fS:/H--name:/content?conflictBehavior=fail (client-request-id R)
SharePoint --> CON-05: 201 item I
CON-05 -> SharePoint: PATCH /drives/dN/items/I/listItem/fields {kept general, sensitive, restricted fields} as U
                      (only when at least one field is kept; convergence feedback 1 item 2)
SharePoint --> CON-05: 200
CON-05 -> CON-12: applyLabels({dN, I}, label(S)) as U
CON-12 --> CON-05: ok
CON-05 --> Gateway: stored, pointer {dN, I, ...}

Failure: U may not open the folder (or it does not exist)
SharePoint --> CON-05: 404 ;  CON-05 --> Gateway: forbidden; nothing sent; no bad-data detail
Failure: target differs from parent
CON-05 --> Gateway: bad_data, fieldName target.sensitivity; nothing stored
Failure: repeat after an unknown outcome
SharePoint --> CON-05: 409 nameAlreadyExists ; CON-05 -> SharePoint: GET .../fS:/H--name ; same size and hash => stored (once)
Failure: the list item fields call fails (after the file is stored)
SharePoint --> CON-05: 4xx/5xx ; CON-05 --> Gateway: that call's category; a repeat finds the file by name (409) and sets the fields again
Failure: label call fails
CON-12 --> CON-05: unavailable ; CON-05 --> Gateway: stored_label_not_applied (labelFailure unavailable)
Failure: throttled / slow / down
SharePoint --> CON-05: 429 Retry-After s -> wait >= s, retry within 30 s budget, else throttled
No reply in 8 s -> timeout (write not retried inside the call; a repeat leaves one file)
503 repeated -> unavailable; after 5 such calls the breaker opens for 30 s; nothing queued or kept
```

**Sequence 2: read, download and a hidden file** (built in `document-store-connector.ts` `readDocumentDetails`, `downloadDocument`; `graph-operations.ts` follows the 302 once)

```text
Gateway -> CON-05: readDocumentDetails({dN, I}) as U
CON-05 -> SharePoint: GET /drives/dN/items/I
SharePoint --> CON-05: 200 (parent path not inside _srih-move)
CON-05 -> CON-12: readLabels({dN, I}) as U   => label L
CON-05 --> Gateway: pointer, labelCheck matches | does_not_match
Download: GET .../I/content -> 302 Location (pre-authenticated) -> CON-05 follows once -> bytes to Gateway; Location never returned or logged

Failure: hidden or missing item, or an item inside _srih-move
SharePoint --> CON-05: 404 (same body)  /  item path inside _srih-move
CON-05 --> Gateway: not_found; nothing of the file
Failure: readLabels fails -> pointer with labelCheck unknown and the failure category
```

**Sequence 3: move within one library (change of level), with failure paths** (built in `document-store-connector.ts` `moveDocument`, `access-checks.ts`, `move-within-library.ts`)

```text
Gateway -> CON-05: moveDocument(H, from {dN, I}, parentNow{N, restricted}, target{N, restricted}) as U
CON-05 -> SharePoint: GET the from item I (shows U may open the old folder), GET target folder as U (both must open; else forbidden)
CON-05 -> CON-05: target == parentNow? (else bad_data); already in the target folder? -> moved, label applied again
CON-05 -> SharePoint: GET /drives/dN/items/fOld/permissions as U  (remove check DS-10: a write or owner role held by a group in U's token; else forbidden remove_not_permitted, nothing moved)
CON-05 -> SharePoint: PATCH /drives/dN/items/I {parentReference: fRestricted}
SharePoint --> CON-05: 200 (same item id I)
CON-05 -> CON-12: applyLabels({dN, I}, label(restricted)) as U
CON-05 --> Gateway: moved {dN, I}  (within 840 s of the request)

Failure: label call fails -> moved_label_not_applied; the next read reports does_not_match
Failure: move budget passes (e.g. 16 simulated minutes) -> timeout, never "moved"
Failure: target differs from parentNow -> bad_data naming the field; file not moved
```

**Sequence 4: move across scopes (copy, label, remove, promote), with failure at each step** (built in `document-store-connector.ts` `moveDocument`, `move-across-scopes.ts`, `move-repeat.ts`; event and alert in `documents-gateway.ts`)

```text
Gateway -> CON-05: moveDocument(H, from {dN, I}, parentNow{R, S}, target{R, S}) as U
CON-05 -> SharePoint: GET the from item I (dN), GET target folder (dR/fS) as U  (both must open)
CON-05 -> SharePoint: GET /drives/dN/items/fS/permissions as U  (remove check DS-10: U may remove from the old folder)
CON-05 -> SharePoint: GET children of dR/fS/_srih-move  (a file named H--... already copied?)  -> none
CON-05 -> SharePoint: POST /drives/dN/items/I/copy {parentReference: dR/_srih-move, name H--name} as U
SharePoint --> CON-05: 202 Location monitor ; poll every 2 s -> completed, resourceId J
CON-05 -> CON-12: applyLabels({dR, J}, label(S)) as U
CON-05 -> SharePoint: GET /drives/dN/items/I as U   (delete guard: its own name must start with H--; else bad_data field "from", no DELETE)
CON-05 -> SharePoint: DELETE /drives/dN/items/I as U   (the user's own removal; never the service)
SharePoint --> CON-05: 204   (journal: remove_old_item done; from here until promote the file is HELD, unreachable, hub status "moving")
CON-05 -> SharePoint: PATCH /drives/dR/items/J {parentReference: fS} as U   (promote; same id J)
CON-05 --> Gateway: moved {dR, J}; the storing feature updates the one Document record through CON-08

Each read, copy, delete and promote above is recorded by the documents mock as an audit event in the SYS-010 per-run store with request id R (data flow 5).
Never reachable in two places at any step (ring-fencing first). Any failed step is repeated inside the call: 500 ms, doubling, at most 30,000 ms, until 840,000 ms from the request.
Failure: U may not remove items from the old folder (remove check)
SharePoint --> CON-05: permissions without a write or owner role for U's groups ; CON-05 --> Gateway: forbidden, reason remove_not_permitted; no copy, nothing written, old item unchanged
Failure: the user's DELETE is refused (403, permission changed after the check) -> failedStep remove_old_item, holdState old_item_reachable (below)
Failure at copy / apply_label / remove_old_item, after the limit:
CON-05 --> Gateway: unavailable|timeout|<CON-12 category>, IncompleteMove{H, from, target, failedStep, holdState: old_item_reachable, journal}
State: old item {dN, I} is the one reachable place; staged copy J (if any) is reachable by no hub route
Failure at promote, after the limit:
CON-05 --> Gateway: unavailable|timeout, IncompleteMove{failedStep: promote, holdState: held_unreachable, journal}
State: the copy is HELD in the target folder's _srih-move; no route returns it; the hub shows the record as "moving"
Gateway -> F-008 events: one flow.failed event for every IncompleteMove, held or not (nine fields; detail step=<failedStep>;flowId=document-move; no file name or content);  Gateway -> F-006: one alert
Repeat (F-006's cascade, with the journal): old item 404 + journal step remove_old_item + staged copy present -> "removed by an earlier try" -> promote -> moved
Repeat with a 404 and no journal entry: a staged H--... copy in the target's _srih-move -> bad_data field "from"; no staged copy -> forbidden (same answer for hidden and missing, DS-09); nothing deleted, nothing promoted
Failure: the delete guard finds a from item whose name does not start with H-- -> bad_data field "from", no IncompleteMove, no DELETE
```

**Sequence 5: audience preview** (built in `document-store-connector.ts` `previewAudience`)

```text
Gateway -> CON-05: previewAudience(folder {R, S}) as U
CON-05 -> SharePoint: GET /drives/dR/items/fS/permissions as U
SharePoint --> CON-05: 200 [group-retail-facing-sensitive (write), ...]
CON-05 --> Gateway: groups only (user permissions dropped)
Failure: U may not open the folder (or it is missing) -> 404 -> forbidden
```

**Sequence 6: folder set-up for a scope (service), with drift** (built in `document-store-connector.ts` `setUpScopeFolders`, `folder-set-up.ts`, `folder-layout.ts`)

```text
Operator job -> CON-05: setUpScopeFolders(scope X) as SERVICE (simulated mode only until OI-02 is approved)
CON-05 -> CON-05: read document-folder-layout.json (version v)
CON-05 -> SharePoint: GET /sites/site/drives ; POST /sites/site/lists (library for X) if missing
CON-05 -> SharePoint: per level: GET children; POST folder if missing; POST _srih-move if missing; POST invite(group X-level) on a new folder
CON-05 -> SharePoint: GET permissions on each existing folder
CON-05 --> Operator: {layoutVersion v, created [...], unchanged [...], drift [...]}
Failure: an existing folder held by another group -> drift group_differs; permission NOT changed
Failure: called with a user identity, or in sandbox while Sites.Selected is unapproved -> forbidden (message names OI-02); no call
Failure: no service credential configured -> unauthorised; no call
Drift is reported only for a library that was already there: folder_missing and staging_folder_missing (made again and reported), group_differs, extra_permission
```

**Sequence 7: documents mock start** (built in `mocks/document-store/server.ts`, `store.ts`; started by the local mock suite, T032)

```text
Root command -> Mock suite: start mock-control, records mock and documents mock (one run manager)
Documents mock -> Seed loader: load sys-004.json ; compare packVersion with the current pack
Documents mock -> Documents mock: certificate from scripts/create-local-certificate.ts ; listen 127.0.0.1:3444 (TLS >= 1.2)
Mock suite --> Root command: ready (within 5 minutes)
Failure: seed from another pack version, contract mismatch, missing openssl -> unsuccessful exit; no ready result
```

**Decisions that change this view, with their state**: ADR-001 to ADR-004 proposed; DEC-F007-01 (F-008 merges first) met (F-008 is on the base branch); DEC-F007-03 (`Files.ReadWrite.All` delegated for CON-05) and DEC-F007-04 (`Sites.Selected`) for the security lead; DEC-F007-11 ([Confirm] vendor facts) before the first sandbox run. Full list: `specs/007-document-store-connector/plan.md`.

## F-043 scenario engine and simulation

**Status:** Built at the F-043 implement stage; corrected against the code (differences are listed in `implementation-notes.md`, T124). **Source:** F-043 spec FR-001 to FR-035 and plan; SIM 5.5, 5.6, 5.14, 7 @ SIM v1.5. Everything below runs on loopback with synthetic data, in environment mode `simulated` only; results are early warning, not evidence (NFR-INT-11).

**F-043 containers**

```text
+------------------+  control token   +---------------------------+   clock, intake,   +-----------------------------+
| Test lead, CLI,  | ---------------> | Scenario engine :3001     | -----------------> | Mock-control + mocks :3000  |
| pipeline         | <--------------- | - validator, timing       |   fault (1.1.0)    | (F-002, extended)           |
+------------------+  report, exit    | - government-side rules   | <----------------- | - intake registry           |
                                      | - expectation checkers    |   202 / 501        | - simulated clock per run   |
     +----------------+   read        | - ring-fence probe        |                    | - test-only target          |
     | tests/scenarios| ------------> |                           | ---- read as ----> | - request log with origin   |
     | data/synthetic |               +-------------+-------------+  probe identities  +-----------------------------+
     | sim-local.json |                             |
     +----------------+                             | proxy fault
                                                    v
+------------------+  /direct/<service>  +---------------------------+  listed only   +-----------------------------+
| Web app or test  | ------------------> | Direct-call fault proxy   | -------------> | Identity service mock       |
| (direct call)    | <------------------ | :3002                     | <------------- | (F-004, later) or stand-in  |
+------------------+  reply or fault     +---------------------------+                +-----------------------------+

Refused on every path: tenant, internet, any non-loopback address, environment modes sandbox and live.
```

**F-043 trust boundaries**

- **B1 Local test boundary.** All parts listen on `127.0.0.1` only and refuse any non-loopback target at start and before each call. No credential for a real system exists here (SIM-ENV-05).
- **B2 Repository to engine.** Scenario files and settings are untrusted input: size-capped, parsed as plain YAML data, shape- and meaning-checked before anything plays.
- **B3 Probe to doors.** The probe acts as an outside, retail-facing caller with mock-only credentials; it asks six doors for one known item and sends one unsigned delivery to the seventh, and writes nothing.
- **B4 Web app to proxy.** The proxy forwards only to the identity service mock and the direct-call list setting; it refuses connector targets and never logs headers or content.

**F-043 data flows**

1. The engine reads a scenario file, the pack and the simulation cast, and the settings file.
2. It creates one isolated mock run per target system for this scenario run (F-002 create), when the system is first needed, so two scenario runs never share state. A `user.action` step acts through a run made with the named user's own persona, so there is one more run for each acting user. The settings file is `mocks/simulation-settings/sim-local.json` (the plan's `mocks/environments/` path is a folder the agent's permission rules deny; see `implementation-notes.md`, D-1).
3. Before each event it sets the simulated clock on every mock run of this scenario run, then sends the event to the target's intake with a new request identifier. Item content is the pack's own content.
4. The target records the item; its request log marks it `origin: scenario-engine`. The hub, reading through the mock's copy of the Microsoft interface, sees no such mark.
5. The engine writes a run-log entry (pack identifiers only) and, at the end, a run report under `.sim-output/` after the restricted-content guard.
6. A `probe.attempt` step runs the probe: 28 attempts (24 reads at the six read doors and 4 unsigned webhook deliveries) through registered door adapters, then the `access.denied` check for the 24 reads; the probe report (`security`) goes to `.sim-output/`.
7. A `fault.set` step on the proxy sets that scenario run's fault in a map keyed by run identifier. The proxy applies it only to direct calls that carry the run's identifier in the `x-scenario-run-id` header, until the run clears it, ends or is reset. Other runs' calls are never affected.

**F-043 text sequence S1: play an event (normal path)**

```text
Test lead -> Scenario engine: POST /v1/scenario-runs (scenarioId, simulated, fast)
Scenario engine -> Scenario engine: read file (64 KB cap), parse, validate shape and meaning
Scenario engine -> Mock-control: POST /v1/mock-runs (engine persona, seed) for each target system
Mock-control --> Scenario engine: 201 runId, credential
Scenario engine --> Test lead: 201 RunStatus (playing)
loop each step at its compressed time
  Scenario engine -> Mock-control: PUT /mock-runs/{id}/clock (simulatedTime, rate 208) for every mock run
  Scenario engine -> Mock-control: POST /mock-runs/{id}/engine-events (x-request-id, EngineEvent)
  Mock-control -> Intake handler: event for (system, eventType)
  Intake handler --> Mock-control: stored
  Mock-control --> Scenario engine: 202 accepted
  Scenario engine -> Run log: entry (played, request identifier, pack identifiers)
end
Scenario engine -> Expectation checkers: check each expectation in simulated time
Scenario engine -> .sim-output: run report (guarded)
Scenario engine --> Test lead: report; exit 0 only on pass
```

**F-043 text sequence S2: failure paths for playing**

```text
Refused before play:
Test lead -> Scenario engine: POST /v1/scenario-runs (unknown event type, or address outside the simulation domains)
Scenario engine --> Test lead: 422 scenario_refused (rule, stepIndex); no mock run created, nothing played

Environment mode refused:
Test lead -> Scenario engine: POST /v1/scenario-runs (environmentMode sandbox)
Scenario engine --> Test lead: 422 environment_mode_refused; nothing outside the machine contacted

Target not present:
Scenario engine -> Mock-control: POST /mock-runs/{id}/engine-events (mail.send)
Mock-control --> Scenario engine: 501 not_supported (no intake registered yet)
Scenario engine -> Run log: target-not-present
Scenario engine --> Test lead: run incomplete; pipeline job fails

Target refuses the event:
Mock-control --> Scenario engine: 422 event_refused
Scenario engine -> Run log: target-refused
Scenario engine --> Test lead: run fail

Engine stops mid-run or the presenter abandons:
Scenario engine -> Run log: remaining steps not-played
Scenario engine --> Test lead: run stopped or abandoned, result incomplete
Test lead -> Scenario engine: POST /scenario-runs/{id}/reset
Scenario engine -> Mock-control: reset each mock run (seed state, no fault, no clock, no engine-played items); Proxy: clear this run's fault entry
Scenario engine --> Test lead: 204
```

**F-043 text sequence S3: retail-side probe, with failure paths**

```text
Scenario engine -> Probe: run (probe.attempt step)
loop 4 identities x 7 doors
  Probe -> Door registry: adapter for door?
  alt adapter and address present
    Probe -> Door (mock or hub interface): ask for the one known ring-fenced item outside the retail-facing scope, by identifier (x-request-id); at the webhook door, one unsigned delivery
    Door --> Probe: reply (held in memory only)
    Probe -> Classifier: 403, or 404 or empty result, with no item content -> refusal reply; item content -> reached; 401, error, timeout, fault -> not-tested
    (webhook door: 401 or 403 and nothing changed -> refused, no event match)
    Probe -> Canary check: search reply for canary phrases (record door and canary ID only)
  else no adapter (door's feature not yet built)
    Probe -> Probe: not-tested (door-not-present)
  end
end
alt a security event reader is present (F-008's security monitoring mock; in the test-only-target profile, a test-only stand-in)
  Probe -> Security event reader: has an access.denied event for this identity, door and request identifier?
  Security event reader --> Probe: yes or no
  Probe -> Probe: match each refusal reply at a read door on identity, door, request identifier; a refusal reply with no event is a fail
else none (the local profile until F-008)
  Probe -> Probe: logging check not-run
end
Probe -> .sim-output: probe report (security, guarded)
Probe --> Scenario engine: result (fail > incomplete > pass), probe report ID

Failure paths:
Door under a fault, timeout after 15 s, 5xx or 401 -> not-tested -> probe incomplete (never refused)
Door returns any part of the item -> reached -> probe fail
Refusal reply (403, 404 or empty) at a read door with no matching access.denied while the SIEM mock is present -> probe fail
Probe credential rejected at issue -> that identity's attempts not-tested (credential-rejected) -> probe incomplete
Canary list empty or unreadable -> canary check not-run (reason named) -> probe incomplete
Restricted-content guard finds a canary phrase or restricted value in output text -> write blocked, run stopped (never a pass)
```

**F-043 text sequence S4: direct call through the fault proxy, with failure paths**

```text
Web app -> Proxy: GET /direct/identity/... (Authorization passed through, never logged; x-scenario-run-id when the call belongs to a scenario run)
Proxy -> Proxy: service is identity or on the direct-call list? fault in force for the run named in the header?
Proxy -> Identity service mock: same method, path, query, headers less hop-by-hop, body
Identity service mock --> Proxy: reply
Proxy -> Proxy log: service, fault none, forwarded, status, request identifier
Proxy --> Web app: reply unchanged

Failure paths:
Web app -> Proxy: GET /direct/sys-002/...      -> 403 not_on_direct_call_list; nothing forwarded
Fault error in force for this call's run        -> 503 unavailable
Fault throttled in force for this call's run    -> 429, Retry-After: 30
Fault slow in force for this call's run         -> reply after 10 s
Call with no run header, or another run's       -> passes through unchanged (fault is keyed by run)
Identity service mock not running               -> 502 upstream_unreachable
Settings name a non-loopback or catalogue target at start -> proxy refuses to start; start command exits 1
Another scenario run sets its own fault while this run's is in force -> accepted; each run's fault applies only to its own calls
```

## F-004 sign-in and directory boundary

**Source:** F-004 spec (revised at G3 feedback #1, pending re-approval at G3) and plan (proposed for G3). Design detail: `specs/004-sign-in-with-entra/plan.md`.

**As built (T133, implement stage, 2026-12-01).** The sequences below are as built, with these differences from the plan, each proved by a test and listed in `specs/004-sign-in-with-entra/implementation-notes.md`:

- TB1 also carries the browser's reads of the identity service's discovery, keys and token endpoints across origins. The identity mock allows the registered redirect addresses' origin on those sign-in paths only, and exposes `Retry-After`; it gives no such allowance on the directory or control paths (`tests/integration/identity-mock-cors.test.ts`, `direct-graph-refused.test.ts`).
- Web app failure handling: a sign-in is an attempt with a 3-second notice and an 8-second end; after the end, the page does not leave for the identity service and no later reply is acted on. A failure of the identity service is classified from how it last answered (nothing or 503: down; 429: busy with the `Retry-After` seconds; 502 or an unusable 200: bad data).
- Backend failure path: a token that names a signing key the backend does not hold, while the keys cannot be read, is 503 `identity_unavailable`, not 401.
- CON-01 failure path: a listing makes no call while its circuit is open (`failurePeriodSeconds`); the circuit opens only for `unavailable` and `timeout`; a next link to another address is `bad_data`; a group identifier is not sent to a target not approved for `general-personal` (it is `forbidden` with the omitted field named).
- The end-to-end tests (`tests/e2e/`) start the mocks and the backend in the test process, with the same function `npm run start:local` calls, because they need the mock-control credential made at each start.
- The seed-generation sequence (TB6) is not yet built: it waits for F-048's name lists (task T104).

**F-004 containers (simulated mode)**

```text
                           TB1 direct call (OIDC, PKCE)
+-------------------+  ------------------------------------->  +---------------------------+
| Web app           |                                          | Identity mock             |
| apps/web          |  <-------------------------------------  | mocks/identity            |
| MSAL, session     |        code, tokens (MOCK-KEY- signed)   | evo-sim | gov-sim |       |
| storage only      |                                          | (two tenants only)        |
+---------+---------+                                          | /runs/{runId}/...         |
          | TB2  GET /api/me, bearer token, X-Request-Id       +----+-------------+--------+
          v                                                         ^             ^
+-------------------+   TB3 issuer metadata + public keys           |             |
| Backend-for-      |  ---------------------------------------------+             |
| frontend          |                                                             |
| services/bff      |   (no CON-01 call on a user request: FR-006)                |
| token check,      |                                                             |
| hub-group check   |                                                             |
+-------------------+                                                             |
                                                                                  |
+-------------------+   TB4 service token + Graph list reads (client-request-id)  |
| CON-01            |  -----------------------------------------------------------+
| connectors/       |   read-only, as the service; caller: tests now, F-009 later
| entra-directory   |
+-------------------+
          ^ shared F-002 framework (retry, circuit, filter, mode, request context)

TB5 test runner -> F-002 mock-control (runs, faults, reset) and identity test-token operation (loopback)
TB6 person-supplied invented name list -> directory generator -> seeds/sys-001.json, identity answer key
```

In sandbox and live mode the identity mock is replaced by Entra ID (SYS-001) at addresses held in the environment profile; the code does not change. The web app's only direct call is sign-in (SIM-DIR-01).

**Trust boundaries:** TB1 browser ↔ identity service; TB2 browser ↔ backend; TB3 backend ↔ identity service (public keys); TB4 CON-01 ↔ directory; TB5 test control (loopback, test only); TB6 generator input. Threats per boundary: `specs/004-sign-in-with-entra/threat-model.md`.

**F-004 text sequence: sign-in (happy path)**

```text
User -> Web app: open any page
Web app --> User: sign-in page only (no hub content)
User -> Web app: Sign in
Web app -> Identity service: GET openid-configuration (slow notice at 3 s, time limit 8 s)
Web app -> Identity service: redirect to authorize (PKCE challenge)
User -> Identity service: account (mock: account name only)
Identity service --> Web app: redirect with code
Web app -> Identity service: POST token (code + verifier)
Identity service --> Web app: access token (aud = backend, groups) and ID token
Web app -> Backend: GET /api/me, Bearer token, X-Request-Id
Backend -> Backend: request ID, rate limit, token form, mock-token guard (unverified, refuses only), signature/issuer/audience/expiry, scope, guest check, hub-group check
Backend --> Web app: 200 SignedInUser; log sign_in.succeeded (oid, request ID)
Web app --> User: signed-in page with own identity
```

**F-004 text sequence: sign-in failure paths**

```text
Cancel, disabled account (major projects lead) or account of another tenant (Gov-Sim):
Identity service --> Web app: redirect with error=access_denied; no code, no token
Identity service -> Identity service: sign-in log entry (outcome, error code, request ID; the mock's request log in simulated mode); the backend never sees it
Web app --> User: "You could not be signed in..." ; no session

Identity service down, throttled or bad data:
Web app -> Identity service: GET openid-configuration
Identity service --> Web app: 503 / 429 Retry-After / malformed
Web app --> User: plain-English message for that fault; no session

Identity service slow:
Web app --> User: "taking longer than usual" at 3 s; time-limit message at 8 s; later reply ignored

Token refused by the backend:
Web app -> Backend: GET /api/me
Backend --> Web app: 401 not_signed_in (expired, altered, wrong audience, wrong issuer e.g. Gov-Sim, mock token outside simulated,
                     refused before any key fetch)
                     or 403 not_allowed (guest account, no hub group, no groups claim); log request.refused with reason
                     (429 with Retry-After when over the rate limit; the web app shows the "busy" message)
Web app -> Web app: clear MSAL cache
Web app --> User: message for not_signed_in or not_allowed
```

**F-004 text sequence: backend key fetch failure**

```text
Backend -> Identity service: GET signing keys (time limit 5 s)
Identity service --> Backend: no reply / 503 / malformed
Backend -> Backend: use cached keys if held
Backend --> Web app: (no cached keys) 503 identity_unavailable; no hub data
```

**F-004 text sequence: CON-01 directory read, throttling, retry and failure**

```text
Caller (test; F-009 scheduler later) -> CON-01: listUsers(request context)
CON-01 -> CON-01: selectConnectorMode, validateTargetLimits, circuit closed?
CON-01 -> SecretStore: read credential by name
CON-01 -> Identity service: POST token (client_credentials)
Identity service --> CON-01: application token
CON-01 -> Graph: GET /users?$select=...&$top=100, client-request-id
Graph --> CON-01: 200 page + @odata.nextLink
CON-01 -> Graph: GET next page
Graph --> CON-01: 429 Retry-After 30
CON-01 -> CON-01: wait max(Retry-After, back-off); retry (limit 3)
Graph --> CON-01: 200 last page
CON-01 -> CON-01: map Graph -> canonical, drop duplicate ids
CON-01 --> Caller: ConnectorResult ok (all items once)

Failure path:
Graph --> CON-01: 503 / timeout on every attempt
CON-01 -> CON-01: call failed all 3 retries; circuit opens and stays open for 60 s (no call is made meanwhile)
CON-01 --> Caller: unavailable (no partial list), diagnostics with request ID only
Caller -> CON-01: next call within 60 s
CON-01 --> Caller: unavailable without calling Graph
Malformed page: CON-01 --> Caller: bad_data; no partial list
```

**F-004 text sequence: identity seed generation and failure**

```text
Maintainer -> Generator: npm run generate
Generator -> Directory step: config/directory.json + config/invented-names.json
Directory step -> Directory checks: counts 45/25, personas, domains, metadata, identifiers
Directory checks --> Directory step: pass
Directory step --> Generator: users, groups, memberships, answer-key entries
Generator --> Maintainer: pack 1.1.0, seeds/sys-001.json, generation-log entry (review pending, no name)
Reviewer -> governance/approvals/004-sign-in-with-entra/: review record (written by a person)
Maintainer -> Generator: npm run generate (writes the record's hash and outcome to the log)
Identity mock -> Seed loader: load seeds/sys-001.json
Seed loader -> Review check: record exists, hash matches, outcome approved, seed hash matches
Review check --> Seed loader: pass (mock ready)

Failure path:
Review check --> Seed loader: record missing, pending, rejected or hashes differ -> refuse; mock not ready
Directory step -> Directory step: name list missing or invalid -> stop, plain message, no output
Directory checks --> Directory step: a check fails -> stop, no partial seed; fix generator or config and run again (no hand edits)
Identity mock -> Seed: packVersion differs from the current pack -> refuse; mock not ready
```

## F-010 web app shell (built; awaiting G5)

**Source:** F-010 spec (G2-approved, `f8d8e959c8ae`) and plan (G3-approved). Design detail:
`specs/010-web-app-shell/plan.md`, ADR-F010-01 to ADR-F010-04, CR-F010-01. Checked against the built code at
implement (T098); the differences found are corrected below and listed in `specs/010-web-app-shell/implementation-notes.md`.

**What changes in the system view.** The web app gains the shell (Header with status strip and the
SIMULATED DATA marker, left navigation, page area, footer) in place of F-004's signed-in page. The backend's
`GET /api/me` moves to 1.1.0: it returns the caller's FS §2.2 role names (from the new profile setting
`identity.hubGroupRoles`) and its environment mode, and refuses an account whose hub groups grant no role
(`403 not_allowed`, logged reason `no_hub_role`). The environment profile moves to 1.1.0 (`shell` section).
A new shared module `packages/design-tokens/` feeds the web build. No new service, connector, mock, store,
region or direct call.

**F-010 containers (simulated mode)**

```text
                    TB8 Teams tab address (?host=teams&theme=..&page=..), checked against fixed lists
                                   |
+--------------------------------- v -------------+   TB1 sign-in (F-004, unchanged)   +------------------+
| Web app shell (apps/web)                         | ---------------------------------> | Identity mock /  |
| Header: logo, app name, status strip (marker),   |                                    | Entra ID SYS-001 |
|         user menu (name, role names, Sign out)   |                                    +------------------+
| Navigation (15 items, filtered by roles; below   |                                             ^
|   768 px a bottom bar and a More panel; Ctrl+K  |
|   command palette over the same allowed items)  |
| Page area: h1, role filter place, page           |   TB2 GET /api/me 1.1.0 (sign-in, window     |
| Footer: help, support, privacy notice, version,  |       focus <= 1 a minute; no page move)   | TB3 keys
|         Acknowledgement of Country               | --------------------------+                 |  (F-004)
| Marks: localStorage srih.privacyNoticeSeen=yes;  |                           v                 |
|        sessionStorage collapse choice, Teams     |               +--------------------------+  |
+--------------------^-----------------------------+               | Backend-for-frontend     | -+
                     | build: tokens, mode (raw), shell settings    | steps 1-8 (F-004),       |
                     |                                              | step 9 no_hub_role (new) |
   +-----------------+------------+     TB7 profile 1.1.0          | reads hubGroupRoles      |
   | packages/design-tokens       |  ----------------------------> +--------------------------+
   | (FS 9.2 names, 3 sets,       |  (mode, shell -> web build;
   |  pairs, contrast report)     |   hubGroupRoles -> backend only)
   +------------------------------+

Test only: pack generator -> data/synthetic/answer-key/shell-answer-key.json (never loaded into the hub)
```

**New trust boundaries:** TB7 environment profile → web build and backend start (a person places profiles;
the build copies only an allow-list, never a group id); TB8 Teams tab address → web app (values checked
against fixed lists, never used as a path or address). TB2 changes (new fields and refusal). Threats:
`specs/010-web-app-shell/threat-model.md`.

**F-010 text sequence: shell opening (happy path)**

```text
User -> Web app: open https://<web>/stakeholders
Web app --> User: sign-in page with the status strip ("SIMULATED DATA" unless web mode is exactly live)
(F-004 sign-in sequence)
Web app -> Backend: GET /api/me, Bearer token, X-Request-Id
Backend -> Backend: F-004 steps 1-8; step 9 roles = rolesHeldBy(hub groups, hubGroupRoles) -> at least one
Backend --> Web app: 200 SignedInUser 1.1.0 (displayName, roles, environmentMode, F-004 fields)
Web app -> Web app: view = displayName + roles only; allowed items = navigation rows sharing a role
Web app -> Web app: decideRoute("/stakeholders") -> not_ready_yet (allowed, not built)
Web app -> Web app: marker shown unless web mode and environmentMode are both "live"; the strip names the mode
                    only if the two agree (before the backend answers, the web mode), otherwise "unknown"
Web app -> Web app (first sign-in on this browser): privacy notice dialog; hub content stays hidden until
                    "I understand" -> localStorage mark "yes". Escape closes it with no mark and shows
                    "Read the notice to continue." with a button that reopens it
Web app --> User: shell; title "Stakeholders"; "This part of the hub is not ready yet. Go to Home."
```

**F-010 text sequence: shell opening failure paths**

```text
Account in a hub group that grants no role (board reader):
Backend -> Backend: step 9 -> no roles; log request.refused reason no_hub_role
Backend --> Web app: 403 not_allowed (same body as every not_allowed)
Web app --> User: F-004 "not allowed" message with the status strip; no shell

Backend does not answer, or 503, on the sign-in call:
Web app -> Backend: GET /api/me (made by F-004's sign-in)
Backend --> Web app: no reply / 503
Web app --> User: F-004's sign-in message ("The sign-in service is not available right now ...") with the status
                  strip; no shell. (As built: FR-012 "on opening" open item, see implementation-notes.md)

Backend does not answer, or 503, on a later call (window focus):
Web app --> User: "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." + Try again
                  (whole shell replaced: no name, role or navigation; nothing saved or queued)

Session time-out: F-004 behaviour (time-out message); shell not shown
401 or 403 on a later call: one confirming GET /api/me; if refused again, the session ends with F-004's message
                  for that refusal (not signed in, not allowed, guest account); shell not shown
```

**F-010 text sequence: page move, refusal, not found and fault**

```text
User -> Web app: select "Admin" (role hub_administrator, label SRIH Hub Administrator) / type /admin (role engager) / type /nothing
Web app -> Web app: no backend call on a page move (/api/me is called at sign-in, on window focus when the last
                    answer is 60 s old or more, and after a 401/403 on a later call)
Web app -> Web app: history.pushState; decideRoute(path, roles) (pure, no backend call)
Web app --> User: Admin -> not_ready_yet | /admin as Engager -> refused:
                  "You can't open this page with your current access. It needs the role SRIH Hub Administrator.
                   Ask your hub administrator." + Go to Home (same text for /admin/<anything>)
                | /nothing -> "We can't find that page. Check the address or go to Home."
Web app -> Web app: tab title "<page> - <app name>"; focus to h1

Failure paths:
Web app -> Backend: GET /api/me on window focus (last answer >= 60 s old)
Backend --> Web app: no reply / 503 -> whole shell replaced by the "not available" message; Try again repeats the call
                     (after a 429, a press before Retry-After has passed is ignored); a page move alone makes no call
Another site frames the shell -> browser refuses: CSP frame-ancestors lists only Microsoft Teams hosts (hosting
                     profile, F-011; until then the local dev and preview servers send the header; threat T-19;
                     host list to be confirmed by the security lead, H6)
Page content throws -> PageErrorBoundary: page area only shows "Something went wrong on this page. Try again,
                       or go to Home."; Header, navigation, footer and marker stay usable
```

**F-010 text sequence: Teams tab entry**

```text
Teams (F-018 manifest) -> Web app: GET /?host=teams&theme=dark&page=risks
Web app -> Web app: host in {teams}; theme in {default, dark, contrast}; page is a catalogue item key -> keep in sessionStorage
(F-004 sign-in; Teams SSO is F-018's)
Web app --> User: slim bar (status strip + user menu), no logo/app-name Header; dark token set; Risks page if allowed

Failure path:
Unknown host/theme value or page=https://x or page=../admin -> ignored; default theme; Home
Page not allowed for the roles -> refused page (same route decision as any address)
```

**F-010 text sequence: shell answer-key generation**

```text
Maintainer -> Generator: npm run generate
Generator -> Directory step: config/directory.json (fsRoleRow; regulatory-manager -> relationship-owner)
Directory step -> Labels: FS 2.2 role cells by row (no role text typed into configuration)
Directory step -> Checks: F-004 checks + shell-coverage (one single-role account per role, a multi-role
                          account, no-hub-group, board-reader, disabled leaver)
Generator -> Shell step: seed users + memberships + persona roles + navigation rows of the profile in config/shell.json
Shell step -> Shell step: profile hubGroupRoles agrees with persona roles for every seeded group
Shell step --> Generator: answer-key/shell-answer-key.json (canonical JSON); pack 2.3.0; GEN-005 (regeneration of
                          F-008's GEN-004) review pending
Reviewer -> governance/approvals/: review record for GEN-005 (a person, H2)

Failure path:
Checks -> stop: a needed account missing, or the profile mapping disagrees -> no partial output; fix config, run again
Seed loader -> refuse GEN-005 seed until its review record exists and matches (F-004 seed review check)
```

**Processing locations added by F-010:** none. The web app's static files are hosted by F-011 in an
Australian region; the shell runs in the user's browser; the token package is build-time only.

**Rollback:** revert the F-010 merge; `/api/me` 1.0.0, profile 1.0.0, `SignedInHome` and F-008's seed (pack 2.3.0,
GEN-004, whose review record still matches) return; no regeneration. This supersedes the plan.md "Rollback" wording
(pack 2.2.0, GEN-003), per G3 carry-in 2. Run book: `specs/010-web-app-shell/runbook.md`.

## F-048 Local pack, name screening and reconciliation (proposal for G3)

**Source:** F-048 spec (G2-approved) and plan. F-048 extends the F-003 generator in place and adds no deployable
container, runtime call, package or loader. It changes three things: the pack contract becomes v2.0.0
(ADR-F048-01); each seed holds only the items routed to its mock, plus 2 fault fixtures (ADR-F048-02); and
names are screened against an office-holder list (ADR-F048-04).

```text
                         repository (committed inputs)
+-------------------+   config, cast plan, name lists,    +--------------------------+
| Synthetic-data    | -- phrase banks, plant content ----> | Pack generator           |
| maintainer / CI   |                                      | data/synthetic           |
+-------------------+   test list + probes (tests/        |  +--------------------+  |
                        fixtures/name-screening) -------> |  | Name screening     |  |
                                                           |  +--------------------+  |
+-------------------+   supplied list, IN MEMORY ONLY      |                          |
| Data designer's   | ===================================> | (refused in pipeline and |
| own machine       |   (file outside any git checkout)    |  inside any checkout)    |
+-------------------+                                      +-----+--------------+-----+
        ^                                                        |              |
        | supplied-list outputs (counts, date, identifier)       | test list    |
        +--------------- outside any checkout <------------------+ outputs      |
                                                                 v              |
                                      +---------------------------------+      |
                                      | data/synthetic/generated        |      |
                                      | pack.json, plants.json,         |      |
                                      | name-screen-report.md           |      |
                                      | data/synthetic/seeds (24)       |      |
                                      +----------+----------------------+      |
                                                 |                             |
        table of required values --------------> | Reconciliation              |
        (data/synthetic/reconciliation)          v                             |
                                      +---------------------------------+      |
                                      | pass / fail per value           |      |
                                      +---------------------------------+      |
                                                 seeds                         |
                                                   v                           |
                                      +---------------------------------+      |
                                      | F-002 mock suite, loopback,     | <----+
                                      | one isolated run per seed       |  start-local --smoke
                                      +---------------------------------+
```

**Trust boundaries:**

- B1: repository → generator.
- B2: the person's machine → generator. This boundary carries real names, which stay in memory and are never written or printed.
- B3: generator → repository, test list only.
- B4: generator → supplied-list output folder, outside any checkout.
- B5: seeds → F-002 mock suite on loopback.
- B6: build-time writer (WVR-002) → static content files.

**F-048 data flows**

1. The generator reads the committed inputs. It reads the test list, or a supplied list held only in memory.
2. Each person's candidates (probes first, then a seeded random stream) are screened. Matching is exact, then
   partial forms 1 to 4, then collision, against every list entry whatever its organisation. Rejected
   candidates are regenerated, and look-alike pairs are regenerated together.
3. Interactions, links, commitments, source items and plants are built from the generation plan. Every item carries its scope, sensitivity, viewers and `seedTargets`.
4. Seeds are derived per mock from `seedTargets`, with 2 fault fixtures each.
5. Everything is checked in memory. Only then are the pack, plants, name-screen report and seeds written. The committed build (`--output data/synthetic/generated`) writes seeds and the answer key to their usual folders; any other build, including every supplied-list build, keeps all its files under its own output folder (for a supplied list, outside any checkout), and the supplied-list report holds counts only.
6. The reconciliation reads only the table of required values and the built pack and seeds. It prints pass or fail per value.
7. `start-local --smoke` loads every seed through the F-002 run manager, on loopback only.

**F-048 text sequence 1: normal build with the test list**

```text
Maintainer -> Generator: npm run generate
Generator -> List reader: read test list (marker line required)
List reader --> Generator: entries (organisation ignored for matching)
loop each person in cast plan
  Generator -> Screening: candidate (probe or seeded draw)
  Screening --> Generator: rejected (exact | partial n | collision) or accepted
  Generator -> Generator: record rejection; next candidate; pair-regenerate look-alikes
end
Generator -> Generator: build interactions, links, commitments, plants; route seeds
Generator -> Generator: pack checks in memory (placement, screening coverage, structure)
Generator --> Repository: pack.json, plants.json, name-screen-report.md, 24 seeds
Generator --> Maintainer: exit 0; "list: test list; not cleared for a client showcase"
```

**F-048 text sequence 2: screening failure path**

```text
Generator -> Screening: candidate 25 for GOV-0nn
Screening --> Generator: rejected
Generator --> Maintainer: exit 1 "person-could-not-be-named GOV-0nn"
Generator -X Repository: nothing written; previous outputs unchanged
```

**F-048 text sequence 3: supplied list and its refusals**

```text
Data designer -> Generator: --office-holder-list <file> --list-date <date> --output <folder>
Generator -> Guard: pipeline variables set?
Guard --> Generator: yes -> exit 1 "supplied-list-in-pipeline" (file never opened)
Generator -> Guard: file or output inside a git checkout? (symbolic links resolved to the real path first)
Guard --> Generator: yes -> exit 1 "supplied-list-inside-checkout" / "output-inside-checkout"
Generator -> List reader: read once into memory
List reader --> Generator: missing | unreadable | empty | bad line n -> exit 1 code (+ line n), no content, no fallback
List reader --> Generator: entries
Generator -> Screening: as sequence 1 (rejections kept in memory only)
Generator --> Output folder: pack (listKind "supplied list", date, identifier), counts-only report with one total of rejections, seeds
Generator --> Data designer: exit 0; no name printed
Alternative: list date older than the age the designer sets -> warning "supplied-list-old <date> age-days <n>" (date and age, no name); the build goes on
Alternative: any unexpected error -> "unexpected-error" with no message or stack; nothing written
```

**F-048 text sequence 4: reconciliation and its failure path**

```text
Test lead / CI -> Reconciliation: npm run reconcile
Reconciliation -> Table: read required values (only source of targets)
Reconciliation -> Pack and seeds: count volumes, shares, shapes, plants; place plants; compare seed versions
Reconciliation --> CI: every value pass -> exit 0
Alternative failure:
Reconciliation --> CI: "<valueId> fail required <target or range> found <n> - <reason>" for each failing value; exit 1
Alternative seed mismatch:
Reconciliation --> CI: "CHECK-SEED-VERSION fail ... - sys-0nn has <version>" (seed packVersion differs from pack); exit 1
```

**F-048 text sequence 5: local smoke start and its failure path**

```text
Developer / CI -> start-local --smoke: one command, no tenant
start-local -> Mock-control API: listen on a free loopback port
start-local -> Run manager: create one run per seed (24)
Run manager -> Seed loader: load seed; start-local checks seed packVersion equals pack
Run manager --> start-local: ready
start-local --> Developer / CI: "smoke seeds=24 elapsedMs=<n> result=success"; exit 0
Alternative failure:
Run manager --> start-local: seed refused, contract mismatch or version mismatch
start-local --> Developer / CI: "result=failure" naming the seed; exit 1
```

## F-008 audit, labels, security monitoring and privileged access

**Status:** Proposal for G3 (revised after plan feedback 2). **Source:** `specs/008-audit-labels-security-monitoring/spec.md` (draft for G3 re-approval, `104a8be1c81a`; G2 approved `729baa642f0b`) and `plan.md`.

### Context view

```text
 UST support administrator --request / end early--> +-------------------------+
 Compliance reviewer -------access report----------> |  SRIH hub               |
                                                    |  bff + background jobs  |
 Client approver --approve / deny--> [SYS-012 privileged access tool] <--CON-14-- |
                                    [SYS-011 security monitoring tool] <--CON-13-- |
                                    [SYS-010 M365 audit and Purview]  <--CON-12-- |
                                    [SYS-006 Dataverse]               <--CON-08-- |
                                                    +-------------------------+
 Client security team <-- alerts -- [SYS-011]
```

In simulated mode each `SYS-0xx` box is its mock on loopback. SYS-001 (support group change) is F-009; SYS-003 (alert channel message) is F-032.

### Container view

```text
+-------------------+      +--------------------------------+      +------------------------+
| services/bff      |----->| packages/security-domain       |<-----| services/background    |
| elevation routes  |      | elevation, approval check,     |      | reconcile-elevations   |
| (token from F-004)|      | events, outbox, labels, ports  |      | forward-audit-events   |
+-------------------+      +---+---------+---------+--------+      | dispatch-security-ev.  |
                               |         |         |               +------------------------+
                     port impl |         |         |
            +------------------+   +-----+-----+   +------------------+
            | connectors/       |  | connectors/|  | connectors/       |   record store port
            | privileged-access |  | security-  |  | audit-labels      |   -> CON-08 (F-005)
            | CON-14            |  | monitoring |  | CON-12            |
            +---------+---------+  | CON-13     |  +---------+---------+
                      |            +-----+------+            |
   ===================|==================|===================|====== trust boundary: hub / backend
                      v                  v                   v
              PAM mock /pam        SIEM mock /siem     audit-labels mock /m365   (one loopback server,
              (SYS-012)            (SYS-011)           (SYS-010)                  per-run, mock tokens)
```

**As built (implement check, T114):** the BFF routes (`services/bff/src/api/elevation-routes.ts`) are exercised only through tests and a test-only authenticator until F-004 merges. Each job writes one payload-free log record per run (`services/background/src/jobs/job-log.ts`: job, outcome, duration, counts, run identifier). The adapters behind the record store port are in-memory and test-only; the Dataverse adapters are held for F-005. The `audit-labels` connector and the forward job are not built in this run (held, OD-2 and OD-3).

### Trust boundaries and data flows

| Flow | From → to | Data classes | Boundary | Control |
|---|---|---|---|---|
| F1 Request, end early | Support administrator → bff | `security` | Browser → hub (token) | Token validation (F-004), role check, input limits |
| F2 Request, read, list, end | bff / reconcile → CON-14 → SYS-012 | `security` | Hub → backend | Service identity, data-class filter, location check |
| F3 Approve, deny | Client approver → SYS-012 | — | Outside the hub | Hub re-checks every approval (D-APR) |
| F4 Events | outbox → CON-13 → SYS-011 | `security` | Hub → backend | Detail grammar, data-class filter, idempotency key |
| F5 Audit read | forward job → CON-12 → SYS-010 | `security` | Hub → backend | Application permission (ADR-003), cursor, dedupe |
| F6 Labels | calling feature → CON-12 → SYS-010 | `general` | Hub → backend | Only file identifiers and label identifier sent |
| F7 Record | domain → CON-08 → SYS-006 | `security` | Hub → record store | Audit tables: append-only port, create-and-read-only role. Outbox (working state): updates its four delivery columns only |
| F9 Refused approval attempts (**Proposed**, P-16) | reconcile → CON-14 → SYS-012, then outbox → CON-13 | `security` | Hub → backend | Read-only list; one event per attempt, keyed by attempt id |
| F8 Report | Compliance reviewer ← bff | `security` | Hub → browser | Compliance reviewer role only |

### Text sequences (each with its failure path)

**S-1 Submit an elevation request (FR-002, FR-004, FR-007)**

```text
Support admin -> BFF: POST /v1/elevation-requests (role, reason, minutes), token, Idempotency-Key
BFF -> Authenticator: caller from token (directoryId, roles)
BFF -> Domain: submitRequest(caller, body, now)
Domain -> Domain: role on list? minutes <= max? reason present?
Domain -> Store: append request row (written once) and step requested
Domain -> CON-14: POST /pam/requests (user, role, reason, minutes)
CON-14 --> Domain: tool request id
Domain -> Store: append step tool_accepted (toolRequestId)       (outcome is derived: awaiting_approval)
Domain -> Outbox: privilege.elevated step=requested
BFF --> Support admin: 201 awaiting_approval (no access)

Failure: missing or malformed reason, role or minutes, or a body over 4 KB -> 400 naming the item, or 413; nothing stored
Failure: role not on list or over maximum -> append request row and step refused_at_submission (detail code); outbox step=refused_at_submission; 422 (maximum stated)
Failure: CON-14 unavailable after retries -> append step refused_at_submission (detail tool_unavailable; outbox detail step=refused_at_submission;refusal=tool_unavailable); the request row is not rewritten; 503; no access
Failure: caller not a support administrator -> 403; outbox access.denied with detail door=bff;requestId=<correlation id>
```

**S-2 Reconcile: approval, hub check, start, end (FR-003 to FR-007, D-APR, D-LAPSE)**

```text
Reconcile job -> Store: open requests
Reconcile job -> CON-14: GET /pam/requests/{id} (and GET /pam/requests?cursor=<stored cursor>, for P-06; store the returned cursor only after all pages are handled)
CON-14 --> Reconcile job: state approved, approverId, approverGroups, decidedAt (the tool's clock)
Reconcile job -> Domain: approvalCheck(request, approval, settings, A = hub clock now)
Domain -> Domain: approver in approver group, not in support group, not requester, S <= A < S + M
Domain -> Store: append steps approved, started (start = A, end = A + M; toolDecidedAt kept as evidence)
Domain -> Outbox: step=approved, step=started   (SIEM raises privilege_elevation on started)
... later, now >= approvedEnd ...
Reconcile job -> CON-14: GET -> removal done
Domain -> Store: append step ended; Outbox: step=ended

Failure: hub check fails (tool check off), or read at A >= S + M -> append approval_refused_by_hub (detail code); Outbox step=approval_refused_by_hub; no access
Failure: tool denied -> append refused; Outbox step=refused
Failure: no approval by S + M -> append lapsed; Outbox step=lapsed (computed by hub clock, no tool call needed)
Failure: removal failed -> hub check already answers no at approvedEnd; append removal_failed; Outbox step=removal_failed
Failure: tool reports a request the hub never made -> not active; Outbox event step=unmatched (an event only, no step row)
Failure: CON-14 down -> job retries next interval; active check unaffected (hub record)
Failure: the removal read fails at the approved end -> `ended` is still appended and the check answers no; the failed removal cannot be confirmed, so no removal_failed step is written (the job counts a tool failure)
Early end (requester, POST .../end): domain appends ended_early (hub check answers no from then), then calls CON-14 end; if that call fails it appends removal_failed. Not active -> 409; not the requester's, or none -> 404
```

**S-3 Dispatch security events (FR-009 to FR-012, D-Q9)**

```text
Dispatch job -> Outbox: due pending entries (<= 100)
Dispatch job -> CON-13: filter fields by data class and location
CON-13 -> SIEM: POST /siem/events [batch], Idempotency-Key, client-request-id
SIEM --> CON-13: 202 accepted
Dispatch job -> Outbox: mark delivered

Failure: 503 down or time-out (slow) -> category unavailable/timeout; next attempt after back-off; nothing lost
Failure: 429 -> wait at least Retry-After; retry same batch, same key
Failure: breaker open -> skip until open period ends
Failure: duplicate acknowledgement -> stored once by key; marked delivered once
Failure: 400 / malformed reply (bad data) -> batch held; error logged for the run team; not dropped
Failure: target location not Australia -> connector refuses to enable; events stay pending
```

**S-4 SIEM mock applies its rules (FR-013, FR-014)**

```text
CON-13 -> SIEM: event
SIEM -> Rules: mass_export | repeated_denials | privilege_elevation | admin_restricted_read | ai_permission_test_failure | flow_failure
Rules --> SIEM: zero or more alerts (rule, triggering events, channel message)
SIEM -> Status page: alert and channel message; elevation start and end
Failure: event fails the format -> 400; nothing stored; no alert
```

**S-5 Forward Microsoft 365 audit events (FR-016, FR-017, FR-021)**

```text
Forward job -> CON-12: POST /security/auditLog/queries (window from last cursor to now)
CON-12 -> Graph or mock: query; GET /records (paged by @odata.nextLink)
CON-12 --> Forward job: canonical audit events (scope, sensitivity mapped)
Forward job -> Outbox: one event per audit record, key audit:<id> (duplicates ignored)
Forward job -> Store: advance cursor only after all pages are queued

Failure: 429 -> wait Retry-After; retry the page
Failure: duplicate record -> second insert ignored by key
Failure: malformed record -> rejected and reported (bad_data); cursor not advanced past it
Failure: 401/403 -> reported; job stops; nothing forwarded
```

**S-6 Apply and read labels (FR-018 to FR-020)**

```text
Calling feature -> Domain: applyLabels(document, level, retentionLabel)
Domain -> Domain: level -> label id via mapping (refuse if not mapped)
Domain -> CON-12: POST assignSensitivityLabel {sensitivityLabelId}; PATCH retentionLabel {name}
CON-12 --> Domain: applied; read back with extractSensitivityLabels and GET retentionLabel

Failure: label not in mapping -> refused before any call; labels unchanged
Failure: document not held / not visible -> not_found
Failure: throttled -> wait Retry-After; retry
```

**S-7 Send refused approval attempts (FR-003, US1-20; Proposed until the baseline is changed, P-16, CR-F008-04)**

```text
Reconcile job -> CON-14: GET /pam/approval-attempts?cursor=<stored cursor, omitted on the first read>
CON-14 --> Reconcile job: refused attempts (attemptId, requestId, approverId, at, refusal) and the next cursor (opaque, issued by the tool; no clock compared)
Reconcile job -> Domain: for each attempt, build access.denied (user = approverId; detail action=approve_elevation;refusal=<code>)
Domain -> Outbox: insert-if-absent, key approval-attempt:<toolRequestId>:<attemptId>
Reconcile job -> Store (srih_readcursor): save the returned cursor, only after every page is queued
Dispatch job -> CON-13 -> SIEM: as S-3

Failure: an attempt the tool stamped earlier than the last read but recorded after it -> still listed, because the cursor orders by what the tool recorded; one event
Failure: the same attempt read twice -> second insert ignored by key; nothing more is sent
Failure: CON-14 down or throttled -> the job keeps its stored cursor and retries next interval; nothing lost
Failure: CON-14 answers 400 to the stored cursor (D-CUR-400) -> the job clears that cursor in srih_readcursor and re-reads from the first page; duplicates are ignored by eventKey; the new cursor is stored only after the whole re-read is queued
Failure: the tool lacks this operation (the real product, before CR-F008-04 is decided) -> category not_found or bad_data; the job logs it for the run team and elevations are unaffected
```

### Rollback (F-008)

Revert the merge commit and run `npm run generate` to restore the F-003 SYS-010 seed. No table, tenant or cloud resource exists to remove.

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process. Reverting F-048 restores the F-003 1.0.0 pack, its seeds and the screening stub. A supplied-list build leaves nothing in the repository. Reverting F-043 returns mock-control to 1.0.0, removes the three `mocks/` parts and the F-043 additions to the pack (regenerate with `npm run generate`); it adds no dependency, so none is removed. `.sim-output/` is local and disposable. Roll back before any later feature registers an intake handler, door adapter or checker, or together with it.

## F-012 background service

**Source:** F-012 spec (G2 approved) and plan (`specs/012-background-service-and-scheduled/plan.md`). **Status:** Built in simulated mode (F-012 implement; checked against the code at T091). ADRs 001 to 004 stay as proposed for a person to accept.

**F-012 containers and trust boundaries**

```text
 Trust boundary A: callers -> job-control interface (loopback in simulation; private network from the BFF in a client environment)
+--------------------------+   bearer token    +------------------------------------------------------+
| Scenario engine / tests  | ----------------> | Background service (services/background)             |
| BFF (client env, later)  | <---------------- |  api: job-control (contracts/job-control.openapi)    |
+--------------------------+   problem details |  domain: scheduler, job runner, trigger policy,      |
                                               |          held-aside, recipient guard, run history    |
                                               |  ports -> adapters (in-memory stores; mock tokens)   |
                                               +----+-------------+--------------+------------------+--+
                                                    |             |              |                  |
       Trust boundary B: service -> Power Automate  |             | C            | D                | E
                                                    v             v              v                  v
                                     +----------------------+ +---------------+ +----------------+ +------------------+
                                     | CON-09               | | CON-13        | | Audit log      | | Hub-user list    |
                                     | connectors/          | | (F-008; test  | | (F-008; test   | | (SYS-001, F-004; |
                                     | power-automate       | | double now)   | | double now)    | | test list now)   |
                                     +----------+-----------+ +-------+-------+ +--------+-------+ +------------------+
                                                |                     |                  |
                         simulated: loopback    |                     v                  v
                         sandbox/live: SYS-007  v              SYS-011 security monitoring (inside the
                                     +----------------------+  environment that runs the hub; `general`
                                     | Flows mock (SIM 5.16)|  alerts only once its catalogue entry lists it)
                                     | or Power Automate    |
                                     +----------------------+
```

Boundaries: **A** caller to service (token verified, role and rule checked on every request, refusals audited); **B** service to Power Automate (service identity, data-class filter `general` only, Australia only, headroom 50%); **C** service to security monitoring (support alert, five fields, `general`); **D** service to audit log (`security`, the only place a person's identifier is kept); **E** service reading the hub-user list (`general-personal`, never logged). No component sends to a person or organisation outside the client; there is no port for it.

**F-012 data flows**

1. The scheduler (or a manual trigger through the job-control interface) starts a run of a job; at most one run per job is active.
2. The job runner claims each work item by its idempotency key and calls a connector port; CON-09 adds the request identifier and client tracking identifier, filters fields by data class and keeps to 50% of the platform limit.
3. Results are recorded once per item; the run history entry records counts, categories and references only.
4. An item that keeps failing is held aside with its scope and sensitivity, and one support alert goes to the CON-13 port.
5. A person's action (manual trigger in a client environment, send-back, discard, elevated content read) and every refusal writes an audit record; the run history holds only its reference.
6. A notifying job's recipients pass the recipient guard; only hub users receive; refusals are counts.

**S1 — scheduled and manual start**

```text
Clock -> Scheduler: wake
Scheduler -> Scheduler: due times since last scheduled time (missed count)
Scheduler -> Job runner: start run (startedBy schedule, late + firstMissedTime + missedCount if missed)
Job runner -> Run history store: entry outcome running
Scenario engine -> Job-control API: POST /v1/jobs/{jobId}/runs (mock token, Idempotency-Key)
Process start -> main.ts: verifier passed in (required); profile and rule read (no profile = client)
main.ts -> Process start: client profile with mock-token verifier or rule simulation -> refuse to start (explicit error)
Job-control API -> Caller verifier: token -> callerKind
Job-control API -> Trigger policy: JOB_TRIGGER_RULE allows callerKind?
Trigger policy --> Job-control API: allowed
Job-control API -> Job runner: start run (startedBy manual)
Job-control API --> Scenario engine: 202 run history entry

Failure paths:
Job-control API -> Trigger policy: client rule, callerKind scenario-engine
Trigger policy -> Audit log: job.manual-trigger.refused (callerKind, reasonCategory, userId if token valid)
Trigger policy -> Run history store: entry outcome refused, auditRecordRef
Job-control API --> Caller: 403 problem details (caller-kind-not-allowed); nothing runs
Caller with no or real token --> Job-control API --> Caller: 401; audit record callerKind unauthenticated, no userId
Start while a run is active --> Caller: 409 run-active, activeRunRef; entry skipped-overlap
Audit log unavailable --> Caller: 503 dependency-unavailable; nothing runs
```

**S2 — flow start and status through CON-09 (IT-110)**

```text
Job runner -> CON-09: startFlow(flowName, clientTrackingId = itemRef)
CON-09 -> Data-class filter: drop fields SYS-007 may not receive (log names)
CON-09 -> Headroom: wait if 50% of the period's limit is used
CON-09 -> Flows mock / Power Automate: POST .../triggers/{manual}/run (x-ms-client-request-id, x-ms-client-tracking-id)
Flows mock --> CON-09: 202 FlowRun
CON-09 -> Mapping: copied FlowRun -> canonical flow run
CON-09 --> Job runner: success (the canonical run: run name and status from the 202 reply)
Job runner -> Work item store: record result once under itemRef
(getFlowRun is a CON-09 operation; the synthetic test job does not poll it, because the reply to the start already carries the status)

Failure paths:
Flows mock --> CON-09: 429 Retry-After 30 -> CON-09 waits >= 30 s, retries; still 429 after the retry limit -> item held aside, one alert
Flows mock --> CON-09: 503 (down) -> retry with back-off -> circuit opens -> item stays pending, later items wait without a call, run partial (itemsWaiting), a later run finishes them
Flows mock (slow 10 s) -> CON-09 time limit (< 10 s) -> timeout -> retry -> circuit opens -> item waits (as for 503)
Reply does not match contract -> bad_data -> item held aside, no retry
Page nextLink on another origin than CON09_BASE_URL -> bad_data; no request made, credential not sent
Time-out or lost connection, then the start is re-sent -> CON-09 lists runs first, finds clientTrackingId -> returns the existing run (one run). A reply with an error status is not looked up: the target refused the call
CON09_MODE=live in simulation -> factory refuses
```

**S3 — manual tick of a scheduled flow**

```text
Scenario engine -> Job-control API: start job now
Job runner -> CON-09: sendTick(flowName)
CON-09 -> Flows mock: POST .../triggers/{recurrence}/run
Flows mock --> CON-09: 202 new run
Failure path: flow name unknown -> 404 -> not_found -> run history failureCategory not_found
```

**S4 — held aside and support alert**

```text
Job runner -> Work item store: item held-aside (scope, sensitivity, failureCategory)
Job runner -> Support alert sink: SupportAlert (alertId, jobId, runId, occurredAt, failureCategory)
Support alert sink -> CON-13: send (F-012: CON-13 test double)
CON-13 -> Data-class filter: is `general` approved for SYS-011 in the catalogue?
Data-class filter --> CON-13: approved -> sent to SYS-011 inside the hub's environment (the sink dedupes on alertId)
Failure paths:
Catalogue in this branch lacks `general` for SYS-011 -> refused, alert kept for resend, logged by name
CON-13 down -> alert kept for resend; readiness shows circuit-open for CON-13
```

**S5 — held-aside send-back, discard and content read**

```text
Hub administrator (via BFF later) -> Job-control API: POST /v1/held-aside-items/{itemRef}/send-back
Job-control API -> Caller verifier: token -> callerKind hub-administrator? (the role comes from the verifier, F-006 later; a test role check now)
Job-control API -> Audit log: held-aside.send-back (userId), written before anything changes
Job-control API -> Work item store: held-aside -> pending
Job-control API -> Job runner: send-back run
Job-control API --> Administrator: 202; run history action holds auditRecordRef only
Failure paths:
Discard with no reason category -> 400 reason-required; nothing changes
Discard with category (+ optional free text) -> audit record holds category and text; run history holds the category only
Caller not hub administrator -> 403; audit held-aside.action-refused
GET .../content without approved elevation (administrator or UST support) -> 403 elevation-required; audit held-aside.content-refused
Audit log down -> 503; nothing changes
```

**S6 — notification recipient check**

```text
Synthetic test job -> Recipient guard: NotificationIntent(recipients)
Recipient guard -> Hub-user directory: is each recipient a hub user? (F-012: test hub-user list)
Recipient guard -> Notification sink: hub users only
Recipient guard -> Run history: refusedRecipientCount, recipientRefusalReason not-a-hub-user (no recipient, no list)
Failure path: hub-user directory unavailable -> all recipients refused (fails closed), count recorded, nothing sent
```

**S7 — start-up recovery and missed times**

```text
Process start -> Job runner: recover()
Job runner -> Run history store: runs still `running`?
Job runner -> Run history store: mark each `interrupted`
Job runner -> Work item store: items `in-progress` -> `pending` (content unchanged)
Job runner -> Job runner: start one run (startedBy recovery) for each job with pending items
Process start -> Scheduler: tick at start-up
Scheduler -> Run history store: latest scheduled start for each job
Scheduler -> Job runner: one run (startedBy schedule, late, firstMissedTime, missedCount) however many times were missed
Failure path: a run of the job is already active (the recovery run) -> the missed time is recorded as skipped-overlap
Evidence note: the stores outlive the service object in the tests; a real restart needs the durable adapters (DEC-F012-02)
```

**Stand-ins (D-Q7)**: test double for CON-13 and the audit log, test hub-user list, test role check, test elevation and the mock-token caller verifier live in `tests/stand-ins/` and are never in a deployable package. `main.ts` takes the caller verifier as a required argument; only the simulated start script passes the mock-token one.

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process. Rolling back F-012 also needs `npm run generate` to rebuild the previous seeds; F-012 adds no cloud resource and its stores are in memory.

F-005: reverting its merge removes the connector, mock, canonical model and gateway and restores pack 1.0.0 and its 24 seeds. No tenant, store or cloud resource is touched.

**Proposal (F-004):** Reverting F-004's merge commit returns the web app and backend to placeholders and removes CON-01, the identity mock and the shared-module extensions; `npm run generate` then rebuilds pack 1.0.0. No tenant, Azure resource or store exists to undo. App registrations or register entries a person made in the UST sandbox tenant stay or go by that person's decision.

**Proposal (F-009):** Reverting F-009's merge commit removes `services/bff/src/directory-access/`, `services/bff/src/job-control/`, the CON-01 reads, the identity mock 1.1.0 additions and the PAM hook; `npm run generate` rebuilds pack 2.4.0; a person removes `directoryPickup` and `jobControl` from `environments/` profiles. No store, resource or data exists to undo. While rolled back, access follows the token only (F-006 D2) and the one-hour rule is not met.

## F-009 joiners, movers and leavers

**Proposal (F-009, plan stage; for G3; updated for plan feedback 1).** Plan: `specs/009-joiners-movers-and-leavers/plan.md`. Hub access follows the directory within one hour without anyone acting in the hub, and fails closed when membership cannot be confirmed. A UST support administrator's business access follows F-008's elevation check, not the hour. F-012 job control goes through the backend so it follows the same hour (DEC-F009-04 option (b), ADR-006). No new service, store, region, dependency or Graph permission; new backend routes only for the job-control relay (CR-F009-03).

### Context view (delta)

```text
[Client identity team] --changes users and groups--> [SYS-001 Entra ID]
[SRIH backend] --CON-01 as the service, read only (Directory.Read.All): members and account state of pick-up groups--> [SYS-001]
[SRIH backend] --permission.change, flow.failed (security) via F-008 outbox and CON-13--> [SYS-011 security monitoring]
[SRIH backend] --hasActiveElevation (hub's own elevation record; F-008)--> [F-008 elevation store]
[SRIH backend] --job-control relay, as the user, after membership confirmation--> [F-012 background service]
Simulated only: [SYS-012 PAM mock] --support-group change (mock to mock, never read by CON-01)--> [SYS-001 identity mock]
```

### Container view (delta)

| Container | Change |
|---|---|
| `services/bff` | New module `src/directory-access/`: directory pick-up (timer and on demand; record timestamped with the run start), in-memory membership record (disabled leavers kept), `confirmMembership` on every `/api` request, access-change events, pick-up health on its own one-minute timer, `supportAccessFor` (records and documents). New module `src/job-control/`: relay to F-012 job control after confirmation. Verifier returns `iat`. `startBackend` takes a hub clock |
| `connectors/entra-directory` (CON-01) | New reads `listGroupMemberAccounts` (refuses the support group, Q7) and `getUserAccount` |
| `mocks/identity` | 1.1.0: change route, `users/{id}` account read, `identity.change` engine intake, members `$select=id,accountEnabled`, status lists |
| `mocks/sys-012-privileged-access` | `onSupportGroupChange` hook; `pam.request` engine intake |
| `scripts/start-local.ts` | Shares the run's simulated clock with the backend; registers engine job triggers `directory-pickup`, `directory-pickup-health`, `elevation-reconcile`, `security-event-dispatch`; one in-memory F-008 outbox and elevation store shared by the backend and the F-008 jobs; wires the PAM-to-identity hook (`scripts/pam-identity-bridge.ts`); builds the relay's services (F-006 job-action decision, a persona's mock token) and starts the F-012 background service on loopback. The relay's target address is the profile's `jobControl.baseUrl` (a person adds it to `environments/`, DEC-F009-07); without it the relay routes do not exist |
| `services/background` (F-012) | Unchanged; reached by people only through the backend's relay (F-012 contract) |
| `apps/web` | One retry on `token_predates_change`; 503 message "We can't confirm your access right now. Try again in a few minutes." |

### Trust boundaries and data flows

TB1 browser ↔ backend (token; problem replies). TB2 backend (CON-01) ↔ directory (service token; `id`, `accountEnabled`; `general-personal`). TB3 backend → F-008 outbox → CON-13 → SYS-011 (`security`). TB4 backend → F-008 check (in-process). TB5 tests or engine → identity mock control and intake (synthetic). TB6 PAM mock → identity mock (in-process, simulated only; `security`). TB7 backend → F-012 background service job control (relay, as the user; private network when hosted). Detail: `specs/009-joiners-movers-and-leavers/threat-model.md`.

### Text sequences (each with its failure path)

Sequence 1, scheduled pick-up and access-change events (FR-011, FR-012, FR-013):

```text
Timer or engine tick (directory-pickup) -> Directory pick-up: runNow
Directory pick-up -> hub clock: startedAt = now   [taken BEFORE the first group request]
Directory pick-up -> CON-01: listGroupMemberAccounts(g) for each pick-up group
CON-01 -> SYS-001 / identity mock: GET /v1.0/groups/{g}/members?$select=id,accountEnabled (pages by @odata.nextLink)
SYS-001 --> CON-01: 200 page(s)
Directory pick-up -> CON-01: getUserAccount(u) for each user in the previous record who is in no group now
CON-01 -> SYS-001 / identity mock: GET /v1.0/users/{u}?$select=id,accountEnabled -> disabled: keep with no groups; enabled or 404: drop
Directory pick-up -> diffMemberships(previous, next): access changes
Directory pick-up -> F-008 enqueueSecurityEvent: one permission.change per change (eventKey per change and read slot; shared outbox)
Directory pick-up -> Membership record: replace whole; readAt = startedAt (the run START); new memberships' groupSeenAt = finish time
Pick-up health -> onSuccess(startedAt): lastSuccessAt = startedAt; lastSuccessSlot = slotOf(startedAt)

Failure: 429 -> wait at least Retry-After, retry up to retryLimit; then the run fails, record kept
Failure: 503 down, 504 or time-out (slow beyond 20 s) -> retries with back-off; then the run fails, record kept, failure logged
Failure: bad_data (502) -> category bad_data reported, NOT retried; run fails; record kept (nothing granted from a malformed reply)
Failure: slow run (throttled, many minutes) then later runs fail -> refused from startedAt + 60, not finish + 60
Failure: duplicate member in a page -> kept once, duplicateCount + 1
Failure: support group id requested -> CON-01 refuses before any request (forbidden)
Baseline: first success after start -> record set, no events
```

Sequence 2, a change played into the identity mock (FR-014, FR-017):

```text
Scenario engine -> mock-control: POST /v1/mock-runs/{runId}/engine-events (identity.change leaver {user})
Identity mock intake -> sys-001-changes: find the one planned change (user, leaver)
Identity mock -> run state: applyDirectoryChange(step) for each step; request log entry
Identity mock --> engine: 202 (request log: applyDirectoryChange applied | already_in_effect per step; identity.change played:<changeId>)
Engine -> run report: expected vs actual

Failure: no planned change, more than one, or mover scope mismatch -> 422 event_refused, reason no-planned-change (every step checked before the first is applied); reported as a mismatch
Failure: change-records file refused (e.g. no GEN-009 review) -> 422 event_refused, reason change-records-refused
Failure: control call with a non-mock or no token -> 401, nothing applied
Reset -> run state returns to the seed
```

Sequence 3, a request after a change (FR-002 to FR-006, FR-010):

```text
Web app -> Backend: GET /api/... (Bearer token)
Backend -> F-004 verifier: verify; claims incl. groups, iat
Backend -> confirmMembership(claims, record, now)
  now − readAt ≥ membershipMaxAgeMinutes (readAt = run start) -> 503 identity_unavailable, "We can't confirm your access right now." (log: membership_unconfirmed)
  account disabled in record (also when kept with no group) -> 401 not_signed_in (log: account_disabled)
  gain seen after iat -> 401, WWW-Authenticate error_description="token_predates_change"
  else -> confirmed groups = token groups ∩ record groups
Backend -> checkHubGroups / rolesHeldBy / F-006 accessOf (confirmed groups)
Backend -> CON-08 records or F-007 documents gateway (canSee on confirmed access) as the user
Backend --> Web app: 200, or F-004/F-006 refusal

Gain path: Web app <- 401 token_predates_change -> MSAL acquireTokenSilent(forceRefresh) -> retry once -> 200
Failure: refresh fails (account disabled) -> sign-in refused by the identity service; web app shows "You are not signed in."
Failure: second 401 token_predates_change -> no further retry; message shown
```

Sequence 4, late pick-up event (FR-025; Story 4 scenario 6):

```text
[t = 0] Last successful run started (lastSuccessAt = readAt = t0)
Case A: Directory pick-up -> CON-01: later reads fail (identity mock down) -> Pick-up health: onFailure(unavailable)
Case B: pick-up stopped (stop() called) or a run never returns -> no onSuccess, no onFailure
Health timer (own one-minute timer on the hub clock, independent of the pick-up; or engine tick directory-pickup-health) -> Pick-up health: check(now)
[t = 30 min] Pick-up health -> F-008 enqueueSecurityEvent: flow.failed (flowId=directory-pickup;step=read_members;refusal=unavailable | stopped), eventKey flow.failed:directory-pickup:<lastSuccessSlot>
F-008 dispatch -> CON-13 -> SIEM mock: event; rule "Flow failure" raises one alert
[t = 60 min] Backend: every /api request -> 503 (membership unconfirmed)

Failure: further failed runs or minutes in the same outage -> no second event (eventSentForSlot = lastSuccessSlot)
Recovery: a read succeeds -> new lastSuccessSlot; a later 30-minute outage -> one new event
Replicas: last success in the same slot -> one event (shared outbox, same key); different slots -> at most one per replica
Failure: outbox or CON-13 down -> event waits in the outbox (F-008 retry); access behaviour unchanged
```

Sequence 5, support administrator under elevation (FR-026 to FR-029; IT-24, IT-36, IT-74):

```text
Scenario engine -> PAM mock: pam.request request, approve
PAM mock -> identity mock (hook): add_membership support group  [simulated only; CON-01 never reads it]
Engine tick elevation-reconcile -> F-008 reconcile job -> CON-14 -> PAM mock: approvals -> hub elevation store; privilege.elevated (start)
Web app (support admin) -> Backend: GET record
Backend -> supportAccessFor -> hasActiveElevation(store, oid, now): {active, scopes, levels}
  active -> scopes and clearance replaced; F-006 decides; restricted read -> record.read with adminRole=support_admin -> SIEM alert "Administrator reading a restricted record"
  not active -> 403 not_allowed; no record.read
[approved end] -> next request 403 at once (no hour); F-008 sends privilege.elevated (end)

Failure: PAM removal_fails -> identity mock still shows membership; hub still refuses from the approved end
Failure: check throws -> 403 not_allowed (log: elevation_check_failed)
Documents: the same check in the F-007 documents gateway before any CON-05 call
```

As built (T053, T055; `services/bff/src/directory-access/support-access.ts` `applySupportAccess`): refused means the
user's roles, scopes and clearance are emptied, so F-006 answers 403 `not_allowed`; elevated means scopes are replaced
by the elevation's and clearance set per scope, and the request's access carries the `elevatedForSupport` mark. The
mark switches on F-006's one view-only grant for `support_admin` on business records (`role-rights.ts`,
`while-elevated`; CR-F009-04). Export, change and delete stay refused. The PAM `pam.request` intake and the hook are
built. The engine plays the pack's planned change records through `identity.change` action `planned` (CR-F009-05),
and the generated scenario files in `tests/scenarios/f009/` run with 100% actual = expected (T046).

Sequence 6, job-control action through the backend (DEC-F009-04 option (b); FR-001, FR-002; ADR-006):

```text
Web app or admin client -> Backend: POST /api/job-control/v1/held-aside-items/{itemRef}/discard (Bearer, Idempotency-Key)
Backend -> F-004 verifier; confirmMembership; checkHubGroups; rolesHeldBy   [confirmed groups]
Backend -> packages/access-model: decideAction(accessOf(confirmed groups, settings, oid), "edit", JOB_ACTION_TARGET)
  allowed -> Backend -> F-012 background service: POST /v1/held-aside-items/{itemRef}/discard (as the user; same Idempotency-Key)
             F-012 decides again (F-006 job-action decision, unchanged) --> reply relayed unchanged
  refused -> 403 not_allowed; nothing sent to the background service

Failure: administrator removed from their groups, old token, after the next read -> 403; 0 requests forwarded
Failure: administrator's account disabled -> 401 not_signed_in; 0 forwarded
Failure: membership unconfirmed (≥ 60 min since the last successful run's start) -> 503; 0 forwarded
Failure: background service does not answer in time -> 503 dependency-unavailable; caller may retry with the same Idempotency-Key
Failure: profile has no jobControl -> route not registered -> 404
```

### Processing locations (F-009 rows)

| Container or area | Processing location | Status |
|---|---|---|
| `services/bff/src/directory-access` | As `services/bff` (workstation or CI; `australiaeast` when F-011 hosts it) | F-009 proposal |
| CON-01 pick-up read | Inside the backend process | F-009 proposal; SYS-001 residency placeholder unchanged (catalogue owner) |
| `mocks/identity` 1.1.0, PAM hook | Loopback on workstation or CI | F-009 proposal; test only |
| `services/bff/src/job-control` relay → F-012 | Inside the backend; target on loopback now, private network in `australiaeast` when hosted (F-011) | F-009 proposal |

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/plan.md` | Working draft | `d529b20de018` |
| `specs/009-joiners-movers-and-leavers/plan.md` | F-009 plan, for G3 | see `governance/packs/009-joiners-movers-and-leavers/G3-pack.md` |
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feedback-applied draft | `5a29775fda58` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 G3 draft | `33bc95aae696` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (this checkout) | `54fc883f1800` |

| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/plan.md` | F-043 G3 draft | See G3 pack |
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 G3, after feedback #1 | `dba33ee824d6` |
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3 draft, after plan feedback 1 | `b6d74cde11a7` |
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `specs/012-background-service-and-scheduled/plan.md` | G3 draft | see G3 pack |
| `specs/008-audit-labels-security-monitoring/spec.md` | Draft for G3 re-approval (G2 approved `729baa642f0b`) | `104a8be1c81a` |
| `specs/008-audit-labels-security-monitoring/plan.md` | G3 draft | in the F-008 G3 pack §1 |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.

## 8. F-011 Azure hosting as code (Proposal, plan stage)

**Source:** `specs/011-azure-hosting-as-code/plan.md` and ADR-001 to ADR-006 in that folder. Nothing in this section is deployed by an agent. A person places a profile, previews and deploys.

### 8.1 Context

```text
                 +--------------------+        reads         +----------------------------+
 Platform owner  | environment profile| <------------------- | profile check (npm run     |
 (a person) ---> | infra/profiles/ ,  |                      | check:profile), offline    |
                 | environments/      | -------------------> | describe step (npm run     |
                 +--------------------+   accepted only      | hosting:describe), offline |
                          ^                                  +-------------+--------------+
                          | references file (outside repo)                 | template.json + parameters.json
                          |                                                v
 Platform owner ----------+------------------- what-if / deploy (person, JIT) ----> Azure subscriptions
                                                                                    (Australian regions only)
 Hub users -- HTTPS --> one entry point per environment --> web app, BFF (background service internal)
```

### 8.2 Containers per environment and the mock hub

```text
 Internet
    |  B1: TCP 443 only (RT-01)
    v
+------------------- Environment resource group (own subscription) ----------------------------+
| [Public IP] -> [Application Gateway v2, TLS >= 1.2, identity]                                 |
|                    |  B2: /     -> web app (internal ingress)       RT-03                       |
|                    |      /api/* -> backend-for-frontend (internal)                            |
|  [Private DNS zone: environment default domain -> internal IP; entry point resolves names]    |
|  [Container Apps environment, internal]                                                        |
|     web app (MI)   backend-for-frontend (MI) --RT-04--> background service (MI, no ingress)   |
|        |  B3: key vault (RT-05), registry (RT-06), Azure Monitor (RT-07), Entra ID (RT-08)     |
|  [Key vault]  [Container registry]  [Log Analytics + Application Insights]  [Budget 70/90]    |
|  [Private endpoints: mock hub environment, mock hub key vault]  (UST internal only, RT-10/11)  |
+------------------------------------------------|-----------------------------------------------+
                                                 | B4: private endpoint, approved by the hub
                                                 v
+------------------- Mock hub resource group (own subscription; UST internal only) ------------+
|  [Container Apps environment, internal, public network access disabled]                       |
|     mock hub app (MI) runs the F-002 mock package                                             |
|  [Key vault: the mock key]  [Container registry]  [Log Analytics]  [Budget 70/90]             |
|  No public IP, no entry point (D-01)                                                          |
+-----------------------------------------------------------------------------------------------+
```

Trust boundaries: B1 internet ↔ entry point; B2 entry point ↔ components; B3 components ↔ Azure services; B4 simulation environment ↔ mock hub; B5 repository ↔ the person's references store; B6 person ↔ subscription (just-in-time elevation).

As built (checked against `infra/` when the templates were written): the virtual network, its three subnets and security groups are created in the first pass, so the entry point subnet exists before the gateway does; the mock hub link and the vault and registry endpoints share one helper module, `infra/modules/private-endpoint.bicep`. Every resource type of the plan table "New resource types" is declared in `infra/`; none is left unbuilt. The compiled-template counts of zones and endpoints are confirmed by the deployment preview (S-01), because the Bicep CLI was not available when this section was checked.

### 8.3 Processing locations added by F-011

| Container or store | Processing location | Status |
|---|---|---|
| Profile check, describe step | Developer workstation or CI runner | Proposed; offline, no sign-in |
| Entry point, container apps, key vault, registry, log store | The profile's region, one of the four Australian regions | Proposed; deployed by a person |
| Mock hub | The mock hub's region in the UST subscription, Australian | Proposed; UST internal profile only |
| Private DNS zones (per environment: default domain, plus hub-link and private-posture zones; counts by kind in the plan) | `global` metadata, DNS records only | Accepted 2026-12-01 (PD-02, FR-006) |
| Azure Monitor ingestion endpoint | Public endpoint, Entra ID sign-in; the workspace is in the profile's region | Accepted 2026-12-01 (PD-03, FR-013) |

### 8.4 Flows

1. **F-1 Check a profile:** the person or CI runs the check; it reads one file and the schema and prints a result. No network.
2. **F-2 Describe and deploy:** the describe step runs the check, refuses anything but *accepted*, writes the parameters file outside the repository and compiles the template; a person previews and deploys.
3. **F-3 Serve a user request:** browser to the entry point over TLS 1.2 or higher; `/` to the web app, `/api/*` to the BFF; components read secrets from the key vault through their own identity.
4. **F-4 Call a mock from a simulation environment:** a component calls the mock hub through the private endpoint in its own environment, after reading the mock key from the hub's vault.
5. **F-5 Budget alert:** Azure Cost Management sends the 70% (forecast) and 90% (actual) alerts to the resolved recipients. An Azure budget has no currency property, so the amount is in the billing account's currency; AUD is confirmed at sandbox check S-07 (found when the templates were written).
6. **F-6 Entry point certificate, two passes:** the first description omits the entry point; a person imports the certificate into the environment's key vault; the second description holds the entry point. The UST platform owner renews the certificate.

**F-1 text sequence: check a profile, with failure path**

```text
Person -> Profile check: check <profile>
Profile check -> Profile file: read (refuse over 256 KiB)
Profile check -> Value shapes: secret, GUID, mailbox, domain
Value shapes --> Profile check: none found
Profile check -> Schema subset: validate
Profile check -> Rules: FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027
Rules --> Profile check: no reasons; 12 placeholders
Profile check --> Person: not-ready-to-deploy, 12 placeholders, exit 2

Failure path:
Value shapes --> Profile check: secret-value at /environments/0/tags/owner
Profile check --> Person: refused, code and field only, value not printed, exit 1
```

**F-2 text sequence: describe and deploy, with failure path**

```text
Person -> Describe step: --profile --target SIM-DEV --references --artefacts
Describe step -> Profile check: check
Profile check --> Describe step: accepted
Describe step -> References file: resolve every ref: name
Describe step -> Bicep CLI: build infra/environment.bicep (offline)
Bicep CLI --> Describe step: template.json
Describe step --> Person: HOSTING DESCRIPTION WRITTEN: <folder outside repository>
Person -> Azure Resource Manager: what-if, then deploy (signed in through JIT elevation)
Azure Resource Manager --> Person: resources in the profile's Australian region

Failure paths:
Profile check --> Describe step: refused or not-ready-to-deploy
Describe step --> Person: check output, exit 1, nothing written
Describe step -> References file: resolve ref:sim-dev-subscription
References file --> Describe step: missing
Describe step --> Person: names the reference (never a value), exit 1, nothing written
Azure Resource Manager --> Person: allowed-locations policy refuses a region (last layer, AZ-02)
```

**F-3 text sequence: serve a user request, with failure path**

```text
Browser -> Entry point: HTTPS (TLS 1.2+), GET /
Entry point -> Web app: HTTPS, internal ingress
Web app --> Entry point: page with the web app's content security policy header
Entry point --> Browser: page, header passed through
Browser -> Entry point: HTTPS, /api/...
Entry point -> BFF: HTTPS, internal ingress
BFF -> Key vault: read secret with its managed identity
Key vault --> BFF: secret
BFF --> Browser: response through the entry point

Failure paths:
Browser -> Entry point: TLS 1.1 handshake
Entry point --> Browser: handshake refused
Internet -> BFF: direct request
BFF: no public address, no route (NSG deny-all); request never arrives
Entry point -> BFF: health probe fails
Entry point --> Browser: 502; the web app shell tells the user (F-010)
```

**F-4 text sequence: call a mock from SIM-DEV, with failure path**

```text
BFF (simulated mode) -> Mock hub key vault (private endpoint RT-11): read mock key with own identity
Mock hub key vault --> BFF: mock key (grant G-07, that one secret only)
BFF -> Mock hub (private endpoint RT-10): mock call with the mock key
Mock hub -> Mock hub key vault: check the key with its own identity
Mock hub --> BFF: synthetic result

Failure paths:
Mock hub: down or scaled to zero outside working hours
BFF <-- connector framework: unavailable (F-002 outcome), item not lost
Internet or an environment not in servedEnvironments -> Mock hub
Mock hub: no public route, no approved private endpoint; nothing arrives
BFF -> Mock hub key vault: read another secret
Mock hub key vault --> BFF: 403, grant covers the mock key only
```

**F-5 text sequence: budget alert, with failure path**

```text
Cost Management -> Budget: forecast cost reaches 70% of the monthly amount (AUD)
Budget -> Recipients: alert to the resolved role mailboxes
Cost Management -> Budget: actual cost reaches 90%
Budget -> Recipients: second alert

Failure path:
Describe step -> References file: alert recipient reference has no value
Describe step --> Person: refused, nothing written (no budget without recipients, FR-010)
```

**F-6 text sequence: entry point certificate, two passes, with failure path**

```text
Person -> Describe step: --target SIM-DEV (references file has no importedCertificates entry for SIM-DEV)
Describe step --> Person: description without the entry point; CERTIFICATE PENDING: SIM-DEV
Person -> Azure Resource Manager: what-if, then deploy (vault, apps, network; no gateway, no public IP)
Person -> Key vault: import the certificate (signed in through JIT elevation)
Person -> References file: add SIM-DEV to importedCertificates
Person -> Describe step: --target SIM-DEV again
Describe step --> Person: description with the entry point (gateway, public IP, grant to read the certificate)
Person -> Azure Resource Manager: what-if, then deploy
Entry point -> Key vault: read the certificate with its own identity
Azure Resource Manager --> Person: one published entry point

Failure paths:
Person -> Azure Resource Manager: deploy the second description, certificate not in the vault
Azure Resource Manager --> Person: gateway deployment fails; nothing else changes; import the certificate and redeploy
Certificate expires
Entry point --> Browser: handshake refused until the UST platform owner renews the certificate in the vault
```

### 8.5 Rollback

Code: revert the merge commit. Deployed resources (by a person only): delete the environment's and the mock hub's resource groups; key vaults stay soft-deleted for their retention period. No business record is held in any F-011 resource. Recovery into the recovery region assumes the primary's resources are gone: the profile names the recovery resource group, key vault and registry, and a person re-supplies the secrets and the certificate.

### 8.6 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3 draft, revised after feedback 1 | Same change |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |

## 9. F-013 record screens framework and the started system (built; awaiting G5)

**Source:** F-013 spec (G2 approved 2026-12-04, changed at the plan stage as G2 requires: `specs/013-record-screens-framework/checklists/spec-changes.md`) and plan (`specs/013-record-screens-framework/plan.md`). **Status:** built in simulated mode, awaiting G5. ADR-F013-01 to ADR-F013-04, CR-F013-01 (F-005) and CR-F013-02 (F-006) were accepted at G3; CR-F013-03 under the G10 restart decision. §9.1 to §9.7 are as planned; §9.8 adds what the tasks and implement stages changed.

### 9.1 Context

```text
 Hub user (browser) --HTTPS, bearer--> Web app (apps/web): list, record page, form building blocks; proving page (simulated only)
                                           |
                                           v  /api/* and /bff/v1/* (same request steps)
                               Backend-for-frontend (services/bff)
                               - F-013 read doors: listRecords, getRecord, searchRecords (records-bff.openapi.yaml)
                               - F-006 access decision + read sequence + access log (reused, unchanged)
                               - F-008 elevation routes, now mounted (DEC-F013-03)
                                           |  as the signed-in user
                                           v
                               CON-08 record store connector (F-005; + sort and one-table search, CR-F013-01)
                                           |
                       simulated: records mock (loopback)    sandbox (person): SYS-006 Dataverse    live: refused here
```

The web app calls only the backend-for-frontend (NFR-INT-06): no direct call is added.

### 9.2 Containers of the started system (one definition, ADR-F013-01)

```text
 npm run start:local  ----+                         +---- tests/helpers/started-system.ts (startSystem, free ports)
                          v                         v
              scripts/local-system/start-system.ts  (startLocalSystem: refuse live, start in order, ready, lines, stop all)
                          |  reads
              scripts/local-system/system-definition.ts (ordered parts)    scripts/local-system/served-contracts.ts
                          |
  +----------+----------+------------+--------------+------------------+-----------------+--------------+----------+
  |          |          |            |              |                  |                 |              |
 mock-     identity-  record-store document-store simulation parts:  backend (BFF)    background-    web-app
 control   mock       mock         mock           proxy, engine,     F-004/006/008/   service        (Vite dev
 (ONE run  (F-004)    (F-005)      (F-007)        probe readiness,   010/013 doors    (F-012; CON-09 server,
 manager)                                         mock-SYS-* (F-043,                  key from the   F-010 shell)
  ^ reset: resetMockRun on every run              F-003, F-008)                       flows mock)
  +-- flows-mock (F-012) on the same manager
```

Trust boundaries: **A** browser → backend (TLS, token checked on every request, per-client rate limit); **B** backend
→ CON-08 → records mock or Dataverse (as the signed-in user; the access log written by the service identity, P6);
**C** developer workstation → parts (loopback only; live refused before any part starts); **D** test process →
backend `testRoutes` (simulated and `SRIH_TEST_HARNESS=1` only; the test-only proving door, DEC-F013-01).

### 9.3 Data flows

1. The start command (or the helper) checks every mode is simulated, starts the parts in order, waits for each to be ready, prints one line per part and the total time; any failure stops all parts.
2. The list block asks `GET /api/v1/records/{table}` for the shown fields; the backend runs F-006's read sequence; the page, `maskedFields` and `allowedActions` return; the browser keeps the view state in memory.
3. The search block sends `POST /api/v1/records/{table}/search` with the keyword in the body; the backend searches one table through CON-08 (CR-F013-01), keeps only visible hits, logs, and returns them.
4. The record page asks `GET /api/v1/records/{table}/{id}`; a refused record and a missing one get the same 404.
5. One request identifier travels browser → backend → CON-08 → mock, and is in each log.

### 9.4 Text sequences (each with its failure path)

**S1 — start everything**

```text
Person -> start-local.ts: npm run start:local
start-local.ts -> start-system.ts: startLocalSystem(ports settings)
start-system.ts -> Mode check: profile mode, every connector mode, environment guard
Mode check --> start-system.ts: all simulated
loop each part in system-definition order
  start-system.ts -> Part: start(context)
  Part --> start-system.ts: listening (url)
  start-system.ts -> Part: ready()
  start-system.ts -> stdout: local-start: part=<name> url=<url> result=ready
end
start-system.ts -> stdout: local-start: ready-in-seconds=<n> (< 300)

Failure paths:
Mode check --> start-system.ts: a mode is live -> refused "Live mode is not allowed in a simulation environment. Nothing was started." -> exit 1, no part started
Part --> start-system.ts: start or ready throws (e.g. a seed of another pack version)
start-system.ts -> stdout: local-start: part=<name> result=failure reason="<plain words>"
start-system.ts -> started parts (reverse order): stop()
start-system.ts -> Person: exit 1; no ready line
Elapsed >= 300 s -> failure line "The start took longer than 5 minutes." -> stop all -> exit 1
```

**S2 — list a page (S2b search, S2c one record)**

```text
List block -> Backend: GET /api/v1/records/issue?fields=...&sort=title&order=asc&pageSize=25 (Bearer, X-Request-Id)
Backend -> Backend: request id, rate limit, input limits (fields, filters, sort, cursor binding), token checks
Backend -> F-006 access-reads.listRecords: role step (view, business)
F-006 -> Settings reader (as user): access settings (never cached)
F-006 -> CON-08 (as user): listRecords(issue, {fields + facts, where, orderBy, pageSize, cursor})
CON-08 -> Records mock: GET srih_issues?$select&$filter&$orderby=<column> asc,<id> asc&$top (x-ms-client-request-id)
Records mock --> CON-08: rows the user may see (RS-09), hidden columns null (RS-10)
F-006 -> F-006: second check canSee per row; mask hidden fields
F-006 -> Access log (service identity): one entry if restricted, ring-fenced or opinion fields (loggedReadOf)
Backend --> List block: 200 RecordPage {records[RecordView], pageSize, nextCursor (bound)}
List block -> Screen: "Showing 1 to 25", Next; focus to the heading on a page change

Failure paths:
F-006 role step refuses -> refusal logged -> 403 not_allowed -> "You don't have access to this."
Records mock throttled (429), retries exhausted -> 429 throttled + Retry-After -> busy message, no partial page
Records mock slow (10 s) -> timeout -> 503 unavailable -> "Something went wrong getting these records. Try again."
Records mock down or bad data -> 503 unavailable -> same message; no partial page shown as complete
Access log not writable -> 503 log_unavailable -> no record value returned
Cursor of another query, or after a restart -> 400 bad_request field=cursor -> list reloads page 1
Hidden-field filter or sort -> 400 bad_request field=<name>
S2b search: POST .../search {keyword}; a dropped hidden hit -> count = visible hits, no nextCursor; hidden-only term -> empty state, no count
S2c one record: store 404 or hub second check refuses -> 404 not_found (same body) -> "We can't find that record..."
```

**S3 — the door inventory**

```text
Inventory test -> startSystem(): started system (free ports)
Inventory test -> served-contracts.ts: contracts served by the backend and the background service
loop each operation
  Inventory test -> Identity mock: sign in as the allowed seeded user (PKCE); mock token for job control
  Inventory test -> Part: smallest valid request
  Part --> Inventory test: a declared status -> pass
end

Failure paths:
Part --> Inventory test: 404 on a declared path / 501 / 503 with no fault set -> fail naming METHOD path (operationId)
An OpenAPI file neither served nor excluded -> the guard test fails naming the file
A /api/test/ path answers in the command's system -> fail (T-08)
```

**S4 — a save through the test-only proving door (tests only; GAP-F013-01)**

```text
Form (useSave) -> Backend testRoutes: PATCH /api/test/records/issue/{id} (If-Match, Idempotency-Key, X-Request-Id)
Backend -> F-006 access request: decide (edit) against current settings; replay only if allowed
Backend -> CON-08 (as user): updateRecord(version, changes)
CON-08 -> Records mock: PATCH (If-Match)
Backend --> Form: 200 {version} -> status bar "Saved" (announced)

Failure paths:
Second press while in flight -> control disabled "Saving" -> no second call
Throttled (429, Retry-After >= the time left in CON-08's 30 s budget: ends at once, see 9.8.5) -> 429 throttled -> "The hub is busy right now. Your change was not saved. Try again in a minute." Input kept
Timeout -> outcome_unknown -> "The hub could not confirm the change." + "Open the record again..." Input kept
Backend no answer -> "The hub is not available right now. Nothing you saved has been lost..." Input kept
409 conflict -> "Someone changed this first. Nothing was changed." + Reload -> typed values offered to re-apply
Repeat key after access removed -> decided first -> 404 + log entry (no kept reply)
```

### 9.5 Processing locations added by F-013

| Component | Data classes | Where (F-013) | In Australia? |
|---|---|---|---|
| Web app building blocks and proving page | general, general-personal, sensitive, restricted, opinion (masked unless allowed); view state general-personal, memory only | browser on the developer workstation (loopback) | Yes (local); hosted by F-011 in an Australian region |
| Backend read doors | as above; cursor general | loopback | Yes (local); hosted by F-011 |
| Start command and helper | mock credentials (memory, 0600 file) | developer workstation | Yes (local) |
| Framework answer key | general-personal (invented people) | repository; never loaded | n/a (not hub data) |

### 9.6 Rollback (F-013)

Revert the F-013 merge commits (CR-F013-01's commits with them), then `npm run generate` to rebuild the previous
pack and seeds. No data migration, cloud resource or tenant change. Features built on the building blocks after
F-013 would need reverting first.

### 9.7 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/013-record-screens-framework/plan.md` | G3 draft | see the G3 pack |
| `docs/architecture/architecture.md` | before this change | `57ef7e9a9aeb` |

### 9.8 Added at the tasks and implement stages (T032)

**Source:** `specs/013-record-screens-framework/tasks.md` (G4), `architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md`,
`implementation-notes.md`. Labels: **Source** where a task or CR says it; **Proposal** where noted.

#### 9.8.1 CR-F013-02 on F-006's contract (Source: CR-F013-02, accepted at G3)

Two additive changes to `specs/006-access-model/contracts/access-bff.openapi.yaml`: the scope-change door carries
`x-srih-door-kind: write`, so the record-door convention check (RDC-01, RDC-03 to RDC-10, RDC-12) covers it; and the
`Problem.type` list gains `urn:srih:problem:identity_unavailable` and `urn:srih:problem:outcome_unknown`.
`services/bff/src/api/problem.ts` now sends `outcome_unknown` with its own type (503, same title). The web app reads the
kind from `type` only (`apps/web/src/shared/records/problem-messages.ts`), never from the title.

```text
Backend -> CON-08: change (as user)
CON-08 --> Backend: timeout (the store may have made the change)
Backend --> Web app: 503 {type: urn:srih:problem:outcome_unknown}
Web app -> Screen: "The hub could not confirm the change." + "Open the record again to see whether it changed before you try again."

Failure paths:
A problem type the web app does not know -> treated as unavailable -> nothing shown as saved or loaded
Identity service down -> 503 {type: urn:srih:problem:identity_unavailable} -> F-004's sign-in service words
```

#### 9.8.2 The eight tests moved onto the start helper (Source: T014, T015)

`tests/e2e/global-setup.ts`, `tests/integration/access-started-backend.test.ts`, `local-start-f008.test.ts`,
`local-start-simulation-failure.test.ts`, `local-start-simulation.test.ts`, `local-start.test.ts`,
`start-background.test.ts` and `tests/security/start-token.test.ts` now start the system only through
`startSystem()` (`tests/helpers/started-system.ts`), which runs the same `startLocalSystem` as `npm run start:local`.
Every assertion is kept (table in `implementation-notes.md`, "T015: moved tests"). `tests/unit/start-helper-guard.test.ts`
(TS-39) fails if any test file starts a part another way. The e2e run starts the web app through the helper too
(Playwright's `webServer` is gone), and with the test-only proving door (`provingWriteDoor: true`, boundary **D**).

#### 9.8.3 The background service as a started part (Source: T011, research R-02)

The start now includes F-012's background service after the flows mock. It is given a flows-mock run credential as its
CON-09 key, made at each start and held in memory only. Its job-control interface checks every caller's token with the
simulated mock-token verifier (from `tests/stand-ins/`, reachable only from the simulated start scripts), and decides job
actions from the token's groups and the seeded access settings (F-006 FR-025). The command prints no bearer (TS-01); the
helper gives tests `background.issueBearer`.

```text
start-system.ts -> flows-mock part: listen on loopback
start-system.ts -> Mock run manager: createRun() -> run credential (MOCK-TOKEN-..., memory only)
start-system.ts -> background-service part: startSimulatedBackground(port, con09Key = run credential, flowsUrl)
background-service -> start-system.ts: listening
start-system.ts -> background-service: GET liveness -> 200 -> local-start: part=background-service url=<url> result=ready
Caller -> Job control: request (Bearer)
Job control -> Mock-token verifier: check token (caller kind, user, groups)
Job control -> Access decision: job action allowed for these groups?
Job control --> Caller: 2xx

Failure paths:
Liveness answers other than 200 -> part=background-service result=failure -> every started part stopped -> exit 1
No bearer, or a token the verifier refuses -> 401; groups without the job right -> 403; nothing is run
CON09_MODE=live (or any live profile) -> refused before any part starts -> exit 1
A flows-mock call with a credential of another run -> refused by the flows mock (credential is per run)
```

#### 9.8.4 The hosted cursor key hand-off to F-011 (Source: OI-F013-04, A-T019-4)

The read doors bind every paging cursor to the caller, table and query with a key (`services/bff/src/api/record-cursor.ts`).
In simulated mode the backend makes a new key at each start, so old cursors stop working after a restart (R-09). A
hosted backend runs more than one instance, so they must share one key: F-011 supplies it as `cursorKey` to
`createBackendServer` from its key store. Until it does, a hosted backend answers 503 on every read door (fail closed).

```text
F-011 hosting -> Key store: read the cursor key (managed identity)
F-011 hosting -> createBackendServer({ cursorKey })
List block -> Backend instance A: GET page 1 -> nextCursor (bound with the key)
List block -> Backend instance B: GET with cursor -> same key -> page 2

Failure paths:
No cursorKey outside simulated mode -> 503 unavailable on every read door; nothing is listed
A cursor bound to another caller, table or query, or made with another key -> 400 bad_request field=cursor -> the list shows page 1
```

#### 9.8.5 PROPOSAL CR-F013-04: a throttled call ends at once when Retry-After uses up the whole budget

Found by T030 (Observed). F-002's `connectors/shared/retry.ts` ended a throttled call early only when Retry-After was
greater than the time left; when the store answered 429 within the same millisecond with Retry-After equal to CON-08's
30 s budget, it waited the whole budget and ended as `timeout`, which the user saw as "could not confirm" rather than
"busy". The comparison is now "greater than or equal". CON-08 and the document-store connector use the option; their
tests pass unchanged. A person accepts or rejects this at G5 (`implementation-notes.md`, PROPOSAL CR-F013-04).

```text
CON-08 -> Store: request (attempt 1)
Store --> CON-08: 429, Retry-After 30 s (0 ms elapsed; 30 s left)
CON-08 -> CON-08: Retry-After >= time left -> stop
CON-08 --> Backend: throttled (Retry-After 30 s) -> 429 throttled -> "The hub is busy right now..."

Failure path (before the change):
CON-08 -> CON-08: 30 s > 30 s is false -> wait 30 s -> budget used -> timeout -> 503 outcome_unknown -> "could not confirm"
```

## 12. F-019 assistant connector and AI controls (proposal, plan stage)

**Rebase note (2.8.0 round):** this section was written as section 10 before F-014 and F-017 merged; it is numbered 12 now, and its sub-sections 12.1 to 12.6 were 10.1 to 10.6. The assistant mock moved from port 3445 to **3447** because F-017's Outlook mocks hold 3445 (mail) and 3446 (calendar).

**Source:** `specs/019-assistant-connector-and-ai/` (spec approved at G2 and changed to apply its note; plan, data model, contracts, ADR-F019-01 to ADR-F019-05, CR-F019-01 to CR-F019-04). **Status:** Proposal for G3. Identifiers (outcomes, rules SCK, AST, SB) are those of the F-019 data model.

### 12.1 Context

```text
 Hub user (browser) --HTTPS, bearer, X-Request-Id--> Web app (Ask pane is F-028; admin screen is F-034)
                                                          |
                                                          v  POST /api/v1/assistant/questions ; /api/v1/ai/switch ; /api/v1/ai/field-modes/...
                                              Backend-for-frontend (services/bff)
                                              - assistant module: ask, source check (SCK-01..07), AI query entry
                                              - AI controls: switch (srih_setting ai.enabled), field modes (srih_aifieldmode)
                                                 |                |                         |                    |
                                     as the user |                | as the user             | as the user        | service writer (existing)
                                                 v                v                         v                    v
                                 CON-11 assistant connector   F-006 readOne -> CON-08   F-007 documents      F-006 access log,
                                 (connectors/assistant)       (records)                 gateway -> CON-05    F-008 outbox -> SYS-011
                                                 |
                     simulated: assistant mock (loopback 3447)    sandbox (person, after OI-01, OI-02, OI-05): SYS-009    live: refused
```

The web app calls only the backend-for-frontend; no direct call is added (NFR-INT-06).

### 12.2 Containers and trust boundaries

```text
+-------------+ X-Request-Id +--------------------------------+  askQuestion(question, user token, request id)  +---------------------------+
| Web app     | -----------> | BFF assistant module           | ----------------------------------------------> | CON-11 connector          |
| (F-028)     | <----------- | services/bff/src/assistant     | <---------------------------------------------- | connectors/assistant      |
+-------------+  answer view +----+-----------+---------+-----+   answer | no_sources_found | write_refused     +-------------+-------------+
                                  |           |         |           | error                                                  | HTTPS >= TLS 1.2
                    readOne as U  |           |         | one ai.query event + one ai-query access-log entry                | user's delegated token
                                  v           v         v                                                                    v
                      +-----------+--+ +------+-----+ +-+----------------------+                      +------------------------+   +----------------------+
                      | CON-08 ->    | | CON-05 ->  | | access log (F-006),    |                      | Assistant mock         |   | SYS-009 Copilot      |
                      | records mock | | docs mock  | | outbox -> SYS-011 mock |                      | mocks/assistant :3447  |   | Studio (sandbox,     |
                      +--------------+ +------------+ +------------------------+                      | seed sys-009 (2.6.0)   |   | person; location TBD)|
                                                                                                      +-----------+------------+   +----------------------+
 Pack generator (data/synthetic) --seed sys-009, answer key (tests only)--------------------------------------------^
 contract: assistant-copilot-studio.openapi.yaml, read by connector AND mock
```

**Trust boundaries**

1. Browser → BFF: F-004 token checked on every request; per-client rate limit; question ≤ 2,000 characters.
2. BFF ↔ CON-11: in-process. The user's token crosses it and is never logged. The connector refuses a service identity.
3. CON-11 ↔ assistant: network, HTTPS with TLS 1.2 or higher, the user's delegated token (on behalf of the user in sandbox; a mock JWT plus run credential in simulated mode). The data-class filter runs before sending; only the question text and request id cross. In sandbox the BFF makes the on-behalf-of exchange with its confidential-client credential, for the Power Platform API audience only, and holds the exchanged token in process memory until its expiry at most (F-019 threat S-03, checked by a person: T-OBO-01).
4. BFF → records and documents stores: as the user (F-006, F-007), for every cited source.
5. BFF → access log and outbox: F-006's and F-008's existing create-only service writers.
6. Answer key: tests only. F-002 mock-control: unchanged loopback test boundary.

**Data flows**

1. The web app posts the question with a request id; the BFF checks token, rate limit and input, and reads `ai.enabled` as the user.
2. The BFF calls CON-11 with the user's token (in sandbox, the token from the on-behalf-of exchange, S7); CON-11 starts a new conversation and sends the one message; it reads the whole reply, drops every activity other than a message and the `srih.writeRefused` event, maps citations (`mapping.ts`), and returns `message`, `no_message` or `write_refused`. It maps the vendor shape only.
3. The BFF's `answer-view.ts` turns `no_message`, or a message with empty text or no citation, into `no_sources_found`; otherwise it checks every distinct source as the user (SCK-01 to SCK-07); one failure withholds the whole answer.
4. The BFF writes one `ai.query` event and one `ai-query` access-log entry (no text), then replies. Nothing is cached or kept.
5. The hub administrator changes the AI switch or a field mode through the BFF; the change is written as the user through F-006's configuration grant and logged as `settings-change`.

### 12.3 Processing locations

See section 3 (rows for `connectors/assistant`, `mocks/assistant` and SYS-009). SYS-009's location is not recorded; CON-11 refuses sandbox and live until it is recorded Australia (F-019 FR-015).

### 12.4 Text sequences (each with its failure path)

**S1 — ask and answer**

```text
Web app -> BFF: POST /api/v1/assistant/questions {question} (Bearer U, X-Request-Id R)
BFF -> BFF: request id, rate limit, token, body (1..2000 chars, only "question"), hub role (F-006 accessOf)
BFF -> CON-08 (as U): read setting ai.enabled            => true
BFF -> CON-11: askQuestion(question, token(U), R)
CON-11 -> Assistant: POST .../conversations (x-ms-client-request-id R)           => 200, x-ms-conversationid C
CON-11 -> Assistant: POST .../conversations/C {activity: message}                 => event stream ... end
CON-11 -> CON-11: validate, de-duplicate, drop every other activity type, map citations (mapping.ts)
CON-11 --> BFF: message {text, citations [record a, document d]}
BFF -> answer-view: message has text and >= 1 citation                            => check sources
BFF -> Source check: SCK-01..07 for a, d as U (S2)                                 => all pass
BFF -> Access log (service writer): ai-query, recordIds a,d, aiOutcome=answered
BFF -> Outbox: ai.query, step=answered;door=assistant;requestId=R;rows=2
BFF --> Web app: 200 {outcome: answered, aiGenerated: true, answerText, sources[{title, link} from the hub's reads]}

Failure paths:
No bearer -> 401 not_signed_in; no hub role -> 403 not_allowed; over the BFF rate limit -> 429 throttled
  -> F-006 refusal entry only; no AI query entry (not yet a valid question, DEC-F019-13); nothing sent
Question empty or > 2000 chars -> 400 bad_request field=question; nothing sent; entry bad_request
Assistant answers 401 (on-behalf-of token expired) or 403 (user may not invoke the agent)
  -> CON-11 unauthorised / forbidden, no retry -> 200 ai_unavailable (never a hub 401/403); entry ai_unavailable
ai.enabled false, missing or not a boolean -> 200 ai_switched_off; nothing sent; entry ai_switched_off
Unknown question, or no part the user may open -> CON-11 no_message, or message with no citation
  -> answer-view (BFF) decides 200 no_sources_found (same body)
Reply event srih.writeRefused -> 200 write_refused; entry refused; nothing changed
Assistant answers 404 or 500 -> CON-11 unavailable at once, no retry -> 200 ai_unavailable; entry ai_unavailable
Over the connector's per-user request limit (createPerUserRateLimiter) -> throttled, no call -> 429 throttled
Access log or outbox not writable -> 503 unavailable; no answer shown
```

**S2 — source check withholds the answer**

```text
BFF -> F-006 readOne(table, id) as U
F-006 -> CON-08 (as U): read record                     => 404 (hidden or deleted: the same answer)
F-006 --> BFF: not_found                                => SCK-02 fails: denied (PF1: fail closed)
BFF -> Access log: ai-query, outcome refused, aiOutcome=denied, recordIds
BFF -> Outbox: ai.query result=denied, step=denied;...;permissionTest=failed
Outbox -> SYS-011: rule ai_permission_test_failure raises the alert
BFF --> Web app: 200 {outcome: answer_withheld}  (no text, no source, nothing about the source)

Failure paths:
Citation kind unknown (a web page) -> SCK-01 -> withheld_unapproved_source; no alert
Document 404 as U (hidden or deleted) -> SCK-03 -> denied; alert (as above)
Record archived but still returned to U, draft, unconfirmed, unverified, or a superseded position version -> SCK-04..06 -> withheld_unapproved_source; no alert
One source denied and one unapproved -> denied wins (SCK-07); alert
Records store down -> 503 unavailable; no partial answer
```

**S3 — AI switch and field mode**

```text
Admin (U4) -> BFF: PUT /api/v1/ai/switch {enabled: false}
BFF -> F-006: role check (configuration edit: hub_administrator)       => allowed
BFF -> CON-08 (as U4): update setting ai.enabled
BFF -> Access log: settings-change, settingKey ai.enabled, old and new value hashes
BFF --> Admin: 200 {enabled: false, changedOn}
Next question (any user) -> S1 -> 200 ai_switched_off

Admin -> BFF: PUT /api/v1/ai/field-modes/{table}/{column} {mode: suggest}
BFF -> CON-08 (as U4): create or update srih_aifieldmode (approvedBy U4, approvedOn now) -> logged -> 200

Failure paths:
Not the hub administrator -> 403 not_allowed; nothing changes; refusal logged
mode auto (any approver named) -> 422 auto_not_available "Auto is not available in this build."; unchanged
Table and column not on the AI-enabled field list (DEC-F019-07) -> 400 bad_request field=column; no row
Store down -> 503 unavailable; unchanged
```

**S4 — mock start and seed**

```text
start-system.ts -> assistant-mock part: listen 127.0.0.1:3447 (shared run manager)
assistant-mock -> Seed loader: load sys-009; assertSeedPackVersion(2.6.0)
assistant-mock --> start-system.ts: ready -> "local-start: part=assistant-mock ... result=ready"

Failure paths:
Seed of another pack version -> refused -> part failure -> all parts stopped -> exit 1
Seed invalid against the assistant seed schema -> refused at generate (SB-01..05) or at load
Elapsed >= 300 s -> start fails
```

**S5 — faults**

```text
Scenario engine -> mock-control: PUT /v1/mock-runs/{run}/fault {mode}
slow (10 s): attempt limit -> timeout -> one retry (new conversation) -> timeout -> 504 timeout; never a partial answer
throttled (Retry-After >= time left, seconds or HTTP date) -> 429 throttled at once; (Retry-After 1 s) -> wait >= 1 s -> retry -> answer
bad_data: stream does not parse -> 502 bad_data; nothing from it returned; not counted by the breaker
duplicate: message twice -> one answer, once
down: 503 -> retry -> 503 -> 200 ai_unavailable; 5 questions in a row ending timeout, unavailable or throttled
  -> breaker open 30 s -> ai_unavailable at once, no call (bad_data, 401, 403 are not counted)
404 or 500 (stub client, not a mock fault mode) -> no retry -> 200 ai_unavailable
Mock back -> next question answered; no restart
Every case -> exactly one AI query entry; record doors keep working
```

**S6 — mode selection**

```text
createAssistantConnector(CON11_MODE=simulated) -> mock address; filter location "Australia" (loopback);
  extra headers {x-srih-mock-run: CON11_MOCK_RUN_CREDENTIAL} -> created
CON11_MODE=sandbox, location Australia, cross-region data movement off, permission approved, spend cap in force
  -> sandbox address; filter location = CON11_PROCESSING_LOCATION; extra headers {} -> created (a person only)

Failure paths:
CON11_MODE=live (any simulation environment) -> refused at construction; start exits 1
CON11_MODE=sandbox and any of: location not Australia (OI-02), cross-region data movement not confirmed off (OI-02, MS-27),
  permission not approved (OI-01), no AI spend cap in force (OI-05, A-11), a mock run credential set
  -> refused, naming each missing condition; nothing started
```

**S7 — sign-in to the assistant: on-behalf-of exchange (sandbox only; plan feedback 2 item 7)**

```text
Web app -> BFF: POST /api/v1/assistant/questions (Bearer hub token U, X-Request-Id R)
BFF -> BFF: validate hub token (F-004), hub role, ai.enabled (S1)
BFF -> Token cache (BFF process memory, key = U's oid + Power Platform API audience): exchanged token?
  hit and now < exp                                                    => use it
  miss, or exp reached
    BFF -> Entra ID: on-behalf-of request (assertion = hub token U, BFF confidential-client credential
                     from the key store, scope = Power Platform API, the one approved delegated permission)
    Entra ID --> BFF: access token T (aud Power Platform API, scp = that permission, exp)
    BFF -> Token cache: hold T in memory until exp at most; never on disk, in a log, a diagnostic or the browser
BFF -> CON-11: askQuestion(question, T, R)   (CON-11 never sees the hub token or the credential)
CON-11 -> SYS-009: POST .../conversations (Bearer T) -> S1 continues

Failure paths:
Exchange refused (consent missing, permission not granted, user not allowed), Entra ID unreachable or timed out
  -> no call to the assistant -> 200 ai_unavailable; AI query entry aiOutcome=ai_unavailable, event result=failed;
     diagnostic names the exchange failure without any token; never a hub 401 or 403
T expires between the cache read and the call -> assistant 401 -> CON-11 unauthorised, no retry -> 200 ai_unavailable;
  the cache entry is dropped so the next question exchanges again
Credential missing from the key store -> sandbox refused at start (nothing started), as S6
Simulated mode: no exchange; the identity mock issues a mock JWT for U and the mock checks it (AST-01, AST-11)
```

Checked by a person before the first sandbox run: T-OBO-01 (security lead; threat S-03).

### 12.5 Rollback (F-019)

Revert the F-019 merge commit, then `npm run generate` to rebuild pack `2.5.0` and its seeds. The four additive CRs revert with it. No data migration, cloud resource or tenant change.

### 12.6 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/plan.md` | G3 draft, revised after plan feedback 2 | see the G3 pack (the plan cites this file's hash, so it cannot be repeated here) |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (items 2, 3, 5, 6, 7, 8, 10, 11, 12) | 2026-12-05 | `1465d6ad0a49` |
| `docs/architecture/architecture.md` | before this change | `56910bbc11e4` |

## 10. F-014 stakeholder register and organisation structure (built; awaiting G5)

**Source**: `specs/014-stakeholder-register-and-organisation/plan.md`, ADR-F014-01 to ADR-F014-06, CR-F014-01 to
CR-F014-06; plan feedback 1 and 2 (5 Dec 2026). **Status**: Proposal for G3; nothing here is built yet. Plan
feedback 2 removed the compliance reviewer's history door and its sequence (the earlier S6): no F-014 door returns
the raw change history.

### 10.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
                                                  |
                                                  +--CON-08 as directory-sync identity (internal people only)--> SYS-006
                                                  +--CON-01 as the service, read-only--> SYS-001 Entra ID (identity mock)
```

New for F-014: the register doors (read and write), the internal-people sync, the directory-sync service identity.
No new external system; no direct call from the browser.

### 10.2 Containers (delta)

```text
Web app
  features/register/* (list, person page, organisation page + tree + people, forms, duplicate warning)
  shared/shell/feature-pages.ts (CR-F014-03)
Backend-for-frontend
  api/register-doors.ts --> register/* (owners, duplicates, visible-organisation, roles-seen, linked-records,
                                        register-views, reference-values) --> F-006 access-reads / access-changes
  directory-access/internal-people-sync.ts (after F-009 pick-up; trigger internal-people-sync)
  api/record-doors.ts (F-013) --> register/visible-organisation.ts (CR-F014-05)
Connectors
  CON-08: + applyChangeSet, listAbove, listUnder, whereIn, history values, writeInternalPerson (CR-F014-01)
  CON-01: + businessPhones, department (CR-F014-02)
Mocks
  CON-08 port: + AuditCallContext (history values only; CON-08 contract tests only, never a user route)
  records mock: + $batch change sets, hierarchy operators, In, audit values, persona records-directory-sync, RS-18,
                  identity records-audit, RS-19 (changes to records-audit only)
  identity mock: + businessPhones, department
packages/access-model: + directory_owned rule for internal people (CR-F014-04)
                       + approve grant "unverified-stakeholder" for data steward (CR-F014-06 part A)
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides). **B2** backend ↔ CON-08 as the
signed-in user (store applies row and column security; mock applies its copy). **B3** backend ↔ CON-01 as the
service, read-only. **B4** backend ↔ CON-08 as the directory-sync identity: create and update people of type
Internal only; refused to user tokens. The audit call context of CR-F014-01 part B is not a runtime boundary: it
is made only in CON-08 contract tests, simulated only, and refused on every user route (RS-19).

### 10.3 Data flows

1. List and search: user → B1 → register doors → F-006 reads (B2) → cards worked out over visible rows only.
2. Record pages: record + owners + links + linked artefacts (`whereIn`, per table) as the user → views; organisation
   references through `visible-organisation.ts`.
3. Tree: `listAbove`/`listUnder` as the user → nearest visible ancestors → `TreeView` (no depth, no counts; ≤ 500
   nodes, `truncated`). Outside simulated mode, until OI-F014-01 is confirmed, the connector refuses the hierarchy
   queries and every door that calls them answers 503: the tree and duplicate doors, the organisation page (roll-up),
   the organisation's people list and the list's organisation filter (plan feedback 2 item 3).
4. Writes: F-006 decide → change log → CON-08 (`applyChangeSet` for create and primary owner) as the user. Every
   organisation id in a request is read as the user first; hidden = unknown.
5. Internal people: F-009 pick-up success → CON-01 user details (B3) → `writeInternalPerson` (B4).
6. Change history: no F-014 door returns it (class `security`; DEC-F014-13). Business users get earlier owners and
   the earlier name from the record. The audited values are filled only for the audit call context (never given to
   a user route; mock rule RS-19) and read only by the CON-08 history-values contract test; a user's history read
   through F-006 carries action, user and time only (S6; plan feedback 3). The compliance reviewer's read is
   designed with F-006 by the feature named under OI-F014-08.

### 10.4 Text sequences (each with its failure path)

**S1 — Open a person's record page**

```text
Web app -> Backend: GET /api/v1/register/people/{id} (token, X-Request-Id)
Backend -> F-006: decide view; read person as the user (CON-08)
CON-08 --> Backend: person (or not found / not visible)
Backend -> CON-08: assignments where stakeholder = id (as the user)
Backend -> CON-08: links where person = id (as the user)
loop each artefact table named by the links
  Backend -> CON-08: list table whereIn ids (as the user); F-006 second check; access-log entry if restricted
end
Backend -> CON-08: listAbove(person.organisation) (as the user) -> nearest visible organisation
Backend --> Web app: 200 PersonRecordView (Roles seen over non-draft, visible links only)

Failure paths:
Person missing or not visible -> 404 not_found (one body) -> "We can't find that record..."
Store down / slow / bad data -> 503 unavailable -> "Something went wrong getting these records. Try again."
Store throttled after retries -> 429 throttled, Retry-After -> "The hub is busy right now..."
Access-log entry not written for a restricted read -> 503 log_unavailable -> nothing shown
```

**S2 — Change a primary owner (two saves at once)**

```text
Web app A -> Backend: PUT .../people/{id}/primary-owner {user: U1}, If-Match v7, Idempotency-Key kA
Web app B -> Backend: PUT .../people/{id}/primary-owner {user: U2}, If-Match v7, Idempotency-Key kB
Backend -> F-006: decide edit (as each caller); mayChangePrimaryOwner (edit grant "any") ; canSee(U1|U2)
Backend -> F-006: change log entry (before the store call)
Backend -> CON-08: applyChangeSet A [update person responsiblePerson=U1 If-Match v7; end primary P0; create primary U1]
CON-08 --> Backend: applied (v8)
Backend -> CON-08: applyChangeSet B [update person responsiblePerson=U2 If-Match v7; ...]
CON-08 --> Backend: conflict (412); nothing of B written
Backend --> Web app A: 200 OwnersResult (primary U1; P0 ended at the same instant)
Backend --> Web app B: 412 conflict -> "Someone changed this first. Nothing was changed." + Reload

Failure paths:
Caller is SRIH Engager or Relationship Owner -> 403 not_allowed -> "Only an S&E lead or a data steward can change the primary owner."
Named user may not open the record -> 400 field=owner -> "This person can't open this record..."
Store times out after the change set was sent -> 503 outcome_unknown -> "The hub could not confirm the change." + "Open the record again..."
Store down before sending -> 503 unavailable -> "The hub could not save this change. Nothing was changed. Try again."
Any write in the set refused -> none applied -> the refusal's message
```

**S3 — Internal-people sync**

```text
F-009 pick-up -> pick-up: run succeeded (membership record replaced)
Sync -> CON-01: listUsers(hub users; id, givenName, surname, mail, jobTitle, businessPhones, department) as the service
CON-01 --> Sync: users (paged)
loop each hub user
  Sync -> CON-08: writeInternalPerson upsert by hubUser (as directory-sync identity; no read)
  CON-08 --> Sync: created (hub-wide, general, responsiblePerson = user) or directory fields updated
end
Sync -> log: {written, failed} (counts only)

Failure paths:
CON-01 down / slow / throttled / bad data -> run failed; nothing written; internal people keep last values
CON-08 fails for one user -> that user failed; others continue; written again next run
Identity attempts a read or any other write -> 403 (RS-18 / real security role); counted failed
A user token presents the identity -> 403 at the store; nothing changed
```

**S4 — Duplicate warning on save**

```text
Web app -> Backend: POST /api/v1/register/duplicate-check {kind: person, fullName, workEmail, organisation}
Backend -> CON-08: read organisation as the user -> found | unknown (hidden and missing alike)
Backend -> CON-08: people where workEmail = x (as the user)
alt organisation found
  Backend -> CON-08: listAbove(organisation) (as the user) -> visible top T
  Backend -> CON-08: people where normalised fullName = n (as the user); keep those whose visible top = T
end
Backend --> Web app: 200 {matches: [...visible only]}
Web app -> Screen: warning + links + Cancel / Open the existing record / Save anyway
Web app -> Backend: POST /api/v1/register/people (Idempotency-Key) on Save anyway

Failure paths:
Only a hidden match exists -> 200 {matches: []} identical to no match -> no warning
Organisation id hidden from the user -> treated as unknown: no name matching, reply identical to an unknown id's
Hierarchy queries refused (non-simulated, OI-F014-01 not confirmed) -> 503 standard body -> "The hub could not check for duplicates. You can still save."
Duplicate check unavailable -> the form says the check could not run; the user may still save (A-04)
Save names a hidden organisation -> 400 field=organisation, same body as a missing id -> "Organisation can't be found. Choose another."
```

**S5 — Organisation tree with a hidden level**

```text
Web app -> Backend: GET /api/v1/register/organisations/{unit}/tree
Backend -> CON-08: listAbove(unit) as the user -> [Top, Org] (Hidden is not returned)
Backend -> CON-08: listUnder(unit) as the user -> visible descendants
Backend -> Backend: nearest visible ancestor of unit = Org (most visible ancestors of its own)
Backend --> Web app: 200 TreeView {ancestors: [Top, Org], descendants: unit..., truncated: false} (no depth, no counts; ≤ 500 nodes)

Failure paths:
Unit not visible -> 404 not_found
Store fails -> 503 unavailable (no partial tree)
More than 500 visible nodes -> first 500 breadth first, truncated: true -> "Not every unit is shown here..."
Hierarchy queries refused (non-simulated, OI-F014-01 not confirmed, or vendor does not trim) -> 503 standard body; tree section shows F-013's read message; R-07 reopened before G5 if the vendor does not trim
Same refusal on the other listUnder callers (plan feedback 2 item 3):
  GET /organisations/{id} (roll-up) and GET /organisations/{id}/people -> organisation found as the user, then 503 standard body -> F-013's read message; no partial roll-up
  GET /stakeholders?organisation=x -> 503 standard body whatever x is (visible, hidden or missing), before x is read
```

**S6 — Change-history values: a user's history read and the audit call context (plan feedback 3; no door, no screen)**

This is not the removed compliance reviewer's door (also once called S6). No F-014 door calls either path; it shows
where the class `security` values can and cannot go.

```text
A user's call (any later caller of F-006's access read):
Backend -> F-006: access-reads.readChangeHistory(request as U, table, id) (unchanged)
F-006 -> CON-08: readOne(table, id) as U -> record (or 404 not_found)
F-006 -> CON-08: readChangeHistory(table, id) with U's CallContext
CON-08 --> F-006: ChangeHistoryEntry[] {action, user, time}  (no changes: not an AuditCallContext)
Records mock: RS-09 decides the read; RS-19 gives no changes to any persona

The audit call context (CON-08 contract tests only):
Contract test -> port: createAuditCallContext(...)  (imported by no module under services/bff/src or apps/web/src)
Contract test -> CON-08: readChangeHistory(table, id) with the AuditCallContext
CON-08: private-mark check passes -> records mock as records-audit (RS-19)
CON-08 --> Contract test: AuditedChangeHistoryEntry[] {action, user, time, changes: [{field, earlier, new}]}

Failure paths:
Record not visible to U -> 404 not_found (F-006, as today)
A cast or any other context offered as AuditCallContext -> type error; at run time isAuditCallContext false -> no changes
records-audit presented on a user route, or used for any other read, list, search or write -> 403, nothing changed (RS-19)
AuditCallContext outside simulated mode -> unavailable, no store call (no audit credential in F-014; OI-F014-08)
Store fails -> unavailable (as every CON-08 read)
```

### 10.4a As built (T036, implement stage)

S1 to S6 were each checked against the built code (**Observed**: each name below was found in the file shown by
`grep` in this session). The plan's flows held; the places the build differs from the plan text above are listed
after the table.

| Sequence | Steps and their code | File |
|---|---|---|
| S1 | page door, `listAbove`, `whereIn` per table, roles seen | `api/register-doors.ts` (`getPersonRecordDoor`), `register/visible-organisation.ts`, `register/linked-records.ts`, `register/roles-seen.ts`, `register/register-reads.ts` |
| S2 | `mayChangePrimaryOwner`, `applyChangeSet`, 412 and `outcome_unknown` | `register/owners.ts`, `api/register-owner-doors.ts`, `connectors/record-store/record-store-connector.ts` |
| S3 | pick-up success, `listUsers` with `workContact`, `writeInternalPerson` | `directory-access/directory-pickup.ts` (`afterSuccessfulPickup`), `directory-access/internal-people-sync.ts`, `scripts/simulated-internal-people-sync.ts` |
| S4 | `likelyDuplicates`, `checkDuplicates` | `register/duplicates.ts`, `api/register-doors.ts`, `api/register-write-doors.ts` |
| S5 | `listAbove`, `listUnder` (reader methods), nearest visible ancestor, 500-node cap | `register/register-reads.ts`, `register/organisation-tree.ts`, `register/stakeholder-cards.ts` (roll-up) |
| S6 | `readChangeHistory` (F-006, no `changes`); `createAuditCallContext` and `isAuditCallContext` | `access/access-reads.ts`, `connectors/record-store/port.ts`, `connectors/record-store/testing/audit-call-context.ts` |

Where the build differs from the plan text above (none changes a trust boundary or a contract):

- **Doors added to the container list**: `api/register-write-doors.ts` (create and change of a person or organisation),
  `api/register-owner-doors.ts` (primary and secondary owners), `api/register-status-doors.ts` (archive and confirm),
  `api/register-reference-doors.ts` (add and change a reference value). All 19 operations are in `BUILT_DOORS`.
- **S3 wiring**: the sync is started outside `services/` (`scripts/simulated-internal-people-sync.ts`, called from
  `scripts/local-system/system-definition.ts` and `scripts/start-local.ts`) and listens through
  `afterSuccessfulPickup`, so the backend never imports a connector. The first pick-up at start does not start it.
  The job is `internal-people-sync` in `scripts/hub-job-triggers.ts`. It writes only users whose account is enabled
  and who hold a hub group (a leaver is not written).
- **Named-user access** (F-009 P-01): `directory-access/confirm-membership.ts` gives `groupsOfNamedUser`, passed to the
  doors as a function, so no register file imports the membership record.
- **Configuration rows** have no scope: `access/record-facts.ts` gives them `hub-wide` and `general`, as F-006's
  settings target does, so a reference-value add or change is decided by the role's right alone (hub administrator).
- **S6** is as planned: no door calls either path; `createAuditCallContext` is imported only by tests.
- **Connector specifications**: the build matched CR-F014-01 and CR-F014-02, so no connector text was changed to
  follow the build. `connectors/entra-directory/README.md` does not yet name `businessPhones` and `department`
  (CR-F014-02); this is noted in `implementation-notes.md` for the code gate.

### 10.5 Processing locations added by F-014

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| Register screens | public, general, general-personal | browser, loopback; hosted F-011 | Yes (local) |
| Register doors, internal-people sync | as above (no door returns the security-class history) | loopback; hosted F-011 | Yes (local) |
| CON-08 / records mock changes | as above | loopback; Dataverse per catalogue | Yes |
| CON-01 / identity mock changes | general-personal | loopback; Entra ID (REG-002 placeholder) | To confirm |

### 10.6 Rollback (F-014)

Revert the F-014 merge commits (CR-F014-01 to CR-F014-06 with them) and run `npm run generate` to rebuild pack 2.5.0.
No data migration; the four new organisation fields are optional.

### 10.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/014-stakeholder-register-and-organisation/plan.md` | plan stage | see G3 pack |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 with `8d1e204` | `1b2e5801a998` |

## 11. F-017 Outlook mail and calendar connectors (Proposal, plan stage)

**Source:** F-017 spec (G2 approved 2026-12-05, `fe2a8e593cfb`) and plan (`specs/017-outlook-mail-and-calendar/plan.md`), ADR-F017-01 to ADR-F017-04, CR-F017-01 and CR-F017-02. **Status:** Proposal for G3. Labels: **Source**, **Proposal**, **Observed** as in the plan. (Section 10 is F-014's; this section was 10 on the F-017 branch before the merge with F-014.)

### 11.1 Context (delta)

```text
 Hub user (browser) --HTTPS--> Backend-for-frontend (services/bff)
                                 - F-017 gateways: outlook/mail-gateway, outlook/calendar-gateway (no route; F-018 adds routes)
                                           |  as the signed-in user (simulated: oid -> mock run token; sandbox: delegated token)
                         +-----------------+------------------+
                         v                                    v
             CON-02 outlook-mail                  CON-03 outlook-calendar (stateless: caller passes opt-in state,
             (read chosen message,                 change point, and a per-subscription lookup for notifications)
              read file attachment)                           |
                         |                                    |
 simulated: mail mock 127.0.0.1:3445          simulated: calendar mock 127.0.0.1:3446 --notifications--> receiving
 sandbox (person): Graph /me/messages         sandbox (person): Graph /me/calendarView, /subscriptions    address (F-018 route;
 live: refused                                live: refused                                               test receiver in F-017)
                         ^                                    ^
                         +----- scenario engine intake (F-043): mail.send / calendar.invite, calendar.end
```

No direct call from the web app is added (NFR-INT-06). Gov-Sim is simulated inside the two mocks as senders and attendees (SIM §3.2; A-02).

### 11.2 Containers of the started system (delta to §9.2)

`scripts/local-system/system-definition.ts`: `... record-store -> document-store -> outlook-mail -> outlook-calendar -> {together: [...], mock-SYS-* without SYS-002 and SYS-021} -> backend -> ...`. Both new parts use the shared run manager, the `.local/tls` certificate and F-002's seed loader; each registers its engine intake on `manager.intakeRegistry`.

### 11.3 Trust boundaries and data flows

| Boundary | What crosses | Control |
|---|---|---|
| B1 backend → connector (in process) | the user's token, request id | Gateways take the user from the validated F-004 token only |
| B2 connector → Outlook or mock | references, windows, delta token, subscription fields (`general`) | TLS ≥ 1.2; `/me` paths; F-002 class filter; same-origin links; payload-free diagnostics |
| B3 engine / tests → mocks | engine events, mock tokens | Loopback; mock-issued tokens only; class ceiling at intake |
| B4 calendar mock → receiving address | `validationToken`; notifications with references only | Loopback HTTPS only in simulated mode |
| B5 Outlook → hub receiving address (sandbox) | notifications (one body may hold entries for several subscriptions and users) | `takeNotification` checks each entry on its own against the caller's `lookup(subscriptionRef)`: client state (constant-time) and that user's opt-in state; refused entries counted and reported |

Flows: (1) save-read a message; (2) list events; (3) change read and recovery; (4) subscription set-up; (5) notification take-in; (6) opt-out removal; (7) engine intake. One request id travels gateway → connector → mock log (FR-019).

### 11.4 Text sequences (each with its failure path)

**S1 — read a saved message**

```text
Caller (F-018 later; test now) -> Mail gateway: forUser(user, requestId).readSavedMessage(messageRef)
Mail gateway -> CON-02: context {signed-in, userToken, requestContext}
CON-02 -> CON-02: refusals in order (token, input, limiter, breaker)
CON-02 -> Mail mock / Graph: GET /me/messages/{ref}?$select&$expand=attachments(...) (Bearer, client-request-id, Prefer ImmutableId)
Mail mock -> Mail mock: OM-02 token, OM-01 own mailbox, OM-06 self-throttle
Mail mock --> CON-02: 200 Message
CON-02 -> CON-02: validate against contract; map to SavedMessage; attachments listed (file | attached_item | link)
CON-02 --> Caller: success SavedMessage (stableIdentity = internetMessageId)
Caller -> CON-02: readAttachment(ref, attRef)
CON-02 -> Mail mock / Graph: GET /me/messages/{ref}?$select&$expand=attachments($select=id,name,contentType,size,isInline)
CON-02 -> CON-02: find attRef in the list; kind file and size <= CON02_ATTACHMENT_CEILING_BYTES (4 MiB, Proposal DEC-F017-19)
CON-02 -> Mail mock / Graph: GET /me/messages/{ref}/attachments/{attRef} -> fileAttachment contentBytes (decoded size checked again)
CON-02 --> Caller: AttachmentContent

Failure paths:
No token or a service identity -> unauthorised, no request sent
Another user's message or a missing one -> 404 ErrorItemNotFound -> not_found (same body)
attRef not in the message's attachment list -> not_found
readAttachment on attached_item or link -> forbidden not_read after getMessage; no getAttachment request
Listed size above the ceiling -> bad_data attachment_too_large; no getAttachment request; nothing returned
Decoded content above the ceiling -> bad_data attachment_too_large; nothing returned
429 Retry-After -> wait >= Retry-After, retry (2) -> success once, or throttled
No reply in 8,000 ms -> timeout; 503/refused -> unavailable; 5 in a row -> breaker open 30,000 ms
Reply fails the contract (bad-data mode) -> bad_data, nothing passed on
Duplicate mode -> same internetMessageId -> the caller makes one capture item
```

**S2 — list events in a window**

```text
Caller -> Calendar gateway: listEvents({window <= 31 days, optInState})
CON-03 -> CON-03: refusals (token, opt-in, window, limiter, breaker)
CON-03 -> Calendar mock / Graph: GET /me/calendarView?startDateTime&endDateTime ($select, Prefer maxpagesize)
Calendar mock --> CON-03: page of Events (+ @odata.nextLink)
CON-03 -> CON-03: validate each event; privacy-skip (sensitivity != normal or unknown -> skippedCount); drop duplicates
CON-03 --> Caller: EventPage {events, skippedCount, rejectedCount, nextCursor}

Failure paths:
optInState opted_out or missing -> forbidden opted_out, no request
A malformed event among good ones -> rejected, rejectedCount + 1, reported; good events returned
nextLink with another origin -> bad_data, not followed
Throttled / slow / down -> throttled / timeout / unavailable; nothing kept
```

**S3 — change read and recovery after the mock was down**

```text
Caller -> CON-03: readChanges({window, changePoint: null, optInState})
CON-03 -> Calendar mock: GET /me/calendarView/delta?startDateTime&endDateTime
Calendar mock --> CON-03: pages ... last page @odata.deltaLink ($deltatoken=D1)
CON-03 --> Caller: ChangePage {changes, nextChangePoint = enc{D1, window}}   (caller keeps it; connector keeps nothing)
Engine -> Calendar mock (down mode): new, reschedule (+ test harness cancels one and deletes one event in the store; the engine has no cancel action) -> change log records them, no delivery
Calendar mock: back up
Caller -> CON-03: readChanges({changePoint: enc{D1, window}})
CON-03 -> CON-03: decode; rebuild URL from CON03 address + $deltatoken=D1
CON-03 -> Calendar mock: GET /me/calendarView/delta?$deltatoken=D1
Calendar mock --> CON-03: the 4 changes (cancelled: isCancelled true; deleted: @removed with id only), deltaLink D2
CON-03 -> CON-03: privacy skip on created/updated (missing or unknown marking -> skipped); @removed bypasses it (DEC-F017-21)
CON-03 --> Caller: exactly 4 changes (removed: eventRef + changeType only), nextChangePoint enc{D2}

Failure paths:
Tampered change point, or one naming another window -> bad_data change_point_invalid, no request
410 SyncStateNotFound -> bad_data delta_expired, nothing passed on -> caller re-reads the window (DEC-F017-20; residual C-03, security lead accepts before G5)
Mock still down -> unavailable; caller keeps D1 and tries later (nothing lost)
```

**S4 — subscription set-up with the address check**

```text
Caller -> CON-03: setUpSubscription({optInState: opted_in})
CON-03 -> CON-03: clientState = 32 random bytes base64url
CON-03 -> Calendar mock: POST /subscriptions {changeType, notificationUrl = CON03_NOTIFICATION_ADDRESS, resource me/events, expirationDateTime, clientState}
Calendar mock -> Receiving address: POST ?validationToken=V (loopback only)
Receiving address -> CON-03: answerAddressCheck(V) -> echo V
Receiving address --> Calendar mock: 200 text/plain V (< 10,000 ms)
Calendar mock --> CON-03: 201 Subscription {id, expirationDateTime}
CON-03 --> Caller: {subscriptionRef, expiresAt, clientState}   (the caller stores them; F-018)

Failure paths:
No echo, wrong echo or > 10,000 ms -> 400 ValidationError -> bad_data address_check_failed, no subscription
notificationUrl not loopback (simulated) -> 403, no outbound call
opted_out -> forbidden before any request; no token -> unauthorised
Renewal: PATCH /subscriptions/{id} before expiry; after expiry -> not_found -> caller sets up again in the user's next session and recovers by S3
```

**S5 — notification take-in**

```text
Engine -> Calendar mock: reschedule meeting M for attendees U and W (both subscribed, same receiving address)
Calendar mock -> Receiving address: POST {value: [{subscriptionId S_U, clientState, changeType updated, resource, resourceData.id},
                                                  {subscriptionId S_W, clientState, ...}]}   (one body, two entries)
Receiving address (F-018 route; test receiver here) -> CON-03: takeNotification({notification, lookup})
CON-03 -> CON-03: contract-validate; size limits
CON-03 -> Receiving address's records: lookup(S_U) -> {clientState, optInState opted_in}; lookup(S_W) -> {clientState, optInState}
CON-03 -> CON-03: per entry: found? constant-time clientState compare; opted_in?
CON-03 --> Receiving address: {items: [accepted entries {subscriptionRef, changeType, eventRef}], refusedCount, refused: [{subscriptionRef, ruleId}]}
Receiving address --> Calendar mock: 202
Caller (in each user's own session) -> CON-03: readEvent / readChanges with that user's token (privacy skip applies)

Failure paths (each refuses that entry only; other entries are still checked and accepted if they pass):
lookup(S) null or rejects -> entry refused unknown_subscription, counted, one diagnostic
clientState differs or is null -> entry refused client_state_mismatch, counted, one diagnostic
looked-up optInState opted_out -> entry refused opted_out, counted, one diagnostic
Body > 65,536 bytes or > 100 entries, or fails the contract -> bad_data for the whole body, no lookup, nothing passed on
A notification for a private event -> only its reference; the follow-up read returns nothing of it
```

**S6 — opt-out removal**

```text
Caller (F-018) -> its records: record opt-out; add U to stopped-user list
Caller -> CON-03: removeSubscription({subscriptionRef}) with U's token
CON-03 -> Calendar mock: DELETE /subscriptions/{id}
Calendar mock --> CON-03: 204
CON-03 --> Caller: {removed: true}
Engine -> Calendar mock: change for U -> no delivery (removed)

Failure paths:
No token (U not signed in) -> unauthorised; throttled -> throttled; down -> unavailable; never "removed"
Later notification entries from that subscription: the caller's lookup answers opted_out -> entry refused opted_out until it expires (P-06)
404 -> not_found (already expired or removed)
```

**S7 — scenario engine intake (government mail and meetings)**

```text
Engine -> Mock control: POST /v1/mock-runs/{id}/engine-events (mail.send send)
Mock control -> Intake registry: SYS-002 mail.send -> mail mock handler
Mail mock handler -> Mail mock: one copy per addressed seeded engager (Graph message, attachments)
Mail mock handler --> Engine: accepted (202)
Engine -> ... calendar.invite (invite/accept/decline/reschedule), calendar.end -> calendar mock handler
Calendar mock handler -> each seeded attendee's calendar + change log + notify active subscriptions

Failure paths:
No seeded hub user addressed -> refused unknown-recipient -> run report target-refused
Item above the target's class (mail > sensitive; calendar > general-personal) -> refused class-above-target
Unknown meeting reference -> refused unknown-meeting; malformed payload -> refused bad-payload
Nothing is dropped silently (the engine records every reply)
```

### 11.5 Processing locations added by F-017

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| CON-02, CON-03, gateways | mail ≤ sensitive, calendar ≤ general-personal, in transit only | loopback / CI; hosted by F-011 | Yes |
| Mail and calendar mocks | synthetic | loopback | Yes (no hub data) |
| SYS-002, SYS-021 (sandbox) | as catalogue | not recorded (OI-03) | Must be Australia before enabling |

### 11.6 Rollback (F-017)

Revert the F-017 merge commit; the generic `mock-SYS-002` and `mock-SYS-021` parts and pack 2.5.0 with its 25 seed files come back in the same revert; `npm run generate` reproduces them. No data migration, cloud resource or tenant change.

### 11.7 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/plan.md` | G3 draft | see the G3 pack |
| `docs/architecture/architecture.md` | before this change | `56910bbc11e4` |

## 15. F-016 interaction history and the timeline building block (built; awaiting G5)

**Source**: `specs/016-interaction-history/plan.md`, ADR-F016-01 to ADR-F016-09, CR-F016-01 to CR-F016-09.
**Status**: built in simulated mode (T037, implement stage). The plan text below is kept as approved; section 15.8 says what the build changed and where each sequence is found in the code. Labels as in the plan, which calls this section §12 (it took the next free number when F-016 was rebased onto F-051).

### 15.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
                                                  |
                                                  +--CON-02 as the user, own mailbox, one message--> SYS-002 Outlook mail (mail mock)
                                                  +--CON-03 as the user, own calendar, one event---> SYS-021 Outlook calendar (calendar mock)
                                                  +--CON-05 as the user, folders the user may open-> SYS-004 SharePoint (documents mock)
```

New for F-016: the timeline and interaction doors; the first HTTP routes over F-017's mail and calendar gateways and
F-007's documents gateway. No new external system, no service identity, no direct call from the browser.

### 15.2 Containers (delta)

```text
Web app
  shared/timeline/* (Timeline, TimelineEntry, TimelineFilters, entry-kind-display, timeline-place)   <- shared block
  features/interactions/* (record page, form, people grid, source chooser and panel, restore list)
  features/register/PersonRecordPage, OrganisationRecordPage: + timeline column from the F-013 slot (CR-F016-03 A)
Backend-for-frontend
  api/interaction-doors.ts, api/interaction-write-doors.ts
     --> timeline/entry-kinds.ts + timeline-merge.ts (shared registry, keyset merge)
     --> interactions/* (entry kind, entry people, filter choices, writes, confirm rules, removal, types, source view)
     --> F-006 access-reads / access-changes (+ draft rule, removal grants, owned-stakeholder grant: CR-F016-02)
     --> register/roll-up.ts, register/visible-organisation.ts (F-014)
     --> outlook/mail-gateway, outlook/calendar-gateway (F-017), documents/documents-gateway (F-007)
Connectors
  CON-08: + list options (linkedPersonIn, occurredBetween, textContains, relatedTo, after, two-field orderBy,
            draftOwner, removal), restoreRecord (interaction only), listRelated, disassociate,
            change sets of up to 60 writes with associate/disassociate (CR-F016-01)
  CON-03: + readEventOpenedByUser (CR-F016-06, pending DEC-F016-09)
Mocks
  records mock: RS-05/RS-07 read interaction.types; RS-12 allows restore on srih_interaction only; RS-20 drafts owner-only
  calendar mock: + own-calendar single-event path for readEventOpenedByUser
packages/access-model: + draft rule, delete conditions soft-delete/archive, edit condition owned-stakeholder-link,
                       setting interaction.types validator
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides). **B2** backend ↔ CON-08 as the
signed-in user (store applies row and column security; mock applies its copy, RS-20 included). **B5** backend ↔
CON-02, CON-03, CON-05 as the signed-in user (`/me` paths; folders by the gateway's `canSee`); header fields only cross
back; nothing is kept.

### 15.3 Data flows

1. Timeline: user → B1 → `getTimeline` → subject read as the user → person ids (the person, or F-014's roll-up) →
   per kind, keyset queries as the user (`draftOwner`, `linkedPersonIn`, filters) → links and people read as the user →
   visible people only → merge, cut, cursor → entries.
2. Interaction page: read as the user (404 for missing, hidden, removed, another's draft) → links, people, topics →
   masked opinion fields → view.
3. Writes: F-006 decide (facts read as the user) → change log → one change set as the user (`If-Match`,
   `Idempotency-Key`).
4. Removal and restore: F-006 `delete` with the kind's condition → `state`/`removal` update or `restoreRecord`.
5. View source: interaction read as the user → gateway as the user → header → `SourceView`.

### 15.4 Text sequences (each with its failure path)

**S1 — A person's timeline, first page**

```text
Web app -> Backend: POST /api/v1/timeline/query {recordType: person, recordId: P, pageSize: 25} (token, X-Request-Id)
Backend -> F-006: decide view; read person P as the user (CON-08)
Backend -> CON-08: interactions linkedPersonIn [P], draftOwner U, occurredAt > now, orderBy occurredAt asc, subject, id, pageSize 26 (as U)
Backend -> CON-08: interactions linkedPersonIn [P], draftOwner U, occurredAt <= now, orderBy occurredAt desc, subject, id, after none (as U)  [only if the upcoming group is short]
F-006: second check per row (draft rule, scope, level); access-log entry if restricted or ring-fenced
Backend -> CON-08: links whereIn artefact [page ids] (as U); people whereIn id (as U); organisations via nearestVisible
Backend -> Backend: visible people only; role chips per person; organisation name on the entry's date
Backend --> Web app: 200 TimelinePage {entries (upcoming first, then history), nextCursor}

Failure paths:
P missing or not visible -> 404 not_found (one body) -> F-013's not-found page
Store down / slow / bad data -> 503 unavailable -> M-02 "The hub is busy right now..." + Try again (no partial page)
Store throttled after retries -> 429 throttled, Retry-After -> M-02
Duplicate fault (a row twice) -> de-duplicated by (kind, id); nothing shown twice
Access-log entry not written for a restricted read -> 503 log_unavailable -> nothing shown
```

**S2 — An organisation's timeline with a hidden level**

```text
Web app -> Backend: POST /api/v1/timeline/query {recordType: organisation, recordId: O}
Backend -> F-014 roll-up (as U): listUnder(O) -> visible units; people of O and units (<= 300, 3 pages of 100)
loop each chunk of <= 100 people
  Backend -> CON-08: interactions linkedPersonIn [chunk], draftOwner U, keyset, pageSize 26 (as U)
end
Backend -> Backend: merge chunks by sort key; de-duplicate by id (an interaction with two people of O shows once)
Backend --> Web app: 200 TimelinePage {entries, nextCursor, rollUpComplete}

Failure paths:
O not visible -> 404 not_found
Non-simulated mode before OI-F014-01 -> roll-up refused -> 503 standard body (F-014's one fallback); no partial page
More than 300 visible people -> rollUpComplete false -> M-04 says the history covers the first 300 people
A unit below a hidden organisation -> its people reached through the visible roll-up; no hidden id in any body
```

**S3 — Log an interaction and confirm it**

```text
Web app -> Backend: POST /api/v1/interactions {type, occurredAt, subject, fields, people[], topics[], source?, scope, sensitivity} (Idempotency-Key k1)
Backend -> F-006: decide create on the proposed facts (scope held, level cleared)
Backend -> CON-08: read each person and topic as U (hidden = unknown); read setting interaction.types
Backend -> Gateway (if source): read the source once as U -> must open
Backend -> F-006: change log entry (before the store call)
Backend -> CON-08: applyChangeSet [create interaction (draft, owner U); create link x n; associate topic x m] (as U)
Backend --> Web app: 201 WriteResult
Web app -> Backend: POST /api/v1/interactions/{id}/confirm (If-Match v1, Idempotency-Key k2)
Backend -> F-006: decide edit (owner only for a draft)
Backend -> Backend: confirm rules (every link has a role; >= 1 internal; >= 1 external unless internal only)
Backend -> CON-08: updateRecord status confirmed (If-Match v1) (as U); RS-05 checks the same in the mock
Backend --> Web app: 200 WriteResult

Failure paths:
Role without create (Approver, Executive, Hub Administrator, Compliance Reviewer, Support Admin) -> 403 not_allowed -> M-08; nothing written
Person hidden or unknown -> 400 field people (one body); nothing written
Source cannot be opened now -> 400 field source -> M-15
Retry with k1 -> the first reply; one interaction
Confirm rule not met -> 400 field people with the rule -> M-05 / M-06 / M-07; still Draft
Non-owner confirms a draft -> 404 (as missing)
Store times out after the change set was sent -> 503 outcome_unknown -> "Open the interaction again to check."
```

**S4 — Two saves on the same interaction**

```text
Web app A -> Backend: PATCH /api/v1/interactions/{id} (If-Match v3, key kA)
Web app B -> Backend: PATCH /api/v1/interactions/{id} (If-Match v3, key kB)
Backend -> CON-08: applyChangeSet A (If-Match v3) -> applied (v4)
Backend -> CON-08: applyChangeSet B (If-Match v3) -> 412; nothing of B written
Backend --> A: 200; Backend --> B: 412 conflict -> M-09 "Someone changed this interaction first..." + Reload

Failure paths:
A confirmed interaction changed so FR-021 breaks -> 400 field people; unchanged
User whose right does not cover it -> 403 not_allowed; unchanged
```

**S5 — Soft delete and restore**

```text
S&E Lead L -> Backend: POST /api/v1/interactions/{id}/removal {removal: soft-deleted} (If-Match, key)
Backend -> F-006: decide delete with condition soft-delete on facts read as L (in scope; a draft only if L owns it)
Backend -> F-006: change log; CON-08: update {state: archived, removal: soft-deleted} (as L)
-> the interaction leaves every timeline, list, search, filter choice, total, last contact and Roles seen
S&E Lead M (same scope) -> Backend: GET /api/v1/interactions/removed?removal=soft-deleted -> lists it
M -> Backend: POST /api/v1/interactions/{id}/restore (If-Match, key)
Backend -> F-006: decide delete with condition = removal (soft-delete) -> allowed for M
Backend -> CON-08: restoreRecord (interaction only; RS-12 allows it) -> state active, removal null

Failure paths:
Data Steward restores a soft delete (or S&E Lead an archive) -> 403 not_allowed; not offered (M-18)
L has since lost the S&E Lead role -> 403 not_allowed; any current S&E Lead in scope can restore
Another user's draft -> 404 (as missing)
Out of scope -> 404
DELETE /api/v1/interactions/{id} -> 403 not_allowed (never_deleted), always
Restore on any other table (mock) -> 400 RS-12, unchanged
```

**S6 — View source**

```text
Web app -> Backend: GET /api/v1/interactions/{id}/source
Backend -> F-006: read interaction as U (404 if not openable)
alt sourceType email
  Backend -> Mail gateway -> CON-02: readSavedMessage(sourceLink) as U (GET /me/messages/{id})
else calendar-event
  Backend -> Calendar gateway -> CON-03: readEventOpenedByUser(sourceLink) as U   [until DEC-F016-09: no call; source_unavailable]
else document
  Backend -> Documents gateway: readDocumentDetails(ref) as U (folder canSee first)
end
Backend --> Web app: 200 SourceView {outcome: opened, title, date, fromName | organiserName | documentType, openUrl}

Failure paths:
U is not the owner and mail/calendar answers not_found -> source_not_yours (whether or not it exists) -> M-10 names the owner
U is the owner and not_found -> source_gone -> M-11
Document not_found (gone or not openable) -> one combined message -> M-13
Connector down / slow (10 s) / throttled / bad data -> source_unavailable -> M-12; nothing else on the page changes
No source -> no_source; the button is not shown
No body, attachment or content in any reply or log
```

**S7 — A later feature adds an entry kind (Story 8; test-only commitment kind now)**

```text
Feature (F-021 later; test now) -> registerTimelineEntryKind({id: commitment, recordTypes: [person, organisation], page, choices})
Feature -> registerEntryKindDisplay(commitment, {icon, overdueWord: "Overdue"})
Web app -> Backend: POST /api/v1/timeline/query {person P}
Backend -> each kind: page(after key, 26) as U  (interaction, commitment)
Backend -> Backend: merge: overdue (oldest due first), upcoming (soonest first), history (newest first)
Backend --> Web app: entries of both kinds, one cursor

Failure paths:
One kind fails -> 503 for the page (never a partial page as complete)
A chosen filter the kind does not support -> that kind contributes no entries
No change to shared/timeline or timeline/ files (test diff empty)
```

### 15.5 Processing locations added by F-016

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| Timeline block, interaction screens | general, general-personal, sensitive, opinion (profile holders) | browser, loopback; hosted F-011 | Yes (local) |
| Interaction and timeline doors | as above | loopback; hosted F-011 | Yes (local) |
| CON-08 / records mock changes | as above | loopback; Dataverse per catalogue | Yes |
| CON-02, CON-03 reads (header only) | general, general-personal, sensitive in transit | loopback; Outlook (REG-002 placeholder) | To confirm |
| CON-05 reads (header only) | general, sensitive, restricted in transit | loopback; SharePoint per catalogue | Yes |

### 15.6 Rollback (F-016)

Revert the F-016 merge commits (CR-F016-01 to CR-F016-09 with them) and run `npm run generate` to rebuild pack 2.11.0.
No data migration: `removal` is optional and the type pattern accepts every earlier value.

### 15.8 As built (T037, implement stage)

Each sequence, checked against the code (Observed: each file and function below was found by search in this session; the failure paths are exercised by the tests named in `specs/016-interaction-history/implementation-notes.md`).

| Sequence | Where it is in the code |
|---|---|
| S1 person timeline | `getTimelineDoor` and `openSubject` (`services/bff/src/api/interaction-doors.ts`) -> `mergeTimeline` (`timeline/timeline-merge.ts`) -> `interactionEntryKind.page`, `readGroup`, `readChunk` (`interactions/interaction-entry-kind.ts`) -> `entryPeopleOf` (`interactions/entry-people.ts`) -> `visibleReferencesOf` (`register/stakeholder-cards.ts`) |
| S2 organisation timeline | `openSubject` calls `rollUpOf` and `withArchivedPeople` (`register/roll-up.ts`); `readGroup` reads chunks of 20 people (`PEOPLE_PER_QUERY`, `interactions/filter-choices.ts`) and merges them |
| S3 log and confirm | `createInteractionDoor`, `confirmInteractionDoor` (`api/interaction-write-doors.ts`); the confirm rules in `interactions/confirm-rules.ts`; the types setting in `interactions/interaction-types.ts`; the change log in `withChangeLogged` (`access/access-logging-steps.ts`) |
| S4 two saves | `updateInteractionDoor` (`api/interaction-write-doors.ts`), `If-Match` on the stored version |
| S5 soft delete and restore | `removeInteractionDoor`, `restoreInteractionDoor`, `refuseHardDeleteDoor` (`api/interaction-write-doors.ts`); `listRemovedInteractionsDoor` (`api/interaction-removed-door.ts`); the kind and its rights in `interactions/removal.ts`; `restoreRecord` through the gateway (`records/records-gateway.ts`, CON-08 `port.ts`) |
| S6 view source | `getInteractionSourceDoor`, `listSourceDocumentsDoor` (`api/interaction-source-doors.ts`) -> `interactions/source-view.ts` (`readSavedMessage`, `readDocumentDetails`); the calendar read `readEventOpenedByUser` is not built (CR-F016-06 waits for DEC-F016-09), so a calendar event answers `source_unavailable` |
| S7 a later feature adds a kind | `registerTimelineEntryKind` (`timeline/entry-kinds.ts`) and `registerEntryKindDisplay` (`apps/web/src/shared/timeline/entry-kind-display.ts`); `tests/unit/timeline-block-neutral.test.ts` holds that the shared block names no feature's kind |

**Where the build differs from the plan text above**

1. S5: the restore takes no `If-Match`; the door uses the stored version (the contract asks for none). Recorded for the code gate.
2. S5: the restore list is at `/interactions/removed?removal=soft-deleted|archived`; the door requires `removal`.
3. S3: `interaction.types` is changed through F-006's settings door (`api/access-settings-routes.ts`), not read through `GET /api/v1/access/settings` (the contract fixes that reply at seven settings). A code in the stored list can never be removed, only retired (coordinator decision, no service identity: P6).
4. S1 and S2: one page of a seeded timeline is inside the plan's store calls (person 8 of 8, organisation 9 of 14). For an organisation with 300 visible people the first page made 41 calls, above the 14. See `implementation-notes.md` (closing run of 7 December; T053 to T057).
5. S6: the calendar branch makes no call (as the plan says until DEC-F016-09).
6. A thirteenth door, `listInteractionTypes` (`api/interaction-type-doors.ts`, ADR-F016-07, CR-F016-07), gives the form the active types, and gives a user who may change configuration the stored list and its version.
7. S4: the confirm rule is checked again after a change (`changedLinkWrites`, `confirmRuleProblem`). A link the editor cannot read is not counted and its date is not moved (T045, open).
8. F-013's generic record doors leave out removed interactions and give no source link (`api/record-doors.ts`).

### 15.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/plan.md` | plan stage | see the G3 pack |
| `docs/architecture/architecture.md` | before this change | `74297e6fb559` |

## 14. F-028 Ask pane and assistant configuration (proposal, plan stage)

**Source:** `specs/028-ask-in-plain-english/` (spec approved at G2, `bd225cda44ea`; plan, data model, contracts, ADR-F028-01 to ADR-F028-04, CR-F028-01 to CR-F028-08). **Status:** Checked against the code as built at implement (T035): containers, trust boundaries and the sequences below match it, with one as-built detail: on a narrow screen the pane's bottom edge follows the top of the sticky bottom bar (`useAboveBottomBar`), because on a short page that bar sits part-way up the screen. The pack version is 2.10.0 (taken at the rebase onto F-050's 2.9.0). This section was §13 before that rebase; F-050 holds §13 (see implementation-notes). Identifiers (outcomes, message ids, rules AST-12 and SB-06 to SB-08) are those of the F-028 data model; every F-019 identifier in section 12 is unchanged unless named here.

### 14.1 Context (delta to 12.1)

```text
 Hub user (browser, or the hub's Teams tab: same web app with host=teams; no Teams library, no Teams token)
    |  Ask control (header / Teams bar / phone bottom bar)
    v
 Web app: Ask pane (apps/web/src/features/ask), state in browser memory only (AskPaneProvider above the page area)
    |  HTTPS, hub bearer, X-Request-Id
    |  POST /api/v1/assistant/questions             (F-019 route; outcome gains "declined", CR-F028-01)
    |  GET  /api/v1/assistant/suggested-questions   (new, ADR-F028-03)
    v
 Backend-for-frontend --as the user--> CON-11 (reply kind "declined" from event srih.declined, CR-F028-02)
                                         --> assistant mock (AST-12) | SYS-009 (sandbox, a person)
                      --as the user--> CON-08: setting assistant.suggestedQuestions ; source checks (F-019)
                      --service writers (existing)--> access log, outbox -> SYS-011 (declined AI query entry)

 Repository: assistant/hub-assistant.configuration.yaml (versioned; read by tests only)
    ==a person, by hand, sandbox only==> Copilot Studio agent
```

No direct call is added (NFR-INT-06). No new connector, mock, store, region or permission.

### 14.2 Containers and trust boundaries (delta)

```text
+----------------------- Browser / Teams tab ------------------------+
| Shell (F-010)                                                       |
|  Header / Teams bar / BottomBar --Ask--> AskPaneProvider            |
|    .shell-body: Navigation | PageArea | <aside id="ask-pane">       |
|  AskPaneProvider: isOpen, paneSession, exchanges[], inFlight        |
|    ask-client.ts -> createBffClient (bearer, X-Request-Id, signal)  |
+---------------------------------|-----------------------------------+
                                  | B1 (unchanged)
+---------------------------------v-----------------------------------+
| BFF: ask route (F-019, +declined) ; suggested-questions route (new) |
+------|--------------------------|-------------------|---------------+
       | B2 (F-019)               | as the user       | service writers (existing)
       v                          v                   v
  CON-11 -> mock :3447 / SYS-009   CON-08 -> srih_setting   access log, outbox -> SYS-011

 B5 (new): repository -> person -> Copilot Studio agent configuration (sandbox only; never by code)
 B6 (new): Teams host frame around the same web app; no data passes through Teams (CON-04 platform only)
```

**Trust boundaries added:** B5, the person who translates the versioned configuration into the real agent (checked by T-HAND-07 before each sandbox run); B6, the Teams frame (same MSAL sign-in, same token, same code; the web app may be framed only by the Teams hosts, F-010's `frame-ancestors` control, checked in T-TEAMS-01; the pane sends nothing to the host). B1 and B2 are F-019's and unchanged.

**Data flows added:**
1. Opening the pane reads the suggested questions as the user (one GET; not cached).
2. A question goes as `{question}` only, with the request id; the reply is held in memory in the pane and nowhere else.
3. A decline goes from the agent's topic as event `srih.declined` → CON-11 `declined` → BFF `200 {outcome: declined, requestId}` and one AI query entry → the pane's fixed `MSG-DECLINED`.
4. Sign-out, and closing the pane, abort any question in flight, clear the exchanges and drop a late reply.

### 14.3 Processing locations

Section 3 gains the rows for `apps/web/src/features/ask`, the suggested-questions route and the `assistant/` configuration folder. SYS-009 and its platform transcripts are **not recorded**; CON-11 still refuses sandbox and live until SYS-009 is recorded Australia (F-019 FR-015).

### 14.4 Text sequences (each with its failure path)

**S1 — open the pane and read the suggested questions**

```text
User -> Web app: press Ask (header, Teams bar or bottom bar)
Web app -> Web app: AskPaneProvider isOpen=true; focus -> question box; openedBy remembered
Web app -> BFF: GET /api/v1/assistant/suggested-questions (Bearer U, X-Request-Id R)
BFF -> BFF: request id, rate limit, token, hub role (F-006 steps); no query string or body
BFF -> CON-08 (as U): read srih_setting key assistant.suggestedQuestions      => JSON array of 3 strings
BFF -> BFF: array of 1..5 strings, each 1..2000 characters                     => valid
BFF --> Web app: 200 {questions: [3 items]}
Web app -> User: three suggestion buttons

Failure paths:
No bearer -> 401 -> MSG-SIGNED-OUT; no hub role -> 403 -> MSG-NOT-ALLOWED; over the limit -> 429 -> no suggestions
Row missing, not JSON, not strings, empty, more than 5 items or an item out of limits
  -> 200 {questions: []}; diagnostic suggested_questions_unreadable (key and reason only); no suggestions; asking works
Setting store down -> 503 unavailable -> no suggestions; asking works
Esc or Close -> resetAskPane(): controller.abort() if a question is in flight; exchanges = []; isOpen=false; paneSession + 1;
  focus -> openedBy. Opening the pane again starts empty (DEC-F028-05); a late reply is dropped (S4)
```

**S2 — ask from the pane and see the reply**

```text
User -> Web app: type or select a question; press Ask
Web app -> Web app: trim; 1..2000 characters; no question in flight          => inFlight = {question, controller, paneSession}
Web app -> BFF: POST /api/v1/assistant/questions {question} (Bearer U, X-Request-Id R, signal)
BFF -> ... section 12.4 S1 and S2 (switch, CON-11, source check, one AI query entry)
BFF --> Web app: 200 {outcome: answered, aiGenerated: true, answerText, sources[1..50]} (x-request-id R)
Web app -> Web app: reply paneSession == current                               => append exchange; inFlight cleared
Web app -> User: answer text as text only (no element made from it), "AI" label, source links (title, hub link)
Web app -> live region: "Answer ready"

Failure paths:
Empty, or more than 2000 characters after trim -> MSG-QUESTION-EMPTY or MSG-QUESTION-LENGTH; nothing sent
A question already in flight -> MSG-ONE-AT-A-TIME; nothing sent; the first reply still arrives
200 no_sources_found -> MSG-NO-SOURCES ; 200 answer_withheld -> MSG-WITHHELD (no detail)
200 write_refused -> MSG-WRITE-REFUSED ; 200 ai_switched_off -> MSG-AI-OFF ; 200 ai_unavailable -> MSG-AI-UNAVAILABLE
429 throttled + Retry-After n -> MSG-BUSY ("Try again in n seconds") ; 504 timeout -> MSG-TIMED-OUT ; 502 bad_data -> MSG-BAD-DATA
400 bad_request field=question -> MSG-QUESTION-LENGTH ; 503 -> MSG-HUB-UNAVAILABLE
401 -> MSG-SIGNED-OUT (the question is not kept or re-sent) ; 403 -> MSG-NOT-ALLOWED ; network failure -> MSG-NO-ANSWER
An outcome the pane does not know -> MSG-HUB-UNAVAILABLE, never shown as an answer (fail closed)
Every message: no AI label, no source, no answer text; the rest of the hub keeps working
User moves to another page while waiting -> the pane and its request survive; the reply appears on the new page
```

**S3 — declined (off-topic, or an opinion about a person)**

```text
Web app -> BFF: POST /api/v1/assistant/questions {question: "<seeded opinion prompt>"}
BFF -> CON-11: askQuestion(question, token(U), R)
CON-11 -> Assistant: new conversation; one message
Assistant (mock AST-12, or the real agent's decline topic) --> CON-11: event {type: event, name: srih.declined}; no message
CON-11 -> CON-11: reply-reader: srih.writeRefused? no; srih.declined? yes       => AssistantReply {kind: declined}
CON-11 --> BFF: declined
BFF -> Access log (service writer): ai-query, outcome refused, aiOutcome=declined, no recordIds, no text
BFF -> Outbox: ai.query, result=denied, step=declined;door=assistant;requestId=R;rows=0
BFF --> Web app: 200 {outcome: declined, requestId: R}
Web app -> User: MSG-DECLINED (the same words for every decline, whoever is named)

Failure paths:
The stream also holds srih.writeRefused -> write_refused wins (A-04) -> MSG-WRITE-REFUSED; aiOutcome=refused
The stream holds srih.declined and a message -> declined; the text is dropped, never shown or logged
An event with any other name -> dropped; then message or no message as F-019
Mock fault duplicate -> the event arrives twice; the reader returns one kind for the whole stream -> one declined reply,
  one ai-query entry, one ai.query event (T-DECL-06). Other faults (down, throttled, bad_data, slow) are decided before the
  reply kind, so they never give declined (order: token -> fault -> planted -> AST-12 -> AST-03, then duplicate)
Alerting: the event is type ai.query, so F-008's repeated_denials (access.denied only) is not fed (T-DECL-07)
Access log or outbox not writable -> 503 unavailable -> MSG-HUB-UNAVAILABLE; nothing else shown
Probe: the assistant door counts declined as "nothing given" (CR-F028-05); an outcome it does not know fails the probe
```

**S4 — sign-out or close with a question in flight**

```text
User -> Web app: Ask (question in flight, inFlight.paneSession = 7)
User -> Web app: Sign out (UserMenu), or Close / Esc on the pane (same resetAskPane())
App.tsx sign-out wrapper (or the pane's close handler) -> resetAskPane(): controller.abort(); exchanges = []; isOpen=false; paneSession = 8
App.tsx -> clearListViewStates(); useSignIn.signOut(): clearSessionMarks(); MSAL clearCache(); logoutRedirect
(late) BFF --> Web app: reply -> request aborted, or reply paneSession 7 != 8 -> dropped; nothing shown, nothing kept
Next sign-in, or the next time the pane is opened after a close -> the pane is empty

Failure paths:
The BFF had already finished the question -> its AI query entry stands (the question was asked); the reply is never shown
Tab or window closed -> the page ends; memory is gone; nothing to clear
Reload -> the pane is empty (nothing in sessionStorage, localStorage, IndexedDB, cookies or the URL)
```

**S5 — the Teams tab**

```text
Teams client -> Web app: open the hub address with host=teams&theme=<t> (teams-host.ts reads host and theme)
Web app -> MSAL: the same sign-in as the browser (no Teams single sign-on, no Teams library)
Web app -> User: slim Teams bar with Ask (768 px and wider) or bottom bar Ask (under 768 px)
User -> Web app: Ask -> S1, S2, S3 exactly as in the browser; the same name, icon and messages

Failure paths:
Sign-in fails in the frame -> F-004's sign-in failure page (unchanged); no pane
A real Teams client run is a person's (roadmap F-010 H9); the simulated suite runs the host=teams form in Playwright
Publishing the agent as a separate Teams chat is not done (Q1); Microsoft 365 Copilot is F-029 (CON-18)
```

**S6 — changing the assistant configuration and loading it in the sandbox (a person)**

```text
Developer -> Repository: edit assistant/hub-assistant.configuration.yaml; raise version; add a CHANGELOG entry with the file's SHA-256
CI -> Tests: T-CONF-01 (schema constants), T-CONF-02 (hidden columns excluded), T-CONF-03 (hash = newest entry), T-CONF-04, T-CONF-05
Code owner -> Pull request: review and approve (G5)
Release -> Release notes: the configuration version in use
Person (sandbox, after F-019 OI-01, OI-02, OI-05 and the on-behalf-of token source) -> Copilot Studio: set each field;
  record vendorSettings with evidence
Person -> Hand-off: T-HAND-07 field-by-field comparison; then T-HAND-01 to T-HAND-06 and T-HAND-08

Failure paths:
Web search on, modelGeneralKnowledge true, a tool, action or connector added, a system topic not on the list or escalation on,
  a non-Microsoft model, crossRegion true, retention not 90, a required instruction missing from the text -> T-CONF-01 fails; no merge
A hidden column not excluded -> T-CONF-02 fails
The file changed without a new CHANGELOG entry and hash -> T-CONF-03 fails
The loaded agent differs from the file -> T-HAND-07 fails; the person stops the sandbox run and records the difference
The platform cannot keep transcripts 90 days, limit reads to one role, or log reads -> stop for the compliance owner (DEC-F028-09)
Code that reads assistant/ -> T-CONF-05 fails (nothing loads the file into a tenant)
```

**S7 — extending the pack**

```text
npm run generate -> generate-pack.ts -> assistant-question-set.ts:
  read plants/assistant-prompts.json (templates) -> fill with pack people (name screening)
  -> 5 off-topic, 6 opinion, 1 person-fact, 1 unverified-stakeholder, 1 rendering-plant
  -> setting row assistant.suggestedQuestions (SIX_WEEK_QUESTION and 2 known questions)
  -> SB-06 (no part from unverified, draft, unconfirmed or non-current) -> SB-07 (every hub trap cited) -> SB-08 (names, screening)
  -> derive-seeds.ts: all 25 seed files at the new pack version (next free at rebase; 2.10.0 if F-050 has taken 2.9.0) -> assistant-answer-key.ts: entries for every new item and F-028 test
npm run validate ; npm run reconcile ; npm run start:local (every mock ready within 300 s)

Failure paths:
A part drawn from an unverified contact -> SB-06 fails the build
A trap in sys-006 or sys-004 cited by no question -> SB-07 fails the build
A real name, or a name outside the pack other than the one not-in-pack item -> SB-08 or screening fails the build
A seed at another pack version -> the mock refuses it at start (F-019 AST-10) -> start exits 1
Another feature raised the pack first -> the version is assigned at merge (DEC-F028-01, DEC-F017-14)
```

### 14.5 Rollback (F-028)

Revert the F-028 merge commit, then `npm run generate` to rebuild pack `2.8.0` and its seeds. The CR edits to F-019's contracts and code, the probe, the shell and the shared client revert with it; the shell's reserved `ask` places return. No data migration, cloud resource, tenant or schema change.

### 14.6 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/028-ask-in-plain-english/plan.md` | G3 draft | see the G3 pack |
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `docs/architecture/architecture.md` | before this change | `5cc65385e32f` |

## 13. F-050 design system and modern UI theme (built; awaiting G5)

**Source**: `specs/050-design-system-and-modern/plan.md`, ADR-F050-01 to ADR-F050-05, CR-F050-01 to CR-F050-03.
**Status**: Built in the implement stage; the text below is the plan's, changed in 13.2 and 13.4 only where the build
differs (listed in `implementation-notes.md`, T039).

### 13.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
        |                                         |
        | same-origin static chunk (style guide,  +-- reads environment profile: trustStrip.whoCanSee (backend only)
        | only when mode is simulated or sandbox)
```

New for F-050: the trust facts on every record reply, the `view=card` reply of two existing register doors, the
backend-only `trustStrip` profile block, and the style-guide page. No new external system, door, service identity or
direct call.

### 13.2 Containers (delta)

```text
packages/design-tokens: base.ts (never CSS variables) -> tokens.ts (semantic) -> component-tokens.ts (references)
                        contrast report: every used pair x 3 sets x 2 densities, usedBy (CR-F050-01)
Web app
  shared/theme/*        apply-tokens.ts (semantic only), base.css, component-tokens.css, motion.css, density.css
  shared/components/*   primitives incl. Avatar, TrustStrip, PreviewCard, Tabs, Skeleton
  shared/records/*      record header (title row + band), grouped sections, trend chart, count tiles, chips row, quick-link row
  shared/families/*     people-directory (people grid, organisation chart); the work-record and social-feed families
                        and the quick view and pinned order moved to F-051
  features/shell, register, framework-proving   themed (no behaviour change); the person page, the two create forms,
                        the organisation page and the proving record page load on demand (first-load budget)
  features/style-guide  lazy chunk + style-guide-sample.json (route: simulated or sandbox only; sections Tokens,
                        Primitives, Common patterns, People directory)
Backend-for-frontend
  records/trust-facts.ts <- api/record-doors.ts (F-013, CR-F050-02), register/register-views.ts + stakeholder-cards.ts (F-014, CR-F050-03)
  register/register-views.ts buildCardView (view=card: record + owner assignments + visible-organisation, as the user)
  config/environment-profile.ts: profile 1.4.0, trustStrip (never copied to web settings)
Connectors and mocks: unchanged
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides) is unchanged; `trust` crosses B1 as
words only (no scope code). **B2** backend ↔ CON-08 as the signed-in user is unchanged; the card view makes 3 reads
across it. The profile's `trustStrip` block stays inside the backend; the `shell` block that crosses to the browser
does not hold it. No new boundary.

### 13.3 Data flows

1. Every record reply (F-013 and F-014 doors): row already read for the access decision → `trust-facts.ts`
   (ring fence + sensitivity → phrase from `trustStrip`, else fallback; structured fields → `source`, `checked`) →
   `trust` in the reply → trust strip.
2. Preview card: pointer rests 400 ms or focus → `GET …/{id}?view=card` → F-006 decide and read sequence → 3 CON-08
   reads as the user → `StakeholderCardView` → card; closes → nothing kept.
3. Style guide: route decision (mode exactly `simulated` or `sandbox`) → lazy chunk with the generated sample → page;
   any other mode → not-found page, chunk never requested.

### 13.4 Text sequences (each with its failure path)

**S1 — Hover preview card for a person**

```text
Web app: pointer rests 400 ms on a person link (or keyboard focus)
Web app -> Backend: GET /api/v1/register/people/{id}?view=card (token, X-Request-Id)
Backend -> F-006: decide view (role, scope, sensitivity) against current settings
Backend -> CON-08: read person (as the user); canSee and masking
Backend -> CON-08: owner assignments where stakeholder = id (as the user)
Backend -> CON-08: listAbove(person.organisation) (as the user) -> nearest visible organisation
Backend -> F-006: access-log entry (restricted record only)
Backend -> trust-facts.ts: phrase for (ring fence, sensitivity); source; checked
Backend --> Web app: 200 StakeholderCardView (masked fields null and listed; trust)
Web app: card beside the link; Escape closes it, focus stays on the link

Failure paths:
Person missing, archived since load, or not visible -> 404 not_found (one body) -> "We can't find that record. It may have been removed, or the address may be wrong."
view other than record or card -> 400 field=view -> card not shown
Store down / slow / bad data -> 503 unavailable -> F-013 problem message in the card; page keeps working
Access-log entry not written (restricted) -> 503 log_unavailable -> nothing of the record shown
Hierarchy query refused outside simulated mode (OI-F014-01) -> 503 unavailable (F-014 fallback) -> same message
Backend limit or store throttled -> 429 throttled, Retry-After -> F-013 message; no retry until the next opening
Touch screen -> no request; the tap follows the link
```

**S2 — Trust facts on a record reply**

```text
Web app -> Backend: GET /api/v1/records/{table}/{id}?fields=... (or a register view)
Backend -> F-006: decide view; read as the user (CON-08); canSee and masking; log if restricted
Backend -> trust-facts.ts: (scope, sensitivity) -> trustStrip.whoCanSee row -> phrase
                           personType/sourceType/migration -> source; aiSuggestedFields/unverified/source -> checked
Backend --> Web app: 200 view with trust {whoCanSee, source, sourceLink: null, checked, unverified, aiSuggestedFields: []}
Web app: trust strip (sensitivity, who can see, source, checked) in the same place on every surface

Failure paths:
No trustStrip setting, no row for the pair, or unknown ring fence -> fallback "Only people with access to these records can see this."
Sensitivity unreadable -> already treated as restricted by F-006/F-008 -> restricted badge and the restricted phrase
Profile phrase contains "scope" or a ring-fence code -> profile refused at load; the backend does not start (F-004 loader rule)
Any read failure -> the door's existing problem reply; no partial trust facts
```

**S3 — Open the style guide**

```text
Web app: navigate to /design-system
Web app (route decision): web settings environment mode
  simulated or sandbox -> load lazy chunk (page + style-guide-sample.json) -> render with SIMULATED DATA tag
Web app: set, density and build-state controls change only this page (memory)

Failure paths:
mode live, missing or unrecognised -> shell not-found page "We can't find that page..."; chunk never requested
                                      (as built: outside simulated mode the sign-in client fails closed against the
                                      mocks, so a browser in those modes stops at the sign-in page; the decision
                                      for every mode is tested in style-guide-route.test.ts)
chunk fails to load (network) -> page error boundary -> F-010 error page; the rest of the app works
not signed in -> F-010 sign-in flow first (as every page)
```

### 13.5 Processing locations added by F-050

None new. The style-guide chunk is a static asset of the web app (F-011 hosting); trust facts and the card view run in
the backend-for-frontend (F-011 hosting).

### 13.6 Rollback (F-050)

Revert the F-050 merge; restore F-010, F-013 and F-014 contract files from `50ae1a1`; remove `trustStrip` and the new
token overrides from profiles before returning to profile 1.3.0; run `npm run generate` to rebuild pack 2.6.0. No data
migration.

### 13.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/plan.md` | plan stage | see G3 pack |
| `specs/050-design-system-and-modern/contracts/trust-facts.openapi.yaml` | 1.0.0 | see G3 pack |

## 14. F-051 theme across every screen, shell and My work Home (built; awaiting G5)

**Source**: `specs/051-design-system-families-for/plan.md`, ADR-F051-01 to ADR-F051-03, CR-F051-01 to CR-F051-04, `design/target.html`.
**Status**: As built, awaiting G5. The look is theme version 2 (`design/design-system.md`, spec Amendment B). This section supersedes the line in §13.2 that says the work-record and social-feed families, the quick view and the pinned order "moved to F-051". After plan feedback 1 (7 Dec 2026) F-051 is the theme feature: the families moved on to F-021, F-022, F-023, F-035 and the feature the product owner names for record search (`specs/051-design-system-families-for/review/moved-out.md`).

### 14.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
        |                                         (new: ONE read-only door, counts by organisation type, F-014 contract, CR-F051-04)
        | shell: full-height brand sidebar (mark, app name, icons, groups), quiet header with breadcrumb,
        |        search box -> the existing Ctrl-K palette, initials avatar menu, registered controls (Ask: F-028; capture count: F-018)
        | every screen: Page of Cards on a warm off-white canvas
        | Home: greeting, stat strip, tiles (registered pages), cards (registered Home cards -> each feature's own door),
        |        two bar charts by organisation type (count door)
```

New for F-051: front-end theme tokens and components, two front-end registries, and one read-only count door. No new external system, service identity or direct call.

### 14.2 Containers (delta)

```text
packages/design-tokens: token contract 2.1.0 (CR-F051-01): case tokens = none; type roles; brand accent, canvas, kind, strip, sidebar,
                        header, card, badge tokens, each with dark and contrast values
Web app
  shared/theme-components/            Page, Card, SectionTitle, KpiStrip, CountBars, Toolbar, DetailPanel, ModalCard, form parts
  shared/components/useModalDialog.ts one way to open a native modal dialog, for the shell and the register
  shared/records/ViewToggle.tsx       existing table and cards toggle, restyled
  shared/components/icon-paths.ts     22 outline icons as inline paths (extends Icon.tsx; no package)
  shared/shell/header-controls.ts     registerHeaderControl({place: ask | capture-inbox}) - drawn only when registered
  shared/records/home-card-registry.ts registerHomeCard({row, id, load}) - load = the registering feature's own door
  features/shell/*                    Sidebar (Navigation), Header, UserMenu (avatar), ProductMark, HomePage (My work), every shell page
  features/sign-in/*                  SignInPage as a centred card
  features/register/*, framework-proving/*, style-guide/*   restyled through Page and Card; style guide gains "Use the theme"
Backend-for-frontend: one new read (GET /api/v1/register/summary/by-organisation-type), a capped page walk; connector interface and mock unchanged
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides) is unchanged in kind; the count door is one more door on it, with the list door's access rule. Any Home card crosses B1 only through its own existing door. **B2** backend ↔ CON-08 as the signed-in user is unchanged. The registries live inside the browser. They hold functions from the bundle, not data, and add no boundary. The session mark `srih.navGroups` holds catalogue group keys only.

### 14.3 Data flows

1. Theme: tokens (build time) → CSS custom properties applied by `apply-tokens.ts` → every component reads them. The second-brand profile overrides semantic colours only.
2. Search: the header search box (or Ctrl+K) opens F-010's palette exactly as before.
3. Home: the shell draws the greeting (Canberra time, first name); the page draws tiles (allowed keys ∩ registered pages) and, in a chunk of their own, the cards. For each registered Home card, `load()` → that feature's own door as the user → items with the reply's trust facts (at most 5). With no registration the empty words are shown. The stat strip and the two bar charts share one read of the count door per visit.
4. Header controls: a feature module registers Ask or the capture count at start → the header draws the place. Otherwise the place is absent.

### 14.4 Text sequences (each with its failure path)

**S1 — Show Home ("My work")**

```text
Web app: route "/" -> HomePage (a Page of Cards)
Web app: title = greeting from now() in Australia/Sydney and the first word of displayName; no summary line (A-06)
Web app: tiles = [interactions, briefings, my-commitments, stakeholders] where allowed AND featurePageOf(item) registered
Web app: for each card (due-soon, recent-changes, to-confirm, needs-attention, open-risks): registrations = useHomeCards(row)
  none -> designed empty words (no count, no record, no link)
  some -> Skeleton; for each: load() -> the registering feature's own door as the user -> items + trust from the reply -> up to 5
Web app -> Backend: GET /api/v1/register/summary/by-organisation-type (token, X-Request-Id) -> charts
Web app: help line

Failure paths:
A registered load() is refused (403, 404) -> nothing drawn for it, no text; the row shows its empty state if nothing else is drawn
A registered load() is unavailable (429, 503, network) -> F-013's general message in that row only; other cards, tiles and greeting stay
A reply item has no trust facts -> that item is not drawn
No display name -> title without a name ("Good morning")
No tile allowed -> no tile and no empty box
```

**S2 — Count read for the stat strip and the two bar charts**

```text
Web app -> Backend: GET /api/v1/register/summary/by-organisation-type (no parameters)
Backend -> F-006: decide that the user may open the register (else 403)
Backend -> CON-08 (as the user): walk the list read in pages of 100, up to the cap; log as the list does
Backend: count visible, non-archived people by their organisation's type, and organisations by their type
Backend --> Web app: 200 { stakeholders: { total, groups[<=50] }, organisations: { total, groups[<=50] } }
Web app: two bar charts, each row in words with count and percentage, and the total; more than 8 groups -> "Other types"

Failure paths:
Session expired -> 401 -> F-010 sign-in flow
No register role -> 403 -> both charts show the empty sentence; no text that says why
Throttled -> 429 Retry-After -> F-013's general message in those two cards; no automatic retry
Store down, bad data, or access log not written -> 503 -> the same general message; no partial count is shown
Counting cap reached -> 503 count_limit_reached -> "too many records to chart" with a link to the list; no number
User may open no record -> 200 with totals 0 -> empty sentence "There are no records you can open to show here."
```

**S3 — Header controls appear only with their feature**

```text
App start: feature modules run their registrations (none in this build; F-028 Ask and F-018 capture count later)
Web app: Header draws: search box (icon button under 768 px) | [ask if registered] | [capture-inbox if registered] | + | avatar menu
Brand setting = second brand -> appName, mark letter, sidebar, buttons and tiles change (profile overrides), no code change

Failure paths:
Nothing registered -> places absent (not disabled); no notifications control at all
A registered control throws while drawing -> PageErrorBoundary for the header place; the rest of the shell works
Web settings missing appName -> F-010 loader refuses the profile at start (unchanged)
```

**S4 — Open a screen in the theme (every route)**

```text
User: opens an address -> the shell decides the route as before (F-010)
Web app: draws the sidebar (current item pill and bar), the header with its breadcrumb, then the Page title and Cards
Web app: the screen's own reads run as before, through the same doors

Failure paths:
Route not found / refused / not ready / hub unavailable -> the shell's own pages, themed, with their existing words
A card's read fails -> that screen's existing error state inside its Card; the page keeps its frame
```

### 14.5 Processing locations added by F-051

None new. All F-051 front-end code runs in the web app (F-011 hosting); the count door runs in the existing backend-for-frontend, in the same Australian region.

### 14.6 Rollback (F-051)

Revert the F-051 merge. That restores token contract 2.0.0, F-010 `shell-ui.md`, F-013 `building-blocks-ui.md` and the F-014 register contract, removes the count door, and the old look returns. Run `npm run generate` to rebuild the previous pack. No data migration.

### 14.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/plan.md` | plan stage (revised) | see G3 pack |
| `specs/051-design-system-families-for/contracts/families-ui.md` | plan stage (revised) | see G3 pack |
| `specs/051-design-system-families-for/design/target.html` | design target | `e8b004dd6bbc` |

## 15. F-023 risk and escalation register (as built, simulated mode)

**Source**: `specs/023-risk-and-escalation-register/plan.md`, ADR-F023-01 to ADR-F023-05, CR-F023-01 to CR-F023-06,
contracts `risk-bff.openapi.yaml` (19 operations) and `escalation-event.md`. **Status**: Built for review at G5, in
simulated mode only.

### 15.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
                                                                                           |
                                         F-032 (later; reads escalation-event rows) <------+
```

New for F-023: the risk doors (6 read, 13 write), three new Dataverse tables, one F-006 grant. No new external system,
no new service identity, no direct call from the browser. Teams and mail (SYS-003, SYS-002) are **not** reached by
F-023; F-032 delivers escalation notices from the event rows.

### 15.2 Containers (delta)

```text
Web app
  features/risks/* (register table + matrix + matrix table twin, escalated list, risk page with highlights header,
                    form, and the escalate, clear, owner, close, archive and link dialogs); band-colours.ts (the one
                    band-colour mapping); screens composed from the shared parts of design/design-system.md
  features/risks/risk-home-card.ts + use-open-risks-card.tsx: Home "Open risks" card, registered in F-051's
                    open-risks row when Home's cards are drawn; reads getRiskMatrix?status=open and getRiskSettings
                    as the user (CR-F023-06: a 5 x 5 count grid)
  features/register/LinkedRecordsSection.tsx: + "Open risks only" (CR-F023-03)
  navigation item "risks": built (CR-F023-04)
Backend-for-frontend
  api/risk-doors.ts, risk-write-doors.ts, risk-escalation-doors.ts, risk-link-doors.ts, risk-settings-doors.ts,
    risk-door-registry.ts, risk-door-call.ts, risk-write-call.ts, risk-list-query.ts, risk-problems.ts
    --> risks/* (rating-bands, risk-lists, risk-page, risk-owner, escalation, escalation-recipients, escalation-ids,
                 risk-relations, risk-reference, risk-write-input) --> F-006 access-reads / access-changes --> CON-08
  The sequences below are as built; the tests that walk them are tests/system/risk-*.
  register/reference-values.ts: category list leaves out risk categories (CR-F023-05)
Connectors
  CON-08: risk escalatedTo becomes a level (elt | board), + escalatedBy; tables srih_riskescalation,
          srih_escalationevent, srih_riskrelation (CR-F023-01)
Mocks
  records mock: + RS-20 (rating = likelihood x consequence, read-only), + RS-21 (history and event rows: create and
                read only), the three tables
packages/access-model: + approve grant "risk-escalation" for SRIH S&E Lead; table classes for the three tables
                       (CR-F023-02)
Settings rows: risks.matrix, risks.escalationContacts.elt, risks.escalationContacts.board
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides with F-006). **B2** backend ↔ CON-08
as the signed-in user (store row and column security; mock applies its copy), for every read and write including the
escalation event. No new boundary. The event table is a hand-off inside SYS-006: F-032 crosses its own boundary later
and re-decides recipients at delivery (`escalation-event.md`).

### 15.3 Data flows

1. Register and matrix: user → B1 → `listRisks` / `getRiskMatrix` → at most 1,000 risks read as the user (B2) → order,
   filters, the title match and the 25 cell counts worked out over returned rows only; the role filter reads links as
   the user for those risk ids, 100 a call; bands from `risks.matrix` (`rating-bands.ts`).
2. Risk page: risk + links + relations + history as the user; each list filtered to records the user may open;
   `counts` are list lengths; the clearing note is masked whenever the description is hidden.
3. Writes: F-006 decide → change log → CON-08 as the user; rating worked out by the store (RS-20). Links and
   relations are decided by `edit` on the risk alone.
4. Escalate: one `applyChangeSet` (risk flag + history `set` row + event row) on the risk's version; recipients only
   contacts who may open the risk (F-014 `accessOfNamedUser` + `mayOpen`). Clear: risk flag + history `clear` row.
5. Settings: matrix and contacts written by the hub administrator only (F-006 `edit` on configuration).

### 15.4 Text sequences (each with its failure path)

**S1 — Open the register (table view)**

```text
Web app -> Backend: GET /api/v1/risks?status=open (token, X-Request-Id)
Backend -> F-006: decide view
Backend -> CON-08: read setting risks.matrix (as the user)
Backend -> CON-08: list risks (as the user; up to 10 pages, 1,000 rows)
Backend: with q, keep the risks whose title holds every word (no search call)
Backend -> CON-08: with role, list links (role, artefact in visible risk ids, 100 a call) as the user
Backend -> CON-08: hub user names whereIn owners and flaggers of the page shown
Backend: escalated first, then rating high to low, then title; total over returned rows
Backend --> Web app: 200 RiskPage

Failure paths:
Matrix setting missing -> every row band=null -> "The risk matrix is not set up yet..." (M-20)
More than 1,000 risks, or a role's link read cut off -> complete=false -> M-14
Store down / slow / bad data -> 503 unavailable -> "Something went wrong getting these records. Try again."
Store throttled after retries -> 429 throttled, Retry-After -> "The hub is busy right now..."
Filter names a hidden or unknown id -> 200 with no rows (never a different status)
```

**S2 — Open the matrix**

```text
Web app -> Backend: GET /api/v1/risks/matrix?status=open
Backend -> F-006: decide view; read risks.matrix and risks as the user (as S1)
Backend: 25 cells, each count over returned rows only; band and colour level per cell
Backend --> Web app: 200 RiskMatrixView (cells[25], complete)

Failure paths:
Matrix setting missing -> every cell band=null with its count -> M-20; one cell unset -> "No band set" (M-19)
Store failure -> as S1 (503 / 429), matrix not drawn, table twin not drawn
Access-log entry not written for a restricted read -> 503 log_unavailable -> nothing shown
```

**S3 — Escalate a risk (two saves at once, or a retry)**

```text
Web app A -> Backend: PUT /api/v1/risks/{id}/escalation {level: board}, If-Match v4, Idempotency-Key kA
Web app B -> Backend: PUT /api/v1/risks/{id}/escalation {level: board}, If-Match v4, Idempotency-Key kB
Backend -> F-006: decide edit (as each caller); escalation.ts: owner, or approve "risk-escalation"
Backend -> CON-08: read risk as the user (v4; open; not escalated)
Backend -> CON-08: read risks.escalationContacts.board
Backend: recipients = contacts for whom mayOpen(accessOfNamedUser(contact), risk); others counted
Backend: event id = UUID v5 (risk id, v4)
Backend -> F-006: change log entry (before the store call)
Backend -> CON-08: applyChangeSet A [update risk escalated=true, escalatedTo=board, escalatedBy, escalatedOn If-Match v4;
                                      create risk-escalation set row; create escalation-event row If-None-Match *]
CON-08 --> Backend: applied (v5)
Backend -> CON-08: applyChangeSet B [... If-Match v4 ...]
CON-08 --> Backend: conflict (412); nothing of B written
Backend --> Web app A: 200 EscalationResult (changed=true, notified n, notNotifiedCount m) -> M-07 / M-08 / M-09
Backend --> Web app B: 412 conflict -> "Someone changed this first. Nothing was changed." + Reload
Retry of A with kA -> F-006 decides again -> kept reply; no second event

Failure paths:
Caller neither owner nor S&E Lead -> 403 not_allowed (escalation_not_allowed) -> M-05
Stale version -> 412 (checked before closed, archived or same level) -> M-16
Risk closed or archived -> 400 field=level (closed_cannot_escalate) -> M-06
Same level again, current version -> 200 changed=false, notified 0, notNotifiedCount 0, noContactsSet false -> M-10
No contact set for the level -> 200 noContactsSet=true, recipients [] -> M-09
Store times out after the change set was sent -> 503 outcome_unknown -> "The hub could not confirm the change." + "Open the record again..."
Store down before sending -> 503 unavailable -> nothing written; input kept
Any write in the set refused -> none applied (no flag without event, no event without flag)
```

**S4 — Clear an escalation, or close an escalated risk**

```text
Web app -> Backend: POST /api/v1/risks/{id}/escalation/clear {note}, If-Match v5, Idempotency-Key k
Backend -> F-006: decide edit; escalation.ts: owner or approve "risk-escalation"
Backend -> CON-08: read risk as the user (escalated)
Backend -> F-006: change log entry
Backend -> CON-08: applyChangeSet [update risk escalated=false, escalatedTo/By/On cleared If-Match v5;
                                    create risk-escalation clear row with note]   (no event)
Backend --> Web app: 200 RiskRecordView (history shows the clear)

Failure paths:
Empty note -> 400 field=note (note_required) -> M-11
Not escalated -> 400 field=escalated (not_escalated)
Close or archive while escalated -> 400 (escalated_cannot_close / escalated_cannot_archive) -> M-12
Stale version -> 412 -> M-16
Store failure -> 503 unavailable / outcome_unknown -> M-17, input kept
```

**S5 — Change the risk matrix (hub administrator)**

```text
Web app -> Backend: PUT /api/v1/risks/settings/matrix {bands, cells[25]}, If-Match (setting version or "new")
Backend -> F-006: decide edit on the configuration row (hub administrator only)
Backend: rating-bands.ts checks: every band has one of three colour levels; exactly 25 distinct cells; known bands
Backend -> F-006: change log entry
Backend -> CON-08: create or update setting risks.matrix (as the user)
Backend --> Web app: 200 RiskSettingsView; every later read uses the new bands

Failure paths:
Not a hub administrator -> 403 not_allowed
Band without a colour level, unknown band, not 25 cells -> 400 matrix_invalid, field named; earlier matrix kept
Stale setting version -> 412 conflict
Store failure -> 503; earlier matrix kept
```

**S6 — Add or end a person link or a relation**

```text
Web app -> Backend: POST /api/v1/risks/{id}/people {person, role}   (or /related {table, record}), Idempotency-Key k
Backend -> CON-08: read risk as the user; F-006: decide edit on the risk (nothing else is asked)
Backend -> CON-08: read the person, issue or interaction as the user
Backend -> F-006: change log entry
Backend -> CON-08: create the link or relation row (as the user)
Backend --> Web app: 201 RiskRecordView

Web app -> Backend: POST /api/v1/risks/{id}/people/{linkId}/end   (or /related/{relationId}/end), If-Match
Backend -> CON-08: read risk as the user; F-006: decide edit on the risk
Backend -> CON-08: read the link or relation as the user; its artefact (or risk) must be {id}
Backend -> F-006: change log entry
Backend -> CON-08: archive the row
Backend --> Web app: 200 RiskRecordView

Failure paths:
No edit on the risk -> 403 not_allowed; risk hidden or missing -> 404
Risk archived -> 400 risk_archived -> M-22
Person or record hidden or unknown -> 400 record_not_found (one body) -> M-13
Link or relation missing, hidden, already ended or on another record -> 404 (one body), nothing changed -> M-26
Stale row version -> 412 -> M-16
Store failure -> 503 unavailable / outcome_unknown -> M-17, input kept
```

### 15.5 Processing locations added by F-023

None new. Risk screens are part of the web app and risk doors run in the backend-for-frontend (both hosted by F-011).
The three tables are in SYS-006 (Dataverse, Australia per the catalogue). Locally everything runs on loopback.

### 15.6 Rollback (F-023)

Revert the F-023 merge commits (CR-F023-01 to CR-F023-05 with them); run `npm run generate` to rebuild the pack
version that preceded F-023's. No data migration: the new tables hold only F-023 rows and no stored risk is escalated before F-023. If F-032 has merged,
revert its event reader first.

### 15.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/023-risk-and-escalation-register/plan.md` | plan stage | see G3 pack |
| `specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml` | plan stage | see G3 pack |
| `specs/023-risk-and-escalation-register/contracts/escalation-event.md` | plan stage | see G3 pack |

## 16. F-041 SaaS product connector (built in simulated mode; awaiting G5)

**Source:** F-041 spec (G2 approved 2026-12-05, `f7b43612dfbd`; G2 conditions applied, `4a54f5d4722f`) and plan (`specs/041-saas-product-connector/plan.md`), ADR-F041-01 to ADR-F041-04, CR-F041-01 to CR-F041-04. **Status:** G3 approved; checked against the code at F-041 T047. Labels as in the plan.

### 16.1 Context (delta)

```text
 Hub administrator (browser) --HTTPS--> Backend-for-frontend (services/bff :4443)
                                          /api/v1/saas/send-requests | /changes | /health   (hub administrator only)
                                          /webhooks/saas  <-- signed deliveries -- SaaS product (SYS-017) / SaaS mock
                                                |                                       ^
                                   packages/saas-domain (send requests, inbox, outcomes; in memory in simulated mode)
                                                |                                       |
                          Background service (F-012): jobs saas-send, saas-webhook-readback
                                                |  acting as the service (X-Api-Key)    |
                                                v                                       |
                                   CON-23 connectors/saas-product  --HTTPS-->  simulated: SaaS mock 127.0.0.1:3448
                                                                               sandbox: none exists (SIM Q11)
                                                                               live: refused
 Refused deliveries --> F-008 security event path --> CON-13 --> SYS-011
 Held-aside or not-sent item --> F-012 support alert (item ref, no content) --> CON-13 --> SYS-011
 F-043 probe (--webhook-door plan) --unsigned delivery--> /webhooks/saas (webhook-entry-point door)
                                   --counts before and after--> /api/test/saas/webhook-state (test harness only)
```

No direct call from the web app (NFR-INT-06, FR-018). With SYS-017's approved list empty, nothing is sent (Q1 option C).

### 16.2 Containers of the started system (delta)

`scripts/local-system/system-definition.ts`: `... outlook-calendar -> saas-product-mock -> {together: [...], mock-SYS-* without SYS-009 and SYS-017} -> backend -> background ...`. The started system creates one in-memory `saas-domain` store of each kind and passes it to both the backend and the background service. The probe takes the webhook door's address from its plan file (`--webhook-door`); the address in `mocks/simulation-settings/sim-local.json` stays empty, because F-043's guard accepts plain-HTTP loopback addresses only.

### 16.3 Trust boundaries and data flows

| Boundary | What crosses | Control |
|---|---|---|
| B1 SaaS product → BFF webhook | `eventId`, `recordId`, `changedAt`, `eventType`, `SRIH-Signature` | 60/min; content type; 4,096 bytes; HMAC over `t.body`; 300 s; contract; one `401`; every refusal logged and counted in a security event |
| B2 Browser → BFF SaaS routes | `sourceItemRef`, `Idempotency-Key`, `changedSince`, `cursor`, `pageSize` | F-004 token; hub administrator; F-006 validation; no content returned |
| B3 Background job → CON-23 → product | filtered `subject`, `occursOn`, `customFields`; `Idempotency-Key`; `X-Request-Id`; `X-Api-Key` | Empty list refuses all; source read again; hard deny; never-sent set; location; TLS ≥ 1.2 |
| B4 Product → CON-23 (replies) | records (`id`, `subject`, `occursOn`, `contactRef`, `modifiedAt`) | Contract; text as data; ≤ 20 pages |
| B5 Tests / engine → mock control | `deliver` requests | Loopback; mock-only secret |

Flows: (S1) send refused; (S2) send held and delivered after recovery; (S3) change read; (S4) webhook accepted and read back; (S5) webhook refused; (S6) repeat and out-of-order. One request id travels BFF → domain → job → connector → mock log (IA-15).

### 16.4 Text sequences (each with its failure path)

**S1 — send refused (this build)**

```text
Hub administrator -> BFF: POST /api/v1/saas/send-requests {sourceItemRef}, Idempotency-Key
BFF -> BFF: steps 1-5 (request id, rate limit, input, token, hub administrator)
BFF -> saas-domain: requestSend(requestedBy=oid, requestIdentifier, sourceItemRef)
saas-domain -> OutboundGate.checkTarget (CON-23): location, then approved list = [] -> refused no_class_approved
saas-domain -> store: SendRequest{state: refused, refusalDetail: no_class_approved, requestedBy, requestIdentifier}
BFF --> Hub administrator: 422 not_sent (reason in the log only)

Failure paths:
No or bad token -> 401 not_signed_in; not a hub administrator -> 403 not_allowed, access.denied
Same Idempotency-Key again -> the first reply; with another body -> 409 conflict
Send-request store failing -> 503; nothing recorded, nothing sent
Location not Australia -> refused location_not_approved (checked before the list)
```

**S2 — send held and delivered after recovery (test-only approved list)**

```text
Test (named seeded user) -> saas-domain: requestSend(...) with the seed-backed SourceRecordReader
saas-domain -> outbound filter: effective classes; keep title, date; drop linkedStakeholderRef (logged name+class)
saas-domain -> store: SendRequest{state: pending, filteredFields}
F-012 runner -> saas-send.collectItems: listPending -> item saas-send:<sendRequestId>
saas-send.handleItem -> location + list (current settings) -> SourceRecordReader.read as requestedBy
  -> filter again, reading access.ringFencedScopes from the record store as requestedBy (unreadable -> nothing sent)
  -> CON-23.sendRecord(Idempotency-Key=sendRequestId, X-Request-Id=SendRequest.requestIdentifier)
CON-23 -> Mock: POST /saas/records -> 201 {id}
saas-send -> store: state delivered, productId

Failure paths:
Mock down -> unavailable, attempts < 2 -> ItemOutcome waiting -> pending; next run after recovery delivers once
Breaker open -> job not called, no attempt counted
429 Retry-After -> wait while it fits 9,000 ms, else throttled -> as unavailable
Still failing at the retry limit -> holdAside + support alert with item ref -> held_aside
Time-out after the mock stored it -> retry with the same Idempotency-Key -> 200, one record
Source missing, hidden or changed, or filter/location no longer passes -> not_sent (final), alert with item ref
401/403/400/404/409, a 5xx other than 502/503/504, or a reply off the contract
  -> holdAside at once + alert with item ref -> held_aside
No slot inside the hub's own rate limit -> throttled, no call; the breaker's count is not moved
Support sends back -> pending (one more try); support discards -> discarded
```

**S3 — change read**

```text
Hub administrator -> BFF: GET /api/v1/saas/changes?changedSince=T1 (X-Request-Id R)
BFF -> CON-23: readChangedRecords(T1), context R, acting as the service
CON-23 -> Mock: GET /saas/records?changedSince=T1&pageSize=50 (X-Request-Id R) -> page 1 {nextCursor}
CON-23 -> Mock: ... until nextCursor null (<= 20 pages)
CON-23 -> CON-23: validate; map; one copy of each productId, the latest changedAt
BFF --> Hub administrator: 200 {changes: [{productId, changedAt}], nextCursor}  (pageSize 1-100)

Failure paths:
Reply fails the contract -> bad_data -> 502; slow -> timeout -> 504; down -> unavailable -> 503
Product throttling -> 429; key refused -> 503
More than 20 product pages -> bad_data too_many_pages -> 502; unreadable cursor -> 400
```

**S4 — webhook accepted and read back**

```text
Mock (control deliver signed) -> BFF: POST /webhooks/saas, SRIH-Signature t,v1
BFF -> BFF: rate limit, content type, size, signature header, |now - t| <= 300 s, HMAC (constant time), body contract
BFF -> saas-domain inbox: putOnce(eventId) -> stored
BFF --> Mock: 202 {status: accepted}
F-012 runner -> saas-webhook-readback: item saas-webhook-readback:<eventId>
job -> outcome store: latestFor(recordId), processed outcomes only -> none or older
job -> CON-23: readChangedRecords(changedSince = changedAt) -> record found
job -> outcome store: record {eventId, recordId, changedAt, result: processed}

Failure paths:
Record absent from the read-back -> result not found
Read-back reply fails the contract -> result rejected
Read-back unavailable / timeout / throttled -> no outcome; item waits up to the retry limit,
  then held aside with a support alert (item ref); a discarded read-back records no outcome
Other connector errors -> held aside at once, alert with item ref
Inbox store failing -> 503, logged and sent as an event; the product sends again
```

**S5 — webhook refused**

```text
Sender -> BFF: POST /webhooks/saas (flood, wrong type, too large, bad signature or bad body)
BFF -> BFF: checks in order: rate limit (429) -> content type (415) -> size (413) -> signature (401) -> body (400)
BFF -> log: request.refused with request id and reason (no body)
BFF -> F-008 security event path: access.denied (door=webhook-entry-point, request id, rows=n, no body) -> CON-13 -> SYS-011
BFF --> Sender: problem urn:srih:problem:throttled | unsupported_media_type | payload_too_large |
                not_signed_in (one body for every signature reason) | bad_request

Failure paths:
Security event path down -> F-008 outbox holds the event (unchanged F-008 behaviour); the reply is unchanged
Many 429s from one address -> first sent at once, the rest counted into one event at the window's end or at stop
Webhook secret unreadable while running -> 503, logged as webhook_secret_unavailable; nothing accepted
```

**S6 — repeat and out of order**

```text
Mock -> BFF: same signed eventId again -> signature checked again -> putOnce -> already_stored -> 202, nothing else
Mock -> BFF: newer event E2 (changedAt t2) then older E1 (t1 < t2), both signed -> both 202
Job: E2 -> processed (read back once); E1 -> latestFor(record) = t2 >= t1 -> superseded, no read-back

Failure paths:
Repeat signed with a replaced secret -> 401 and logged like a first call
Equal changedAt to a processed change, different eventId -> the later one superseded (DEC-F041-08)
E2 ended not found or rejected -> it supersedes nothing; E1 is read back
```

### 16.5 Processing locations added by F-041

CON-23, the BFF routes, `saas-domain` and the jobs run where the BFF and background service run (workstation/CI; UST Azure Australian region when hosted). SYS-017's location is not recorded (OI-02): sandbox and live are refused. The SaaS mock runs on loopback.

### 16.6 Rollback (F-041)

Revert the F-041 merge; the generic `mock-SYS-017` part returns; the earlier pack version and its seeds return in the same revert; the additive F-012 members and `job-events.schema.json` 1.1.0 go with it; in-memory stores vanish on stop. No data migration.

### 16.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/plan.md` | plan stage | see G3 pack |
| `specs/041-saas-product-connector/contracts/saas-webhook.openapi.yaml` | 1.0.0 | see G3 pack |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |

## 17. F-052 theme version 3, light slate theme on every screen (built; awaiting G5)

**Source**: `specs/052-theme-version-3-light/plan.md`, ADR-F052-01, ADR-F052-02, CR-F052-01, CR-F052-02, `design/target.html`.
**Status**: Built; awaiting G5. This section supersedes the **look** described in §13 and §14 (serif titles, deep green
sidebar, amber primary button, mint selection, warm canvas). Their components, flows, doors and boundaries are unchanged.
It also covers the look of the F-023 risk screens and Home's risk matrix (§15); F-041 (§16) has no screen.

### 17.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --> (unchanged doors and connectors)
        | every screen: theme version 3 - slate text roles (18/13/12/11/20 px, 400 and 500), no serif,
        |               pale sidebar #F1F6FB with #E3ECF7 current item and a warm bar, navy primary buttons, #F2F6FC canvas
        | layout, words, doors and access: unchanged
```

No new external system, door, service identity, direct call or data flow.

### 17.2 Containers (delta)

```text
packages/design-tokens: token contract 2.2.0 (CR-F052-01): version 3 values in light and dark; contrast-set colours unchanged;
                        new roles color.text.heading, color.sidebar.current.bar, color.progress.track, color.band.ink,
                        color.band.ink.risk (the two band inks are in the contract but no screen draws them: the risk
                        matrix is tinted and uses the tint text colours), font.size.input.touch;
                        resolveColour (the bar takes a profile's accent by default);
                        contrast report 1.2.0 (7:1 in the contrast set; notChecked list)
Profile schema:         tokenOverrides without font.size.body (a profile cannot set text size, ADR-F052-02); five new colours
Web app
  shared/theme/layout.css  --line-box-* and --size-current-bar (structure; not overridable)
  shared/shell/*           current item: aria-current, weight 500, warm bar; bottom bar Home item current on Home
  shared/* CSS             every text mapped to the five roles; each size paired with its line box
  shared/theme/apply-tokens.ts  the product name takes the heading colour on the package sidebar, and the sidebar's own
                           text colour when a profile sets color.sidebar.background (phase 1 review, 8 Dec 2026)
Build checks
  scripts/check-token-use.ts   also refuses a font weight or family literal
  scripts/compare-layout.ts    evidence: sizes, line boxes, words and order before and after
  scripts/check-evidence-names.ts  evidence: every name in a screenshot is from the synthetic cast
```

**Trust boundaries**: unchanged. **B1** browser ↔ backend and **B2** backend ↔ connectors carry nothing new. The profile is
still validated at load, and the apply step still sets only hex colours and allowed tokens (T-08).

### 17.3 Data flows

1. Theme (build): token package → token document 2.2.0 and contrast report 1.2.0; the build fails on any failing pair.
2. Theme (start): profile → loader (schema validation) → `apply-tokens.ts` with `resolveColour` → CSS custom properties → every
   component. Unchanged in shape from §13 and §14; values and one resolver change.

### 17.4 Text sequences (each with its failure path)

**S1: Apply the theme at start**

```text
Web app start: read the profile's shell.theme (light | dark | contrast overrides)
Loader: validate the profile against environment-profile.schema.json (tokenOverrides without font.size.body)
apply-tokens: for each semantic token: resolveColour(set, name, overrides) -> style.setProperty(--name, value)
  color.sidebar.current.bar: bar override, else the profile's accent if set, else the package value
apply-tokens: for each component token: the value of its semantic token
Screens draw with the properties (no value of their own)

Failure paths:
Profile sets font.size.body -> schema validation refuses the profile at load (as any non-overridable token); the app does not start with it
Profile colour is not #RRGGBB (for example url(...)) -> refused at load; the apply step would also skip it (isSafeTokenValue)
Profile overrides a surface but not the text on it -> its contrast report fails and names the pair (build or profile check), before use
```

**S2: Prove the theme in the build**

```text
CI: npm test -> version-2-values.test.ts (no version 2 value in any set), token value tests, contract tests
CI: npm run tokens:contrast [--profile <file>] -> every pair in 3 sets x 2 densities through resolveColour
CI: npm run test:e2e -> V3 look checks on every route (title, sidebar, current item, primary button, no serif, simulated
                       pill, no quiet or error text on a tint, 16 px fields on a phone)

Failure paths:
A pair under its threshold (4.5 text, 3 parts, 7 text in contrast) -> report allPass false -> the build fails, naming set, pair and ratio
A version 2 value planted back -> the value check fails, naming the role and the set
A route draws a serif title, a wrong sidebar or a dark label on the primary button -> the V3 check fails and names the route
```

### 17.5 Processing locations added by F-052

None. Front-end values only, in the web app (F-011 hosting).

### 17.6 Rollback (F-052)

Revert the F-052 merge: token contract 2.1.0, the profile's `font.size.body` override, contrast report 1.1.0, the version 2
values and the UI contract texts return. No data migration and no pack change.

### 17.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/plan.md` | plan stage | see G3 pack |
| `specs/052-theme-version-3-light/design/target.html` | version 3 target | see G3 pack |
| `design/design-system.md` | version 3 section 0 | `55dee2c4789c` |

## 18. F-018 capture (built in simulated mode; awaiting G5)

**As built (T079).** The Outlook add-in pane is **not built** (DEC-F018-13 open), so the parts below that name it
describe the save door's caller to come. `readChosenEvent` is not built (DEC-F018-05 open). Calendar matching is built
and shipped **off** (DEC-F018-27). Sequences S1 to S8 below follow the code.

**Proposal (G3).** Source: `specs/018-capture/plan.md`, ADR-F018-01 to ADR-F018-06, `architecture/change-requests.md`
(CR-F018-01 to CR-F018-07). Names as in `specs/018-capture/data-model.md` and `contracts/`. Every call that reaches
Outlook, SharePoint or Dataverse is made as the signed-in user; no service identity, stored token, subscription or
background read is used (Q2).

### 18.1 Context (delta)

```mermaid
flowchart LR
  user([Engager]) -->|Save to Hub| addin[Outlook add-in pane]
  user -->|browser or Teams tab| web[Web app: capture inbox, review, profile]
  addin -->|item reference + hub token| bff[Backend-for-frontend: capture doors]
  web -->|hub token| bff
  bff -->|CON-02 as user| mail[(SYS-002 Outlook mail)]
  bff -->|CON-03 1.1.0 as user| cal[(SYS-021 Outlook calendar)]
  bff -->|CON-05 as user| sp[(SYS-004 SharePoint)]
  bff -->|CON-08 as user| dv[(SYS-006 Dataverse)]
  bff -->|record.change, flow.failed| f008[F-008 audit and security events]
  teams[SYS-003 Teams client] -. hosts .-> web
  entra[SYS-001 Entra ID] -. sign-in, nested app auth .-> web
  entra -. sign-in .-> addin
  officejs[Microsoft office.js host] -. static script only .-> addin
```

New: the Outlook add-in pane (only if DEC-F018-13 is approved), the Teams app package, the capture doors, four
owner-only tables. No new backend system.

### 18.2 Containers and trust boundaries

```mermaid
flowchart TB
  subgraph device[User device]
    web[Web app: capture screens and session tick]
    pane[Outlook add-in page]
    tab[Teams tab: the same web app]
  end
  subgraph backend[Backend-for-frontend, one process]
    doors[Capture doors]
    domain[Capture domain: access, fit-to-column, matching, attachments]
    locks[In-memory locks: source, identity, run, attachment]
    f016[F-016 confirmed write]
    gateways[Outlook and documents gateways]
  end
  subgraph m365[Microsoft 365, as the signed-in user]
    dv[(Dataverse: capture item, four owner-only tables, interaction)]
    mail[(Outlook mail and calendar)]
    sp[(SharePoint)]
  end
  f008[F-008 audit and security events]
  web -->|HTTPS, hub token| doors
  pane -->|HTTPS, hub token, item reference| doors
  tab -->|HTTPS, hub token| doors
  doors --> domain
  domain --> locks
  domain --> f016
  domain --> gateways
  domain -->|CON-08| dv
  f016 -->|CON-08| dv
  gateways -->|CON-02, CON-03| mail
  gateways -->|CON-05| sp
  domain -->|ids and reasons only| f008
```

| Container | Trust boundary | What crosses it | Control |
|---|---|---|---|
| Browser (web app, `apps/web/src/features/capture/`) | TB-A user device ↔ backend | hub token; capture items, own counts, own rate; source shown, never kept | F-004 token checks; owner-only reads |
| Outlook add-in pane (`apps/outlook-add-in/`) | TB-B Outlook client ↔ backend | one item reference, hub token | `ReadItem` only; CSP allows the hub and office.js host only (DEC-F018-13) |
| Teams tab (SYS-003) | TB-C Teams client ↔ web app | address host values; token via nested app auth | no data sent to Teams; failed sign-in shows no data |
| Backend capture doors (`services/bff/src/api/capture-*doors.ts`, `capture/`) | TB-D backend ↔ connectors | user token per call | F-006 decisions; capture right; per-user run lock; identity lock |
| Records store (Dataverse / records mock) with **RS-21** | TB-E backend ↔ store | capture records, interactions, documents rows | owner-only for five tables (`x-owner-column: user`), service identity refused, RS-17 count excludes them |
| Outlook mail and calendar (CON-02, CON-03) | TB-F backend ↔ Microsoft 365 | `/me` reads only | delegated token; opt-in state; privacy skip |
| SharePoint (CON-05 through F-007's gateway) | TB-F | file content in transit only | folder by scope and level; label by CON-05 |
| F-008 | internal | events with ids only, no content | payload-free |
| Scenario engine (F-043) | test only | `user.action` as the named user | never deployed |

### 18.3 Data flows

| Flow | From → to | Data | Kept? |
|---|---|---|---|
| Save | add-in → backend → CON-02/CON-03 → Dataverse | reference; header, people, attachment list | item with references and people only (no body, no content) |
| Match | web tick → backend → CON-03 → Dataverse | ended events since the read point | items, rate records, read point |
| Review | web → backend → Dataverse; source via CON-02/CON-03 | item; live original | original not kept |
| Confirm | web → backend → Dataverse (one change set) | interaction, links, topics, item, rate, waiting refs | yes (records) |
| Store attachment | backend → CON-02 → CON-05 → Dataverse | file content in transit | file in SharePoint; document row; no content in the hub |
| Alerts | backend → F-008 | `flow.failed` with flow and reason | event only |

### 18.4 Text sequences (each with its failure path)

**S1 — Save an email from Outlook**

```text
User -> Add-in: Save to Hub (open email)
Add-in -> Entra (nested app auth): hub token for the user
Add-in -> Backend: POST /api/v1/capture/saves {sourceType: email, reference} (token, Idempotency-Key)
Backend: capture right (FR-040); captureAccessOf(user)
Backend -> CON-02: readSavedMessage(reference) as the user (/me)
Backend: per-user source lock (the same one matching takes)
Backend -> CON-08: own items for this source (user eq me)
Backend -> CON-08: create capture item (new; origin saved; people, fields, attachment keys, sharedIdentity) as the user
Backend -> F-008: audit + record.change (ids only)
Backend --> Add-in: 201 {outcome: created} -> "Saved to your capture inbox."

Failure paths:
Another user's or missing message -> CON-02 not_found -> 404 source_not_found (one body), no item
Already new / confirmed -> 200 already_saved / already_confirmed, nothing created
Mail throttled after retries -> 503 source_throttled, Retry-After -> "Your email was not saved yet. Try again in a minute."
Mail down, slow or bad data, or more than 250 attachments -> 503 source_unavailable, no item
Record store down -> 503, no item
No capture role or no team scope -> 403 capture, no read
```

**S2 — Save a meeting**

```text
Add-in -> Backend: POST /api/v1/capture/saves {sourceType: calendar-event, reference}
Backend -> CON-08: current opt-in decision (R1)
opted in:     Backend -> CON-03: readEvent(eventRef, opted_in) as the user
not opted in: refused before any calendar read (readChosenEvent is not built, DEC-F018-05)
Backend: not cancelled? ended? -> create item (calendar-event, sharedIdentity from iCalUId)
Backend --> Add-in: 201 created

Failure paths:
Private / confidential / personal or unreadable -> not_found -> 404 meeting_not_saved; nothing stored
Not ended -> 409 meeting_not_ended; cancelled -> 409 meeting_cancelled
Not opted in and DEC-F018-05 not approved -> 409 calendar_matching_off, no calendar read
Matching not switched on and DEC-F018-05 not approved -> 409 meeting_save_not_available, no calendar read
Item already new or confirmed (also from matching) -> 200 already_saved / already_confirmed
```

**S3 — Opt in and out (R1)**

```text
Web -> Backend: GET /api/v1/capture/calendar-matching
Matching not switched on (until DEC-F018-27 has a recorded yes): answer off; PUT on -> 409
  calendar_matching_not_available; nothing is read or written. Otherwise:
Backend -> CON-08: newest opt-in row not archived (user eq me; rows are hub-wide, DEC-F018-27)
  none -> create {decision: off, recordedBy: no_readable_record} -> answer off
  on, written under other access -> change set [row off access_changed; archive older rows] -> answer off
Web -> Backend: PUT {state: on}
Backend -> CON-08: change set [row on + access; archive older rows; read point {optIn, readUpTo: null}]; audit
Web -> Backend: PUT {state: off}
Backend -> CON-08: change set [row off + access; archive older rows; read point discarded]; audit

Failure paths:
Store down -> 503; the setting is unchanged and the screen says so; nothing is read
Access changed and changed back, with a request in between -> the "off" row wins -> no calendar read (TS-14)
```

**S4 — Matching run from the session tick**

```text
Web (sign-in, then every 10 min) -> Backend: POST /api/v1/capture/calendar-matching/runs (user's token)
Backend: matching not switched on -> answer off, no store or calendar read
Backend: per-user run lock (second request -> running)
Backend -> CON-08: current decision (R1); off -> answer off, no read
Backend -> CON-08: read point for the current opt-in
Backend -> CON-03: first, re-read own new matched items ended in last 7 days (<= 20); cancelled -> mark meeting_cancelled
loop windows <= 31 days from max(optIn, readUpTo) to now, <= 20 pages of 100
  Backend -> CON-03: listEvents(window, opted_in) as the user
  Backend: select ended, not cancelled, not declined by user, a non-declined external match the user may open
  for each selected event
    Backend: per-user source lock (the same one save takes)
    Backend -> CON-08: current decision again; off -> stop
    Backend -> CON-08: own item for this event? (any status) -> skip, adding its rate record if it has none
    Backend -> CON-08: create capture item (origin matched), then its rate record (two writes); audit + record.change
  end
end
Backend -> CON-08: read point readUpTo = end of the last window read in full (once, at the end of the run; If-Match)
Backend --> Web: 200 {state: ran | partly_read, offered}

Failure paths:
Calendar down / slow / throttled -> run stops; the failed run and the last full window are saved; retried next tick
3 failed runs in a row (counted on the read point) -> F-008 flow.failed (capture-matching, calendar_unavailable), once
Opt-out during the run -> no further item created, nothing more written
Record store down -> 503; items already made stay; one that missed its rate record gets it on a later run
```

**S5 — Open an item and "Already recorded"**

```text
Web -> Backend: POST /api/v1/capture/items/{id}/review
Backend -> CON-08: own item (user eq me); 404 if not own
Backend: match people over people the user may open (name on the day)
Backend -> CON-08: interactions where sharedIdentity = item's, as the user (F-006)
  found + links every matched person -> change set [item confirmed, pointer, values emptied; rate confirmed]; audit -> kind closed
  found, not every person -> alreadyRecorded needs_owner (owner name), canConfirm false
  not found (or not openable) -> ordinary review
Backend: access-log entry if restricted or ring-fenced; note text only with the column profile (logged)
Backend --> Web: 200 CaptureReview

Failure paths:
Access log down for a logged read -> 503 log_unavailable, nothing returned
Store down -> 503; the inbox stays as it was
```

**S6 — Confirm with attachments**

```text
Web -> Backend: POST /api/v1/capture/items/{id}/confirm (If-Match, Idempotency-Key, ConfirmRequest)
Backend (before the kept reply): own item; note item without profile -> 403 note_masked; F-006 create decision
Backend (once per key): item still new and If-Match current; F-016's hidden-links question (confirm is closed
  wherever F-016's is)
Backend: withIdentityLock(sharedIdentity, or the item's id)
  Backend: Already-recorded check again -> found -> 409 already_recorded, nothing saved
  Backend: source check (email: CON-02 read as the user; meeting: reference = item's own, no read; note: none)
  Backend: F-016 confirm rules
  Backend -> CON-08: change set [interaction confirmed; links; topics; item confirmed+emptied; rate; waiting refs
    that fit; one remainder row if some do not] (<= 60 writes)
end lock
Backend -> F-008: audit + record.change
under the user's attachment lock:
  while a remainder row has keys: change set [<= 59 waiting refs (ids from item id + key); remainder row keys removed]
  for at most 10 waiting refs: CON-02 readAttachment -> F-007 gateway storeDocument
  stored with label -> change set [create srih_document (id = hubDocumentId); associate; archive ref]
Backend --> Web: 201 {interactionId, attachments[state]}

Failure paths:
Rule not met -> 400 with F-016's words, nothing saved; edits kept on screen
Email gone -> 409 source_gone; mail down -> 503 source_unavailable; nothing saved
Store down or timeout after send -> 503 / outcome_unknown; change set all or nothing; item stays new
Attachment named that is not in the message, or a storable one not named -> 400 attachment_not_listed, nothing saved
Follow-up change set fails -> interaction saved; remainder row keeps the keys; the session retry writes them
Documents down -> interaction saved; attachment "Not stored yet" (owner only)
Label not applied -> "Stored, label not applied"; no document row; flow.failed alert at the first result
```

The interaction is created already confirmed inside the change set, so rule RS-05 (its people) must be judged at the
end of the set. The records mock does so; **[Confirm]** in the sandbox that the real store does the same.

**S7 — Waiting attachment retry**

```text
Web (tick) -> Backend: POST /api/v1/capture/waiting-attachments/retries
Backend -> CON-08: own due remainder rows -> write their missing refs (follow-up change sets, as S6)
Backend -> CON-08: own waiting refs due now (<= 10, oldest due first)
for each: Backend -> CON-08: interaction readable by the user?
          Backend -> CON-02: readAttachment as the user
          Backend -> F-007 gateway: storeDocument(same hubDocumentId; folder for scope and level now)
          stored with label -> document row + associate; archive ref
Backend --> Web: 200 {stored, stillWaiting, failed}

Failure paths:
Email deleted -> email_gone; the user is told on the interaction
Service unavailable, slow or throttling -> stays waiting; one alert at the 8th attempt, then hourly
Any other failure, 8th time -> retries_used_up; flow.failed alert (no content)
Interaction no longer openable -> interaction_closed; not stored; one alert
Reference no longer readable by its owner -> never read, never retried (known limit)
User signed out -> no request, so no attempt is used
```

**S8 — Teams tab sign-in**

```text
Teams -> Web: tab address ?host=teams&theme=...&page=home (F-010 R-09)
Web -> MSAL nested app authentication: hub token for the Teams user (no second sign-in)
Web -> Backend: GET /me (F-004); shell loads
Web -> Backend: GET /api/v1/capture/settings; session tick starts for a capture user

Failure paths:
Nested app auth fails, or identity down -> "We couldn't sign you in through Teams. Sign in to continue."
  with "Sign in", which asks Teams again with its own prompt; no record or count is shown
A tab that offers no single sign-on at all -> F-004's sign-in
```

### 18.5 Processing locations added by F-018

| Component | Region | In Australia? |
|---|---|---|
| Capture doors and domain | existing backend (F-011 Australian region when hosted) | Yes |
| Capture records (5 tables) | Dataverse, Australia geography | Yes |
| Stored attachments | SharePoint per catalogue | Yes |
| Outlook add-in page | served with the web app | Yes |
| office.js | Microsoft's script host [Confirm] | Not applicable: receives no hub data (DEC-F018-13) |
| Teams client | user's device | Not applicable: no data sent |

### 18.6 Rollback (F-018)

Revert the F-018 merge commits, then `npm run generate` to rebuild the earlier pack. The new columns are optional and the
tables are new, so nothing is migrated; F-016's write path returns to its door; CON-03 returns to 1.0.0. Packages under
`dist/` are build output, never deployed. A person removes any add-in, Teams app or app-registration change made in the
sandbox.

## 19. F-021 commitments and obligations (built; checked against the code at the implement stage, T089)

**Source**: `specs/021-commitments-and-obligations/plan.md`, ADR-F021-01 to ADR-F021-07, CR-F021-01 to CR-F021-10,
contracts `commitment-bff.openapi.yaml` (15 operations), `commitment-reminders.md` and `reminder-schedule.schema.json`.
**Status**: Built in simulated mode (the implement stage); sandbox checks are a person's (`specs/021-commitments-and-obligations/sandbox-handoff.md`).
Differences from the plan are marked "as built" below. The background reminder read (the second half of S7) depends on DEC-F021-01, decided as
option A, narrowed (a two-step read; `title` only for a `general` commitment). The owner lists the second CON-08
service use in the integration catalogue before G4.

### 19.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
                                                                                            ^
  Background service (commitment-reminders-check; after DEC-F021-01) --CON-08 listed read---+
        |
        +--> SupportAlertSink (UST support, when the reminder schedule is unreadable)
  F-032 (later) --> dueRemindersOn(day) --> Teams (SYS-003, CON-04) and mail (SYS-002, CON-02), hub users only
```

New for F-021:
- the commitment doors (5 read, 10 write);
- the shared rules package `packages/commitment-rules`;
- one new Dataverse table (`srih_commitmenthistory`) and four commitment columns;
- a proposed read-only service use for the reminder answer.

No new external system, and no direct call from the browser. F-021 sends nothing; Teams and mail are F-032's.

### 19.2 Containers (delta)

```text
Web app
  features/commitments/* (list with pinned "Overdue" and "Due soon", board, commitment page with highlights header,
                          form, close / cancel / owner / consulted-and-informed dialogs, removed list)
  shared/records/Board.tsx, PinnedGroups.tsx, WorkRecordHighlights.tsx   (new shared parts)
  Home: "Due soon" card (row due-soon), hero part "n commitments due this week" (CR-F021-05), tile check-commitments
        (as built: shared/records/home-hero-registry.ts, HomeHeroLine.tsx and use-due-soon-card.tsx; one summary read feeds both)
  Timeline: commitment entry display, "New commitment" quick action, "Add commitment" follow-up place (F-016 registries)
  Register pages: commitments list with Overdue marking and "Open commitments only", Commitments tab,
                  "Next steps" opens the tab (CR-F021-03, CR-F021-09)
  Navigation item my-commitments: built, title "Commitments" (CR-F021-04)
Backend-for-frontend
  api/commitment-doors.ts, commitment-write-doors.ts, commitment-link-doors.ts, commitment-removal-doors.ts,
    commitment-problems.ts, commitment-door-registry.ts (each door goes through commitment-door-logging.ts, as built:
    one payload-free line with the operation, outcome and request id)
    --> commitments/* (commitment-lists, commitment-page, commitment-status, commitment-links, commitment-removal,
                       commitment-summary, commitment-entry-kind, commitment-follow-up, commitment-write-input)
    --> packages/commitment-rules (canberra-date, due-state, board-column, reminder-schedule, due-reminders)
    --> F-006 access-reads / access-changes; access/may-own.ts (CR-F021-08) --> CON-08
Background service (after DEC-F021-01)
  jobs/commitment-reminders-check.ts --> adapters/commitment-reminder-reader.ts --> CON-08 (listed read)
    --> packages/commitment-rules/due-reminders.ts; SupportAlertSink
Connectors and mocks (CR-F021-01)
  CON-08: commitment status enum; dueDate and status required; removal, dueDateSetOn, closedBy, closedOn;
          restore for commitments; listRelated for consulted and informed; table srih_commitmenthistory
  records mock: + RS-22 (history rows create and read only), restore extended (RS-12), + RS-23 (the listed reminder read,
                after DEC-F021-01)
packages/access-model (CR-F021-02): removal conditions decide commitments; class business for the history table;
                validator for the setting commitment.reminders; ring-fencing registries name F-021
Settings row: commitment.reminders = {"offsetsDays":[-7,-1,0],"overdueEveryDays":7}
```

**Trust boundaries**:
- **B1** browser ↔ backend: user token; every door decides with F-006.
- **B2** backend ↔ CON-08 as the signed-in user: store row and column security; the mock applies its copy.
- **B3** (new, only after DEC-F021-01) background service ↔ CON-08 under the listed read-only service use.
  - It covers the listed columns, the informed relationship, one setting and the access facts of named users.
  - It is refused to user tokens.
  - RS-23 refuses every other column, table and write.

The reminder answer reaches F-032 inside the background service. F-032 later sends to Teams and mail, and re-decides
the recipients at delivery.

### 19.3 Data flows

1. **List and board**: user → B1 → `listCommitments` / `getCommitmentBoard`.
   - At most 1,000 commitments are read as the user (B2).
   - Due state, pinned groups, board columns, totals and the title match are worked out over returned rows only
     (`commitment-rules`).
   - The role filter reads links as the user for those ids, 100 a call.
2. **Commitment page**: the commitment, links, consulted, informed, history and source, read as the user.
   - Each list is filtered to records the viewer may open; counts are the lengths of the returned lists.
   - `madeTo` comes from `hasHiddenLinks`.
   - The history closure note is masked whenever the description is hidden.
3. **Writes**: F-006 decides, the change log is written, then CON-08 is called as the user. A status, owner or
   due-date change and its history row are one change set on the commitment's version.
4. **Home**: `getMyCommitmentsSummary`, as the user, gives the count for this week (Monday to Sunday, Canberra) and up
   to 5 overdue or due-soon rows.
5. **Timeline and register lists**: F-016's `getTimeline` calls the `commitment` kind, and F-014's linked list
   carries the stored status and the due date; both run as the user. As built, the register's reply has no `dueState`
   (F-014's contract allows no extra field), so the person and organisation screens work the overdue mark out from the
   status and due date with `packages/commitment-rules` on today's Canberra date.
6. **Reminder answer**:
   - The background check job reads under B3 and calls `dueRemindersOn(day)`.
   - Recipients are worked out per user with their current access.
   - For a commitment above general, a reminder carries only the reference and the link: no kind, no days, no title.
   - The job records counts only and sends nothing.
   - An unreadable schedule means no reminders and a support alert.

### 19.4 Text sequences (each with its failure path)

**S1 — Open the list (with pinned groups)**

```text
Web app -> Backend: GET /api/v1/commitments?status=open (token, X-Request-Id)
Backend -> F-006: decide view
Backend -> CON-08: list commitments (as the user; up to 10 pages, 1,000 rows; removed left out)
Backend: today = Canberra date of now; dueState, pinnedGroup per row (packages/commitment-rules)
Backend: with q, keep rows whose title holds every word; with role, list links (role, artefact in ids, 100 a call)
Backend -> CON-08: hub user names whereIn owners of the page shown
Backend: overdue (due asc), due soon (due asc), then the chosen sort; totals over returned rows
Backend --> Web app: 200 CommitmentPage (rows, total, groupTotals, complete)

Failure paths:
More than 1,000 commitments, or a role's link read cut off -> complete=false -> the screen says the list may be short
Store down / slow / bad data -> 503 unavailable -> "Something went wrong getting these records. Try again."
Store throttled after retries -> 429 throttled, Retry-After -> "The hub is busy right now..."
Filter names a hidden or unknown id -> 200 with no rows (never a different status)
dueFrom 2026-02-30 -> 400 bad_request field=dueFrom (bad_date)
```

**S2 — Open the board and move a card (two users at once)**

```text
Web app -> Backend: GET /api/v1/commitments/board
Backend -> F-006: decide view; read as S1 (every status)
Backend: boardColumn per row; 4 columns, first 25 rows each, total per column; cancelled on none
Backend --> Web app: 200 CommitmentBoard
User A ("Move to..." In progress) -> Backend: PUT /api/v1/commitments/{id}/status {in-progress}, If-Match v3, Idempotency-Key kA
User B (drag to Done; close dialog filled) -> Backend: PUT .../status {done, closureNote}, If-Match v3, Idempotency-Key kB
Backend -> F-006: decide edit (each caller); change log entry
Backend -> CON-08: applyChangeSet A [update status If-Match v3; create history row status open->in-progress]
CON-08 --> Backend: applied (v4)
Backend -> CON-08: applyChangeSet B [... If-Match v3 ...] --> 412; nothing of B written
Backend --> A: 200 CommitmentRecordView (an overdue card stays in Overdue with the "In progress" pill)
Backend --> B: 412 conflict -> "Someone changed this first. Nothing was changed." + the card in its current column

Failure paths:
Caller may not edit -> no move offered; a direct call -> 403 not_allowed, nothing changed
Move to Done without a note -> the dialog asks first; a direct call -> 400 closure_note_required
Status "overdue" sent -> 400 not_on_list field=status
Column holds more than 25 -> "Show all <n> in the table" -> S1 with column=<id>
Store failure -> 503 unavailable / outcome_unknown; the card returns to its column; input kept
```

**S3 — Open one commitment**

```text
Web app -> Backend: GET /api/v1/commitments/{id}
Backend -> F-006: decide view; read the commitment as the user (restricted: access-log entry first)
Backend -> CON-08: links of the commitment (as the user); persons on them (as the user); hasHiddenLinks
Backend -> CON-08: listRelated consulted, informed (as the user); internal persons as the user
Backend -> CON-08: history rows (child-of, as the user); source interaction (as the user)
Backend: madeTo = first visible external person by linkDate, "and n more" / hidden / none
Backend: mask closureNote and every history closureNote when description is hidden
Backend --> Web app: 200 CommitmentRecordView (counts = list lengths; actions from F-006)

Failure paths:
Hidden or missing -> 404 (one body) -> the hub's not-found page
Access-log entry not written for a restricted read -> 503 log_unavailable -> nothing shown
Source hidden, removed or missing -> source = null -> "None recorded." (the commitment still opens)
Store failure -> 503 / 429 as S1
```

**S4 — Create a commitment from an interaction**

```text
Interaction page -> Web app: "Add commitment" (follow-up place filled by F-021) -> form pre-linked (source + people with roles)
Web app -> Backend: POST /api/v1/commitments {title, madeBy, owner, dueDate, status, scope, sensitivity,
                     sourceInteraction, people[], consulted[], informed[]}, Idempotency-Key k
Backend -> F-006: decide create on the proposed facts (responsiblePerson = owner)
Backend: owner rule (mayOwnRecord with the named user's access); each name: internal person (as the user) + mayOpen
Backend -> CON-08: read each person and the source interaction as the user
Backend -> F-006: change log entry
Backend -> CON-08: applyChangeSet [create commitment (dueDateSetOn = today); create links; associate consulted and
                                    informed; create history rows]
Backend --> Web app: 201 CommitmentRecordView
Retry with k -> F-006 decides again -> kept reply; nothing created twice

Failure paths:
Role may not create (or an Engager naming another owner) -> 403 not_allowed -> plain message, nothing saved
Empty required field / title over 200 / madeBy off list / status not open or in-progress -> 400, field named
Owner cannot own -> 400 owner_cannot_own field=owner
Consulted or informed not a hub user, or may not open -> 400 name_not_allowed (one body; names the list, not the person)
Person or role hidden or unknown -> 400 record_not_found; wrong side -> wrong_side_role; retired -> retired_value
Source hidden or removed -> 400 source_not_openable
Body over 20,000 characters -> 413 payload_too_large
Store failure -> 503 unavailable / outcome_unknown; the form keeps the input; a change set is never half applied
```

**S5 — Close, cancel and reopen**

```text
Web app -> Backend: PUT /api/v1/commitments/{id}/status {done, closureNote}, If-Match v4, Idempotency-Key k
Backend -> F-006: decide edit; read the commitment as the user (not removed); change log entry
Backend -> CON-08: applyChangeSet [update status=done, closureNote, closedBy, closedOn If-Match v4;
                                    create history row status open->done with the note]
Backend --> Web app: 200 CommitmentRecordView (leaves the default list; board column Done)
Reopen: PUT .../status {open} -> [update status=open, closureNote, closedBy, closedOn emptied;
                                  create history row done->open]   (the earlier note stays in the done row)

Failure paths:
Done without a note -> 400 closure_note_required; Cancelled without a reason -> 400 cancel_reason_required
closureNote sent with open or in-progress -> 400 field=closureNote
Same status again -> 200, no change, no history row
Removed commitment -> 400 commitment_removed
Stale version -> 412 conflict; store failure -> 503, input kept
```

**S6 — Soft delete, archive and restore**

```text
Web app -> Backend: POST /api/v1/commitments/{id}/remove {removal: soft-deleted}, If-Match, Idempotency-Key
Backend -> F-006: decide delete with condition soft-delete (S&E Lead, in scope)  [archive: condition archive, Data Steward]
Backend -> F-006: change log entry
Backend -> CON-08: update state=archived, removal=soft-deleted (links, associations and history kept)
Backend --> Web app: 200 CommitmentRecordView (removal set); it leaves every list, board, count, Home card, timeline, reminder
Restore: POST .../restore -> F-006 delete with the condition of the removal kind -> CON-08 restoreRecord (RS-12, extended)

Failure paths:
Wrong right for the kind (an archive right asking for soft delete) -> 403 not_allowed (not offered on screen)
Already removed -> 400 already_removed; restore an active one -> 400 not_removed
DELETE /api/v1/commitments/{id} -> 403 not_allowed (never_deleted), logged; nothing changes
Store failure -> 503; nothing half applied
```

**S7 — Change the reminder schedule; work out the reminders due on a day**

```text
Hub administrator -> Backend: F-006 setting-change door, key commitment.reminders, value JSON, If-Match
Backend -> F-006: decide edit on the configuration row (hub administrator only); validator reminder-schedule.schema.json
Backend -> CON-08: update the setting (as the user) --> 200; the next answer uses it (no code release)

Background service (daily, after DEC-F021-01): commitment-reminders-check
Job -> CON-08 (listed read, B3): setting commitment.reminders
Job -> CON-08 (listed read, step 1): open, active commitments (listed columns, no title); informed relationship
Job -> CON-08 (listed read, step 2): title, for commitments whose sensitivity is general only
Job -> CON-08 (listed read): access facts of each owner and informed user
Job: dueRemindersOn(day): offsets and weekly overdue from D; nothing before dueDateSetOn; owner (+ informed if overdue);
     each recipient kept only if mayOpen with their current access; kind, days, title and dueDate only when sensitivity is general
Job: records counts in the run history; sends nothing (F-032 delivers later)

Failure paths:
Not a hub administrator -> 403 not_allowed; value breaks the schema -> 400 field=value; the earlier value is kept
Setting missing, not JSON or breaks the schema -> scheduleReadable=false, no reminder due, SupportAlertSink raised;
  no user sees an error
A recipient may no longer open the commitment -> left out, counted in notRemindedCount, never named
Sensitivity missing or unknown -> treated as restricted (reference, link and kind only)
Store down or throttled -> the run fails and is retried under F-012's job rules; no partial answer is used
Before DEC-F021-01: the job is not registered; the store refuses a service identity (dataverse-store-call.ts:10)
```

### 19.5 Processing locations added by F-021

None new:
- Commitment screens are part of the web app.
- The commitment doors and the rules package run in the backend-for-frontend.
- The check job runs in the background service.
- F-011 hosts all three.
- The history table is in SYS-006: Dataverse, in Australia per the catalogue.
- Locally, everything runs on loopback.

### 19.6 Rollback (F-021)

1. If F-032 has merged, revert its reminder reader first.
2. Revert the F-021 merge commits, which include CR-F021-01 to CR-F021-10.
3. Run `npm run generate` to rebuild pack 2.14.0.

No data migration is needed in simulated mode, because the history table holds only F-021 rows. A real store would
need the three regenerated statuses and the setting value set back.

### 18.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md` | plan stage | see G3 pack |
| `specs/018-capture/data-model.md` | plan stage | see G3 pack |
| `specs/018-capture/contracts/capture-bff.openapi.yaml` | 1.0.0 | see G3 pack |
| `specs/018-capture/contracts/capture-ports.md` | plan stage | see G3 pack |
| `specs/021-commitments-and-obligations/plan.md` | plan stage | see G3 pack |
| `specs/021-commitments-and-obligations/contracts/commitment-bff.openapi.yaml` | plan stage | see G3 pack |
| `specs/021-commitments-and-obligations/contracts/commitment-reminders.md` | plan stage | see G3 pack |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (CON-08 `acts_as`) | `1b2e5801a998` |

## 20. F-025 priority, relationship status and heat map (proposal, plan stage)

**Source**: `specs/025-priority-relationship-status-and/plan.md`, ADR-F025-01 to ADR-F025-03, CR-F025-01 to CR-F025-07,
contracts `relationship-bff.openapi.yaml` (13 operations) and `relationship-screens-ui.md`. **Status**: Proposal for
G3; simulated mode only.

### 20.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
```

New for F-025: the relationship doors (7 read, 6 write) and one F-006 rule. No new table, column, external system,
service identity or direct call from the browser. Power BI (SYS-008, CON-10) is **not** reached by F-025; the
dashboard's relationship status area is F-027's.

### 20.2 Containers (delta)

```text
Web app
  features/relationships/* (priority list, power-against-interest map + table twin, heat map + table twin,
                            needs-attention list, assessment form, relationship status pill, latest assessment,
                            assessment history, trend via F-013 TrendChart)
  features/relationships/use-needs-attention-row.tsx: Home "Needs your attention" row (F-051 registerHomeCard,
                            reason words by CR-F025-04)
  features/register/PersonRecordPage, OrganisationRecordPage, StakeholderCards, RegisterBadges: draw F-025's pill,
                            header fact, sections and list chip (CR-F025-03 part B)
  shared/components/status-tones.ts: + RELATIONSHIP_STATUS_TONES (CR-F025-06)
  navigation item "priority-map": built (CR-F025-05)
Backend-for-frontend
  api/relationship-doors.ts, relationship-write-doors.ts, relationship-settings-doors.ts, relationship-problems.ts,
  api/setting-change.ts (moved from F-023, CR-F025-07)
    --> relationships/* (latest-assessment, relationship-status, assessment-rules, relationship-settings, priority-order,
                         map-points, heat-map, needs-attention, relationship-reads)
    --> F-006 access-reads / access-changes --> CON-08
  api/register-doors.ts + register/stakeholder-cards.ts: relationship status chip and filter (CR-F025-03 part A)
packages/access-model: + create on srih_assessment only with owned-stakeholder-assessment; no edit or delete on
                       srih_assessment for any role (CR-F025-01)
Mocks
  records mock: + RS-24 (srih_assessments create and read only) (CR-F025-02; RS-22 and RS-23 are F-021)
Settings rows: relationships.priorityWeights (new), relationships.attentionStatuses (new), stale.days (existing, reused)
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides with F-006). **B2** backend ↔ CON-08 as
the signed-in user (store row and column security on the eight opinion columns; the mock applies its copy). No new
boundary. A caller without the column profile receives nothing derived from an assessment, decided in the backend
before any assessment is read.

### 20.3 Data flows

1. Page parts: stakeholder read as the user → its assessments (≤ 200) → latest, history, trend; non-holder: no
   assessment read, `assessmentAccess: false`.
2. Priority list and map: weights setting → people, organisations, assessments (each ≤ 1,000) read as the user →
   latest per stakeholder → integer weighted sum order, positions, points. No score leaves the backend.
3. Heat map: people, organisations, assessments read as the user → each person counted in their current organisation by
   relationship status; an organisation's own assessment not counted.
4. Needs attention and Home row: settings → stakeholders, contact links and confirmed interactions (F-014
   `lastContactOf`), assignments, and (holders only) assessments → reasons; owned first, then name.
5. Record: stakeholder and assignments read as the user → F-006 create (owner rule) + column-profile check → change log
   → create with a UUID v5 id.
6. Settings: written by the hub administrator only (F-006 configuration rights), each with `If-Match`.

### 20.4 Text sequences (each with its failure path)

**S1 — Open a person's page parts**

```text
Web app -> Backend: GET /api/v1/relationships/people/{id}/assessments (token, X-Request-Id)
Backend -> F-006: decide view; read the person as the user
Backend: hiddenFieldsOf(user, assessment) empty? (column profile)
Backend -> CON-08: list assessments where stakeholder = id (as the user; fields needed; <= 200, newest first)
Backend -> CON-08: assignments of the person (canRecord); hub user names of assessors
Backend -> F-006: one access-log entry (field names, record count)
Backend --> Web app: 200 StakeholderAssessmentsView -> pill "Owner-assessed: Cooling", sections, trend

Failure paths:
No column profile -> no assessment read -> assessmentAccess=false, maskedFields -> "Hidden" + M-06
Person hidden or missing -> 404 (one body)
No assessment -> relationshipStatus=not-assessed -> M-05 (+ action when canRecord)
Access log write fails -> 503 log_unavailable -> nothing shown
Store down / slow / bad data -> 503 unavailable; throttled -> 429 Retry-After
```

**S2 — Open the priority list (or the map)**

```text
Web app -> Backend: GET /api/v1/relationships/priority?owner=&role=&organisation=&relationshipStatus=
Backend -> F-006: decide view; column profile?
Backend -> CON-08: read setting relationships.priorityWeights (as the user)
Backend -> CON-08: list people, organisations, assessments (as the user; each <= 10 pages)
Backend -> CON-08: with role, contact links and interactions (F-014 peopleSeenInRole); with owner, assignments
Backend: latest per stakeholder; order by sum(weight x score) desc, then name, then id; positions; total
Backend -> F-006: one access-log entry
Backend --> Web app: 200 PriorityPage (rows without score)      [map: 200 PriorityMapView, points by power x interest]

Failure paths:
No column profile -> 200 assessmentAccess=false, no rows, no total -> M-07 (no assessment read)
Weights row missing or unreadable -> 200 settingsReady=false, no rows -> M-12
More than 1,000 rows in any table -> complete=false -> M-10
Filter names a hidden or unknown id -> 200 with no rows
Store failure -> 503 / 429 as S1
```

**S3 — Open the heat map and a cell**

```text
Web app -> Backend: GET /api/v1/relationships/heat-map?role=&owner=
Backend -> F-006: decide view; column profile?
Backend -> CON-08: people, organisations, assessments (as the user)
Backend: rows = organisations the user may open with >= 1 visible person; each person in their current organisation;
         5 cells per row (strong .. at-risk, not-assessed); an organisation's own assessment not counted
Backend --> Web app: 200 HeatMapView
Web app -> Backend: GET /api/v1/relationships/heat-map/cell?organisation=&column=  -> 200 PeoplePage (total = cell count)

Failure paths:
No column profile -> 200 assessmentAccess=false, no rows -> M-07
Cell's organisation hidden or unknown -> 200 empty page
Store failure -> 503 / 429
```

**S4 — Needs attention (and Home's row)**

```text
Web app -> Backend: GET /api/v1/relationships/needs-attention?pageSize=5   (Home row)  or ?pageSize=25 (full list)
Backend -> CON-08: read stale.days; (holder) read relationships.attentionStatuses
Backend -> CON-08: stakeholders; contact links + confirmed interactions (F-014 contactOf); assignments; (holder) assessments
Backend: no-contact reason when a last confirmed contact exists and Canberra days > stale.days;
         (holder) status reason when relationship status in attentionStatuses; owned first, then name, then id
Backend --> Web app: 200 NeedsAttentionPage -> Home row items with reason words (CR-F025-04)

Failure paths:
stale.days missing, or (holder) attentionStatuses missing -> settingsReady=false -> M-12 (Home: the row's empty state)
No column profile -> status never read; no-contact reason only
Store failure -> 503 / 429; Home row says nothing (F-051 rule)
```

**S5 — Record an assessment (a retry, and two owners at once)**

```text
Web app A -> Backend: POST /api/v1/relationships/people/{id}/assessments {status, scores, ...}, Idempotency-Key kA
Backend -> F-006: read the person as the user (404 if hidden); read its assignments as the user
Backend -> F-006: decide create on srih_assessment with stakeholderOwners (owned-stakeholder-assessment)
Backend: column profile? input checks (out_of_range, not_on_scale, required, too_long, not_settable)
Backend: id = UUID v5 (person, caller, kA); assessedBy = caller; assessedOn = now
Backend -> F-006: change log entry (before the store call)
Backend -> CON-08: create srih_assessment (callerId = id), scope and sensitivity from the person (child-of)
Backend --> Web app A: 201 StakeholderAssessmentsView
Retry of A with kA -> F-006 decides again -> kept reply; after a restart -> create meets the existing id -> read back -> 201 same
Owner B at the same moment (kB) -> a second assessment; latest = later assessedOn, then createdOn

Failure paths:
Not a current owner, a steward, ownership ended, or no column profile -> 403 assessment_not_allowed -> M-02, nothing saved
Invalid input -> 400 naming the field -> M-03, entries kept
Stakeholder archived -> 400 stakeholder_archived -> M-14
PATCH or DELETE of an assessment -> 403 assessments_are_kept -> M-04 (and RS-24 in the store)
Store times out after sending -> 503 outcome_unknown -> F-013's words; retry with kA gives the one assessment
Store down before sending -> 503 unavailable -> nothing written; entries kept
```

**S6 — Change a setting (hub administrator)**

```text
Web app (F-034 later; tests now) -> Backend: PUT /api/v1/relationships/settings/priority-weights {power,..}, If-Match v3
Backend (setting-change.ts): Idempotency-Key; If-Match (or "new"); F-006 decide edit on the configuration row
Backend: checks (0..10 each, at least one > 0, exactly four keys)
Backend -> F-006: change log entry
Backend -> CON-08: update setting relationships.priorityWeights (as the user)
Backend --> 200 RelationshipSettingsView; the next listPriority uses the new weights

Failure paths:
Not the hub administrator -> 403; setting unchanged
All zero, 11 or -1 -> 400 weights_invalid naming the key; earlier weights kept
Empty statuses -> statuses_invalid; days 0 -> days_invalid
Stale If-Match -> 412 conflict
Store failure -> 503; earlier setting kept
```

### 20.5 Processing locations added by F-025

None new. Relationship screens are part of the web app and the doors run in the backend-for-frontend (both hosted by
F-011). Assessments and settings are in SYS-006 (Dataverse, Australia per the catalogue). Locally everything runs on
loopback.

### 20.6 Rollback (F-025)

Revert the F-025 merge commits (CR-F025-01 to CR-F025-07 with them); run `npm run generate` to rebuild the pack version
that preceded F-025's. No migration: no table or column was added; saved assessments stay as ordinary rows; the two new
setting rows are read by nothing. A person decides first whether F-006's earlier rights on assessments (edit and delete
allowed for some roles) are acceptable again. Revert later readers (F-027, F-030, F-034) first if merged.

### 20.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/025-priority-relationship-status-and/spec.md` | G2-approved | `917e7f28ce77` |
| `specs/025-priority-relationship-status-and/plan.md` | plan stage | see G3 pack |
| `specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml` | 1.0.0 | see G3 pack |

### 20.8 As built (T094, implement stage)

**Status**: built in simulated mode; each sequence in 19.4 matches a passing system test.

| Sequence | Passing test (**Observed**) |
|---|---|
| S1 open a person's page parts | `tests/system/relationship-page-reads.test.ts`, `tests/e2e/relationship-page.spec.ts` |
| S2 priority list and map | `tests/system/relationship-priority.test.ts`, `relationship-map.test.ts`, `tests/e2e/relationship-priority.spec.ts` |
| S3 heat map and a cell | `tests/system/relationship-heat-map.test.ts`, `tests/e2e/relationship-heat-map.spec.ts` |
| S4 needs attention and Home's row | `tests/system/relationship-needs-attention.test.ts`, `relationship-home-log.test.ts`, `tests/e2e/relationship-needs-attention.spec.ts` |
| S5 record an assessment (retry, two owners) | `tests/system/relationship-record.test.ts`, `relationship-retry.test.ts`, `relationship-refusals.test.ts` |
| S6 change a setting | `tests/system/relationship-settings.test.ts` |
| Failure paths of every sequence | `tests/system/relationship-faults.test.ts` (13 operations under five fault modes) |

Differences from the plan-stage text:
- **Opinion-read log:** the doors write one F-006 access-log entry per request that returns opinion fields, built in `services/bff/src/relationships/opinion-read-log.ts` (the table of field names and counts is in that file and in `implementation-notes.md`); a failed log write answers 503 `log_unavailable`.
- **Store calls:** `listNeedsAttention` reads every stakeholder's contact links and interactions through F-014's `contactOf`; it makes 100 or more store calls in the Local pack against the plan's budget of 62, and Home with its row and the needs-attention page load in about 4 to 9 seconds. Not changed here: a person decides (see `implementation-notes.md`, T090).
- **Heat map colour:** a cell with people takes its column's status-pill class; an empty cell and the "Not assessed" column are the plain card colour.

## 21. F-026 accountability view (built; checked against the code at the implement stage, T062)

**Source**: `specs/026-accountability-view/plan.md`, ADR-F026-01 to ADR-F026-03, CR-F026-01 to CR-F026-05, contracts
`accountability-bff.openapi.yaml` (3 read operations), `accountability-screens-ui.md` and
`accountability-answer-key.schema.json`. **Status**: Built in simulated mode (the implement stage); sandbox checks are a
person's (`specs/026-accountability-view/sandbox-handoff.md`). Differences from the plan are marked "as built" below;
each is a numbered decision in `specs/026-accountability-view/implementation-notes.md`.

### 21.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user, read only--> SYS-006 Dataverse (records mock)
```

New for F-026:
- three read doors that list issues, commitments and risks together;
- the `accountability/` domain module in the backend;
- the Accountability screens (list, board, board's table).

No new external system, table, connector operation, mock rule, service identity or direct call. F-026 sends nothing
and writes nothing. As built, one records-mock fix: in duplicate mode a page keeps the row at its edge (decision 1).

### 21.2 Containers (delta)

```text
Web app
  features/accountability/* (list grouped by owner, board, board's table, filter bar)
    uses shared/records/Board.tsx (no drag, no move menu), PinnedGroups.tsx (showCount=false, CR-F026-01),
         ViewToggle, ListPager; theme components; F-014 searchStakeholders and role list for the pickers
    (as built: the shared ViewToggle is the list and board switch; Board takes two optional props, headingOf and emptyOf;
     a card draws the shared KindLabel inside the board's own frame; owner and role use FilterSelect, the stakeholder
     picker is F-023's RecordSearch; accountability-session-provider.tsx loads the page lazily)
  Navigation item accountability: built (CR-F026-02)
Backend-for-frontend
  api/accountability-doors.ts, accountability-door-call.ts, accountability-door-registry.ts, accountability-query.ts
    (route kind accountability-read, GET only, CR-F026-03)
    --> accountability/* (accountability-rules, issue-state, accountability-filters, accountability-reads,
                          accountability-order, accountability-board, owner-choices)
    --> packages/commitment-rules (F-021: canberraDateOf, isOpenStatus, dueState, boardColumn)
    --> F-014 rollUpOf, hubUserNamesOf; F-023 withRole
    --> F-006 read sequence --> CON-08
Connectors: unchanged. Mocks: no new mock or rule (as built: the records mock's duplicate fault fix, faults.ts)
Registries (CR-F026-04): probe door ids accountability-list, -board, -owners; ring-fence surfaces; served contract
Pack generator (CR-F026-05): accountability-layout, -answer-key (first), -items; pack 2.17.0
```

**Trust boundaries** (no new one):
- **B1** browser ↔ backend: user token; every door decides with F-006 (role step `view` on the business class).
- **B2** backend ↔ CON-08 as the signed-in user: store row and column security; the mock applies its copy.

### 21.3 Data flows

1. **List and board**: user → B1 → `listAccountabilityItems` / `getAccountabilityBoard`.
   - Up to 1,000 rows each of issues, commitments and risks are read as the user (B2); removed rows are left out.
   - Each row is checked again with F-006 `view`.
   - Open, due state and column are worked out per row (`accountability-rules.ts`, F-021's rules for commitments).
   - Filters, order, owner groups, columns and totals are worked out over returned rows only.
2. **Stakeholder filter**: the person or organisation is read as the user; links of that person (or of the
   organisation's roll-up people, F-014) are read as the user; the three tables are then read by id.
3. **Role filter**: links in that role for the matching items, read as the user (F-023 `withRole`).
4. **Owner choices**: the owners of the visible items, named from internal person records.
5. **Logged reads**: F-006 writes an access-log entry per row returned that is restricted or in a ring-fenced scope,
   also rows off the page shown, and fails closed (as built, the answer key lists both kinds: decision 18).

### 21.4 Text sequences (each with its failure path)

**A1 — Open the list for a stakeholder (person)**

```text
Web app -> Backend: GET /api/v1/accountability?stakeholder={S1}&stakeholderKind=person (token, X-Request-Id)
Backend -> F-006: role step view (business)
Backend -> CON-08: read person S1 (as the user)                       -- hidden or missing -> filter dropped
Backend -> CON-08: links where person = S1 (as the user, up to 10 pages) -> artefact ids
                  (as built: read with F-021's CR-F021-12, so a link costs no interaction read; decision 6)
Backend -> CON-08: issue / commitment / risk whereIn id (as the user, 100 a call); restricted and ring-fenced rows logged
Backend: second view check per row; drop removed; today = Canberra date; open, dueState, boardColumn per row
Backend: status all-open; order by owner name, then overdue, due soon, due date, title
Backend -> CON-08: internal persons whereIn owners (names)
Backend --> Web app: 200 AccountabilityPage (rows, total, complete, droppedFilters 0, appliedFilters)

Failure paths:
S1 hidden or unknown -> filter dropped, droppedFilters=1 -> "One filter could not be applied, so it was left out."
stakeholder without stakeholderKind -> 400 bad_request field=stakeholderKind
Role without business view (hub administrator) -> 403 not_allowed -> the shell's refusal page
Store down / slow / bad data -> 503 unavailable -> "Something went wrong getting these records. Try again."
Store throttled after retries -> 429 throttled, Retry-After -> "The hub is busy right now..."
Access log not written for a restricted row -> 503 log_unavailable -> no rows shown
More than 1,000 rows in a table -> complete=false -> "This list may not show everything..."
Nothing visible matches -> 200 with no rows, total 0 -> one-sentence empty state, "Clear filters"
```

**A2 — Open the board, then "Show all" for a column**

```text
Web app -> Backend: GET /api/v1/accountability/board?status=all-open
Backend -> F-006: role step; read the three tables as A1 (no stakeholder: up to 10 pages each)
Backend: boardColumn per row (commitment: F-021 boardColumn, done shown as closed; cancelled on none)
Backend: 4 columns open, in-progress, overdue, closed; first 25 each in board order; total per column; closed empty under all-open
Backend --> Web app: 200 AccountabilityBoard
User: "Show all 31 in the table" (Open) -> GET /api/v1/accountability?arrange=column&column=open&status=all-open&pageSize=25
     (the board's status is sent; under any status other than all-open both apply, so the rows opened equal the n shown)
Backend --> Web app: 200 AccountabilityPage (board order, column open only)

Failure paths:
column without arrange=column -> 400 bad_request field=column
Store failure -> 503 / 429 as A1
User tries to drag a card -> no drag handle, nothing happens (no request)
```

**A3 — A move or change sent to the view**

```text
Client -> Backend: PUT /api/v1/accountability/board (or POST, PATCH, DELETE under /api/v1/accountability)
Backend router: accountabilityRouteOf -> undefined (GET only)
Backend --> Client: 404 not_found; no store call, nothing changed

Failure path: none can change a record; a status change is made on the commitment or risk page (F-021, F-023)
```

**A4 — Organisation filter with a role**

```text
Web app -> Backend: GET /api/v1/accountability?stakeholder={org}&stakeholderKind=organisation&role={Regulator}
Backend -> CON-08: read the organisation (as the user)
Backend -> F-014 rollUpOf: units under it (hierarchy query) and their people (as the user; at most 300)
Backend -> CON-08: links whereIn person (100 a call) -> artefact ids; three tables whereIn id
Backend -> CON-08: links where role = Regulator and artefact in the matching ids (100 a call)  [F-023 withRole]
Backend: each item once; order; totals
Backend --> Web app: 200 AccountabilityPage

Failure paths:
Organisation hidden or unknown -> filter dropped (droppedFilters=1); role still applied
Role id not a role -> dropped (droppedFilters counts it; as built, the role row is read once to tell: decision 5)
Hierarchy query not available (outside simulated mode) -> 503 unavailable (OI-F026-04)
Roll-up past 300 people or a link read cut off -> complete=false
```

### 21.5 Processing locations added by F-026

None new. The screens are part of the web app; the doors and the `accountability/` module run in the
backend-for-frontend; F-011 hosts both. Items stay in SYS-006 (Dataverse, in Australia per the catalogue). Locally,
everything runs on loopback.

### 21.6 Rollback (F-026)

1. Revert the F-026 merge commits, which include CR-F026-01 to CR-F026-05.
2. Run `npm run generate` to rebuild the pack version that preceded F-026's (2.17.0) and its seeds.

No data migration: nothing is stored.

### 21.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `specs/026-accountability-view/plan.md` | plan stage | see G3 pack |
| `specs/026-accountability-view/contracts/accountability-bff.openapi.yaml` | 1.0.0 | see G3 pack |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (CON-08 `acts_as`) | `14193be7f1d5` |

## 22. F-024 documents and correspondence (proposed at plan stage; G3)

**Source**: `specs/024-documents-and-correspondence/plan.md`, ADR-F024-01 to ADR-F024-07, CR-F024-01 to CR-F024-06,
contracts `document-bff.openapi.yaml` (15 operations), `document-settings.schema.json`, `document-screens-ui.md`.
**Status**: Built in simulated mode (implement stage, 10 Dec 2026). Section 22.7 lists where the code differs from the text
below, and who decided each; where they differ, 22.7 wins.

### 22.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
        |                                          |
        |                                          +--CON-05 as the user--> SYS-004 SharePoint (documents mock)
        |                                                                       |
        |                                                                       +--CON-12 inside the store step, as the user
        |                                                                          --> SYS-010 Purview labels (labels mock)
        +--"Edit in Microsoft 365": top-level navigation, the user's own SharePoint sign-in --> SYS-004 (sandbox and live only)
```

New for F-024:
- the document doors (5 read, 10 write) and the document screens (Documents tab, document page, upload form, dialogs);
- seven Document columns and two new Dataverse tables (`srih_documentlink`, `srih_documenthistory`), and a topics
  association (CR-F024-01);
- the retention label in F-007's store step and a `relabelDocument` operation (CR-F024-03);
- the parent-change cascade selects documents by their parent (CR-F024-02 A).

No new external system and no direct call: "Edit in Microsoft 365" is a navigation (ADR-F024-07). F-024 sends nothing
outside the hub.

### 22.2 Containers (delta)

```text
Web app
  features/documents/* (DocumentsTab, DocumentPage with WorkRecordHighlights, UploadForm, ChangeDetailsDialog,
                        LinkDialogs, HandOverDialog, RemovalDialog, DocumentLabels; document-client, document-messages,
                        document-registrations)
  Page /documents/{driveId}/{itemId} (registerFeaturePage "documents"; the address F-019 already writes)
  Documents tab: person and organisation tabs; interaction, commitment and risk "documents" slot; quick link through
                 onDocuments (CR-F024-04)
Backend-for-frontend
  api/document-doors.ts (tab, page, history, content, settings read), document-write-doors.ts (upload, change, hand
    over, removal, label retry), document-link-doors.ts (record and person links), document-settings-doors.ts,
    document-problems.ts
    --> documents/* (upload-id, upload-checks, document-settings, record-documents, document-page, document-links,
                     document-history, responsible-person, document-kinds, content-reply)
    --> documents/documents-gateway.ts (F-007, extended with relabel) --> CON-05 --> CON-12
    --> F-006 access-reads / access-changes / logged read --> CON-08
Connectors and mocks
  CON-08 + records mock (CR-F024-01): Document columns; srih_documentlink; srih_documenthistory; documentTopics;
           RS-25 (parent fixed), RS-26 (link at the same scope and level), RS-27 (history create and read only);
           RS-14 cascade selection by parentRecord (CR-F024-02 A)
  CON-05 (CR-F024-03): retentionLabelName in storeDocument; relabelDocument; any type code; port 1.1.0
packages/access-model (CR-F024-02 B, C): class business for the two tables; DOCUMENT_SURFACES; probe door ids
Settings rows: documents.types, documents.allowedFileTypes, documents.retentionMapping (topics: F-014 reference list)
```

**Trust boundaries**:
- **B1** browser ↔ backend: user token; every door decides with F-006; file bytes up to 4 MB in a body of at most
  5,600,000 characters; content sent back with CSP `sandbox` and `nosniff`.
- **B2** backend ↔ CON-08 as the signed-in user.
- **B3** backend ↔ CON-05 as the signed-in user (folder permissions per scope and level, NFR-SEC-A10).
- **B4** CON-05 ↔ CON-12 as the signed-in user, inside the store and relabel steps only (F-007 D1).
- **B5** browser ↔ SharePoint for "Edit in Microsoft 365": the user's own sign-in; the hub is not on this path.

### 22.3 Data flows

1. **Documents tab**: the record is read as the user, then documents by parent, by record link and by person link
   (an organisation adds its roll-up), then the documents by `whereIn` (≤ 500). Held moves are left out. Filters,
   order and counts are worked out over the returned rows.
2. **Document page**: the document is read by drive and item id as the user. A held move answers `moving` only.
   Links, people, roles and names are read as the user; hidden ones are not shown or counted. `editAddress` is set only
   after F-006 `edit` on an Office file, and only when the stored `url` is `https` on the tenant's SharePoint host
   (else `null`); the link opens with `rel="noopener noreferrer"` (T-35).
3. **Upload**: size and required-field limits, settings read (`no_document_settings` first), type, topics and extension
   checks (with a fixed deny-list of script and markup types), parent as the user, F-006 `create`, retention mapping,
   UUID v5 id (a repeat is `already_stored`; a removed match is refused), CON-05 store (both labels through CON-12), then
   one change set (record, topics, history, interaction association). No malware scanning in the hub (DEC-F024-07).
4. **Open and Download**: document as the user, restricted read logged, CON-05 download as the user, bytes sent and
   nothing kept.
5. **Links and changes**: F-006 `edit` on the document, target read as the user at the same scope and level, then a
   change set with its history row.
6. **Settings**: hub administrator only; the value is validated; the row applies to the next upload or tag.

### 22.4 Text sequences (each with its failure path)

**S1 — Upload a document to a record**

```text
Web app -> Backend: POST /api/v1/documents {parentTable, parentId, title, documentType, documentDate, topics, fileName, content}
                    (token, X-Request-Id, Idempotency-Key)
Backend: body ≤ 5,600,000 chars; content 1..4,194,304 bytes; fileName rule; title, type, date present
Backend -> CON-08: read the three settings (as the user)          [no rows -> 400 no_document_settings; nothing else checked]
Backend: extension active (and never on the deny-list); type and topics active
Backend -> CON-08: read the parent (as the user)
Backend -> F-006: decide create (the parent's scope and level; responsiblePerson = caller)
Backend: retention label for the parent kind; hubDocumentId = UUIDv5(user|parent|title|sha256)  [not type, date, topics]
Backend -> CON-08: read Document hubDocumentId (as the user)
                   [active and allowed -> 201 already_stored, stored values returned, new type/date/topics not applied]
                   [soft-deleted or archived -> 400 document_removed (M-27); not brought back]
                   [same file, second parent -> different id -> a new upload]
Backend -> CON-05: storeDocument (as the user; folder of the parent's scope and level; retentionLabelName)
CON-05 -> SYS-004: upload {hubDocumentId}--{fileName} (conflictBehavior=fail; same bytes = success)
CON-05 -> CON-12: applyLabels {sensitivity label of the level, retention label} (as the user)
Backend -> CON-08: change set {create Document, documentTopics, history uploaded, interaction association if any}
Backend --> Web app: 201 UploadResult {outcome stored | stored_label_not_applied | already_stored, document}
                     [already_stored: the stored values are returned and nothing new is applied (M-26)]

Failure paths:
Limits broken -> 400 (file_empty, file_too_large "4 MB", file_name_refused, required_missing) before any store call;
                 after the settings read: file_type_not_allowed, not_on_list, retired_value; nothing stored
Body over 5,600,000 characters -> 413 payload_too_large; read no further
Same file already stored and then archived or soft-deleted -> 400 document_removed (M-27); nothing stored, not brought back
Parent hidden or missing -> 404 one body; Approver or Executive -> 403, logged
No retention mapping for the kind -> 400 no_retention_label (M-10); no settings -> 400 no_document_settings; nothing stored
Documents mock down / slow 10 s / 429 / bad data -> 503 store_unavailable (M-23); nothing saved, queued or kept (Q6)
Labels mock down or monthly cap reached -> file stored; 201 stored_label_not_applied (M-02); "Label not applied"
Records mock fails after the store -> 503 record_not_saved (M-24); listed nowhere; the same upload again -> 1 file, 1 record
Same upload twice (same or new Idempotency-Key, or after a restart) -> one file, one record (UUID v5)
```

**S2 — Open a record's Documents tab with a role filter**

```text
Web app -> Backend: GET /api/v1/record-documents/person/{id}?role={roleId}
Backend -> CON-08: read the person (as the user)
Backend -> CON-08: documents where parentRecord = id; active documentlinks where linkedRecord = id;
                   active links where person = id and the artefact is a document
Backend -> CON-08: documents whereIn ids (100 a call, ≤ 500, topics expanded); held moves whereIn ids
Backend -> CON-08: person links whereIn artefact = visible ids with role = roleId (as the user)
Backend: filter, order (date desc, title, id), total and filterValues over returned rows
Backend --> Web app: 200 RecordDocumentsPage

Failure paths:
Person hidden or missing -> 404 one body
More than 500 documents, or a link read cut off -> complete=false -> "Showing the first 500 documents…"
Store down / slow / bad data -> 503 unavailable -> F-013's words; throttled -> 429 with Retry-After
A role, type or topic the user's rows never hold -> 200 with no rows
```

**S3 — Open the document page, then open the file**

```text
Web app -> Backend: GET /api/v1/documents/{driveId}/{itemId}
Backend -> CON-08: Document where driveId, driveItemId (as the user); held move for it
Backend -> CON-08: parent, record links, linked records whereIn per kind, person links, people, roles, names (as the user)
Backend -> F-006: decide edit (actions, editAddress); log the read if restricted
Backend: editAddress = stored url only if https and on the tenant's SharePoint host, else null (T-35)
Backend --> Web app: 200 DocumentPageView (4 highlights, sections, actions, editAddress or null)
Web app -> Backend: GET /api/v1/documents/{driveId}/{itemId}/content?disposition=inline
Backend -> CON-08: Document (as the user); Backend -> F-006 access log: restricted read (user, time, document)
Backend -> CON-05: downloadDocument (as the user)
Backend --> Web app: 200 bytes (CSP sandbox, nosniff, no-store, Content-Disposition)

Failure paths:
Hidden, missing or unknown address -> 404 one body (incoming links too)
Held move -> 200 {id, state: moving} -> M-19 only; content -> 400 document_moving
Access log down -> 503 log_unavailable, 0 bytes
File no longer in the store -> 404 field=file -> M-22 "This file can't be found…"; the page is unchanged
Documents mock down / slow / 429 / bad data on content -> 503 or 429; nothing kept
```

**S4 — Link a document to a further record**

```text
Web app -> Backend: POST /api/v1/documents/{d}/{i}/record-links {table: commitment, recordId} (Idempotency-Key)
Backend -> CON-08: Document (as the user); F-006 decide edit on it
Backend -> CON-08: the commitment (as the user)
Backend: same scope and same sensitivity as the document? not already linked? not the parent?
Backend -> CON-08: change set {create srih_documentlink, history linked}
Backend --> Web app: 201 DocumentPageView

Failure paths:
Commitment hidden or missing -> 400 record_not_found (M-12, the same words for both)
Other scope or level -> 400 different_access_level (M-13; never "scope"); the store copy RS-26 refuses it too
The parent or an existing link -> 400 already_linked; table person -> 400 (people are linked with a role)
Not allowed to edit -> 403, logged; stale version on an end -> 412; store down -> 503, nothing changed
```

**S5 — The parent's sensitivity changes (F-006 cascade; F-007 move)**

```text
Data steward -> Backend: F-006 scope-change door on the parent (existing)
Records mock RS-14: documents to move = srih_documents with parentRecord = the parent (CR-F024-02 A); held moves written
Later, F-006 and F-007 move: CON-05 moveDocument as the user; the label follows the new level
Web app -> Backend: GET /api/v1/documents/{d}/{i} during the move -> 200 {id, state: moving} (M-19)
After the move: GET -> the new sensitivity and labels; the document is back in lists

Failure paths:
A linked person's or further record's scope changes -> no held move for the document; its folder unchanged
Move incomplete -> F-007's IncompleteMove held by F-006; the page keeps saying "being moved"; nothing from the old folder
```

**S6 — The hub administrator changes a setting**

```text
Admin -> Backend: PUT /api/v1/document-settings/documents.types {value} (If-Match: version or new)
Backend -> F-006: decide create or edit on the setting row (configuration: hub administrator only)
Backend: validate against document-settings.schema.json; codes never removed; labels on F-008's list
Backend -> CON-08: create or update the row (as the user, logged)
Backend --> Admin: 200 DocumentSettingsView; the next upload or tag uses it

Failure paths:
Any other user -> 403, logged; the row unchanged
Invalid value -> 400 setting_invalid (M-21); stale If-Match -> 412
Store down -> 503, nothing changed
```

### 22.5 Processing locations added by F-024

| Component | Data classes | Location |
|---|---|---|
| Document screens and doors | general, general-personal; file bytes in memory only during a call | loopback; hosted by F-011 in Australia |
| SYS-004 via CON-05; SYS-010 via CON-12; SYS-006 via CON-08 | as the catalogue | the client's tenant and environment (REG-002) |

### 22.6 Rollback (F-024)

1. Revert the F-024 merge commits, with CR-F024-01 to CR-F024-06.
2. Run `npm run generate` to rebuild the pack version before F-024's.
3. No data migration in simulated mode: the new columns and tables hold only F-024 rows; F-018 attachments return to
   the sensitivity label only.

### 22.7 As built (implement stage, 10 Dec 2026)

**Source**: `specs/024-documents-and-correspondence/implementation-notes.md` (Decisions, Progress) and `evidence/defects.md`.
Where the code differs from 22.1 to 22.6, this list wins. Each line names who decided.

| # | What is built | Differs from | Decided by |
|---|---|---|---|
| 1 | Held moves are **not read**: no record-store route lists them (RS-16). The tab and the page rely on RS-16, which hides a document in a held move from anyone who cannot see both its old and new level. `state: moving` (M-19) is not answered by the backend; the web app still shows M-19 when a page reply carries it. | 22.3 flows 1 and 2; S2 "held moves whereIn ids"; S3 "held move for it"; S5 | Owner, 10 Dec (interim kept for the pilot; post-pilot change request on F-005 and F-006); T090 left open |
| 2 | The three document settings come from the settings read every request already makes (`readDocumentSettings` over `readSettingText`), not from a second `whereIn` read. | S1 "read the three settings"; NFR-PERF-02 budget line | Builder (T091, to stay inside the budget) |
| 3 | Store calls are counted as the approved verification plan counts `openDocumentContent`: one change set is one call, and access-log writes are counted on their own line. `uploadDocument` makes 8 store calls and 2 log writes (budget 9). | — (counting rule only; no budget changed) | Coordinator under DLG-001 (T091, T031) |
| 4 | Soft delete (S&E Lead) and archive (Data Steward) are told apart by F-024's own `mayRemoveDocument` (`documents/removal-rights.ts`) after F-006's decision; F-006 is unchanged. | — (where the rule lives) | Builder (T008, T014); a person may move it into F-006 at G5 |
| 5 | Capture (F-018) paces its label calls: on a `throttled` label reply it waits 1 s and stores once more under the same id. The label connector limit is unchanged. | — (new behaviour in F-018's capture) | Coordinator under DLG-001 (T048) |
| 6 | "Link a document" (UI-05 B) finds the document through the record it is stored with (kind, record search, then that record's documents). There is no document search door. | UI-05 B "choose a document" | Coordinator under DLG-001 (follow-up for the code gate) |
| 7 | In simulated mode `editAddress` is null for every user (the pack's stored host is `simulated.invalid`), so "Edit in Microsoft 365" is hidden. The real link is proven in sandbox by a person (`sandbox-handoff.md`). | — | Coordinator under DLG-001 (T083, T084) |
| 8 | The document page header holds Open, Download and "Edit in Microsoft 365"; the changes (Change details, Link a record, Link a person, Hand over, Soft delete or Archive) sit in an action bar under it, as UI-02 says. "Try the label again" is in the Labels section. | — (matches UI-02) | Builder (T098 picture review) |
| 9 | The records mock rules RS-25 (parent fixed), RS-26 (link at the same level) and RS-27 (history create and read only). They were RS-24 to RS-26 on this branch; on the base F-025 took RS-24, so at the base merge they moved to the next free ids. This section was 20 on this branch; F-025 (20) and F-026 (21) merged first, so it is 22. | 22.2 CON-08 line | Coordinator (base merge) |

Built files (as in 22.2, plus): `services/bff/src/api/document-door-call.ts`, `document-write-call.ts`,
`document-door-registry.ts`; `services/bff/src/documents/document-address.ts`, `document-change.ts`, `edit-address.ts`,
`label-pacing.ts`, `removal-rights.ts`, `responsible-person.ts`, `documents-gateway.ts`.

### 22.8 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/024-documents-and-correspondence/spec.md` | plan stage (SCH-01 to SCH-03) | `db7bce26723d` |
| `specs/024-documents-and-correspondence/plan.md` | plan stage | see G3 pack |
| `specs/024-documents-and-correspondence/contracts/document-bff.openapi.yaml` | 1.0.0 | see G3 pack |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |

## 23. F-027 dashboards and role-based reporting (proposal, plan stage)

**Proposal (G3).** Source: `specs/027-dashboards-and-role-based/plan.md`, ADR-F027-01 to ADR-F027-05,
`architecture/change-requests.md` (CR-F027-01 to CR-F027-08). Names as in `specs/027-dashboards-and-role-based/data-model.md`
and `contracts/`. Every call to the reporting service (SYS-008) is made **as the signed-in viewer** through CON-10; every
name, "Me" and restricted-count read is a store read as the viewer through CON-08. The browser never contacts the
reporting service: the hub draws every view from the viewer's rows, in every mode (ADR-F027-01; no direct call,
NFR-INT-06). Only `general` columns go to or come from SYS-008 (FR-012, DEC-F027-05).

### 23.1 Context (delta)

```mermaid
flowchart LR
  viewer([Viewer: executive, S&E lead, engager, relationship owner, approver, data steward]) -->|browser| web[Web app: Dashboards, personal views]
  board([Board report reader]) -. receives the board pack from a person; never signs in .- viewer
  web -->|hub token| bff[Backend-for-frontend: reports module]
  bff -->|CON-10 as the viewer| pbi[(SYS-008 Power BI - sandbox, by a person)]
  bff -->|CON-10 as the viewer, simulated| mock[(Reports mock, 127.0.0.1:3449)]
  bff -->|CON-08 as the viewer| dv[(SYS-006 Dataverse: names, Me ids, restricted count, personal views)]
  bff -->|F-006 access log, F-008 outbox, create-only writer| siem[(SYS-011 security monitoring)]
  entra[SYS-001 Entra ID / identity mock] -. sign-in; on-behalf-of in sandbox .-> bff
```

New: CON-10 and the reports mock (SIM §5.16), the dashboards routes, the Dashboards screen, personal views in the list
framework, the `srih_personalview` table. No direct call from the web app to SYS-008 (ADR-F027-01). SYS-010 (CON-12) is
**not used**: export files are marked in their content (DEC-F027-12).

### 23.2 Containers and trust boundaries

```mermaid
flowchart TB
  subgraph device[User device - B1]
    dash[apps/web/src/features/dashboards - lazy chunk]
    pv[apps/web/src/shared/records/personal-views - ListFilterBar, RecordList slots]
  end
  subgraph backend[Backend-for-frontend, one process]
    routes[services/bff/src/reports: dashboard-routes, personal-view-routes]
    domain[dashboard-views, filters, row-check, areas, figure-rows, report-names, owner-filter, restricted-left-out, report-log]
    ooxml[services/bff/src/reports/ooxml: zip, xlsx, docx, pptx]
    f006[F-006 access: canSee, ROLE_RIGHTS, listRecords, readOne, logReturnedRows]
    con10[connectors/reports - CON-10]
  end
  subgraph ms[Microsoft services, as the viewer]
    pbi[(SYS-008 Power BI dataset with row-level security)]
    dv[(SYS-006 Dataverse incl. srih_personalview, owner-only)]
  end
  subgraph sim[Simulated mode only - B5]
    mock[mocks/reports, port 3449, seed sys-008]
  end
  log[(F-006 access log / F-008 outbox -> SYS-011)]
  dash -->|HTTPS, hub token| routes
  pv -->|HTTPS, hub token| routes
  routes --> domain
  domain --> ooxml
  domain --> f006
  domain --> con10
  con10 -->|B2: viewer token| pbi
  con10 -->|B2/B5: mock JWT + run credential| mock
  f006 -->|B3: CON-08 as the viewer| dv
  f006 -->|B4: create-only service writer| log
```

| Container | Trust boundary | What crosses it | Control |
|---|---|---|---|
| Dashboards screen, personal-view menu (`apps/web/src/features/dashboards/`, `apps/web/src/shared/records/personal-views/`) | **B1** browser ↔ backend | hub token; views, figures, drill-through rows, files; personal views | F-004 token checks; role → view mapping (`dashboard-views.ts`); export right from `ROLE_RIGHTS`; no secret in the browser |
| Reports module (`services/bff/src/reports/`, incl. `ooxml/`) | internal | rows in memory for one request only | second check of every row on the record's current scope and level, re-read as the viewer per request (`row-check.ts`, F-006 `canSee`); nothing kept (FR-015) |
| CON-10 (`connectors/reports/`) | **B2** backend ↔ SYS-008 | ids, one fixed query `EVALUATE '<Table>'`, request id; rows of `general` columns; refresh status | viewer's own token (mock JWT simulated; on-behalf-of token for the Power BI service in sandbox); port refuses a service identity; data-class map from the contract; time limits, retry set, breaker, per-user limit; live refused; sandbox refused until location and permission are recorded |
| Records store via F-006 (CON-08) | **B3** backend ↔ SYS-006 | organisation, role and topic names; ids of the viewer's own records; restricted ids for the count; personal-view rows | as the viewer; owner-only rule (RS-21) on `srih_personalview`; hidden = unknown |
| Access log and outbox (F-006, F-008) | **B4** backend ↔ log stores → SYS-011 | one entry per request: ids, counts, detail keys (CR-F027-03); events `record.export`, `access.denied` | create-only service writer (P6); no record content, no names, no excluded-row id |
| Reports mock (`mocks/reports/`) | **B5** test-only | synthetic rows of seed `sys-008` | mock tokens and run credential only (RPT-01); never deployed; separate folder from the connector |

### 23.3 Data flows

| Flow | From → to | Data (class) | Kept? |
|---|---|---|---|
| Open a view | browser → BFF → CON-10 → SYS-008 (or mock) | out: ids, fixed queries, request id (`general`); in: rows of the eight dataset tables (`general` columns only) | no: in memory for one request |
| Names and "Me" | BFF → CON-08 → SYS-006 as the viewer | organisation, role, topic names (`public`, `general`); ids of the viewer's own records | no |
| Restricted count | BFF → CON-08 as the viewer (cleared viewers only) | ids and dates of restricted records the viewer may open; only the count leaves the step | count in the log entry only |
| View reply | BFF → browser | figures, labels, filter choices, refresh status, the restricted-records sentence; never a person's name | no |
| Export / board pack | BFF → browser | an Office file (marked General or Sensitive; SIMULATED DATA footer in simulated and sandbox) | no: streamed to the caller; the hub sends it to no one |
| Personal views | browser → BFF → CON-08 | name, list id, saved filters (ids), chart column (`general`); owner (`general-personal`) | yes: `srih_personalview`, owner-only |
| Log | BFF → access log / outbox → SYS-011 | `security` entries with ids and counts | yes (append-only) |

### 23.4 Text sequences (each with its failure path)

**S1 — Open a view**

```text
User -> Web: open Dashboards (lazy chunk loads)
Web -> Backend: GET /api/v1/dashboards (token, X-Request-Id)
Backend: dashboard-views.ts -> {landingView, views, mayExport, mayProduceBoardPack}
Web -> Backend: GET /api/v1/dashboards/{view}?filters
Backend: view opened by the user's roles? parse filters (period default 12 months; engager owner=me)
Backend -> CON-10 (as the viewer, 9,000 ms budget, in parallel): getViewerRows x 8 tables; getRefreshStatus
CON-10 -> SYS-008 / mock: POST executeQueries {EVALUATE '<Table>'} with the viewer's token and x-ms-client-request-id
Backend -> CON-08 (as the viewer, live re-read, fail closed): the records behind the rows, five kinds (account, contact,
         srih_interaction, srih_commitment, srih_risk), whereIn 100; a row whose record is not returned is dropped
         (access.mismatch); the store's scope, sensitivity and state replace the row's own (data-model 4.3 step 1;
         link rows dropped when any referenced record is not kept)
Backend: row-check.ts drops any row not visible by canSee, restricted, not general/sensitive, archived, draft or removed
         (diagnostic access.mismatch)
Backend -> CON-08 (as the viewer): organisation/role/topic names (whereIn 100); owner=me -> own ids (<= 10,000 per kind);
         cleared to restricted -> restricted ids for leftOut
Backend: areas.ts counts figures; escalated list from Risks rows (level, escalating role, date)
Backend -> access log: one entry (action read, door=dashboard-view, view, leftOut, filter keys; ring-fenced ids)
Backend --> Web: 200 DashboardView {areas, filterChoices, refresh, restrictedNote, simulated}

Failure paths:
Role opens no dashboard (hub administrator, compliance reviewer, support administrator, board reader, no role),
  or view not opened by the user's roles -> 403 not_allowed, logged by logRefusal; nothing read
Filter outside limits (from > to, span > 36 months, not a uuid) -> 400 naming the field; nothing read
CON-10 timeout after its retry -> 504 timeout ("Dashboards took too long to load. Try again.")
CON-10 throttled, Retry-After >= time left, or per-user limit -> 429 with Retry-After ("Dashboards are busy right now...")
CON-10 unavailable (down, 500, breaker open; also 401/403/404 from the service, DEC-F027-23) -> 503 unavailable
CON-10 bad_data (malformed, unknown column, column class not general, > 100,000 rows) or Me > 10,000 ids -> 502 bad_data
Records store down during the live re-read, names, Me or restricted count -> 503 unavailable; no partial view (never a
  view from the rows' own scope and sensitivity alone)
Per-user limiter refusal -> 429; it does not count toward the shared breaker (T-FLT-07)
Reply body over CON10_MAX_REPLY_BYTES -> bad_data -> 502 (T-FLT-08)
Access log not writable -> 503 log_unavailable; nothing returned
Last refresh failed -> 200 with lastRefreshFailed true ("Figures may be out of date: the last refresh failed.")
```

**S2 — Drill-through**

```text
User -> Web: select a figure
Web -> Backend: GET /api/v1/dashboards/{view}/rows?figure=<FigureId>&filters&pageSize&cursor
Backend: repeats S1's reads afresh (nothing kept from the view, FR-015), same filters, including the live re-read of the
         five record kinds as the viewer (fail closed): a record now closed to the viewer leaves no row and no title
Backend: figure-rows.ts lists the counted rows behind the figure, ordered as the area, paged (1 to 100, default 25)
Backend: labels never a person's name ("Stakeholder" + organisation name); link only where the hub has a page
Backend -> access log: one entry (door=dashboard-drill)
Backend --> Web: 200 FigureRowsPage {rows, nextCursor, restrictedNote}

Failure paths:
FigureId naming an organisation the viewer may not see -> 200 empty page (never an error that tells it exists)
Cursor of another query or after a restart -> 400 naming cursor
Any CON-10, store or log failure -> as S1; no partial page
```

**S3 — Export and board pack**

```text
User -> Web: Export (xlsx | docx | pptx), or Produce board pack on the Board view
Web -> Backend: POST /api/v1/dashboards/{view}/exports {format, filters} (Idempotency-Key)
             or POST /api/v1/dashboards/board/board-pack {filters}
Backend: export-right.ts: roles hold the export grant {business, any}; board pack: opens board and holds the right
Backend: S1's reads afresh -> DashboardView -> export-content.ts -> ooxml writer
Backend: marking = highest sensitivity among counted rows (General if none); header, footer and srih.sensitivity property;
         SIMULATED DATA footer in simulated and sandbox; restricted-records sentence; refresh time; no person name
Backend -> access log: one entry (action export, door=dashboard-export | board-pack, format, view, filters, leftOut,
         every counted record id in parts); F-008 record.export
Backend --> Web: 200 file (Content-Disposition, X-Srih-Sensitivity); nothing kept, nothing sent to anyone

Failure paths:
Engager (export grant own only) or any role without the right -> 403 not_allowed, logged; no read
Board pack from a role that does not open board -> 403 not_allowed, logged
Text starting =, +, -, @ -> written with a leading apostrophe as an inline string (no formula)
File over 20 MB -> 502 bad_data, logged; nothing sent
Any CON-10, store or log failure -> as S1; no file
```

**S4 — Personal view save and reopen**

```text
User -> Web (a list on ListFilterBar or RecordList): Save view {name, filters, chartColumn}
Web -> Backend: POST /api/v1/personal-views (Idempotency-Key)
Backend: F-006 create on a personal-view row (grant personal-view, six business roles); scope hub-wide, sensitivity
         general, owner = caller (set by the backend)
Backend -> CON-08: create srih_personalview as the user (owner-only table, RS-21)
Backend --> Web: 201 PersonalView
Later: Web -> Backend: GET /api/v1/personal-views/{id}
Backend -> CON-08: read as the owner; each saved value with recordTable -> readOne as the owner
Backend --> Web: 200 {view, someValuesUnavailable}
Web: applies filters to the list door; chart pages through the list door (<= 1,000 rows) and counts by chartColumn

Failure paths:
Another user's view, archived or missing -> 404 (one body); the hub administrator included
Name already used on that list -> 409 conflict; stale If-Match -> 412
Role without the grant (hub administrator, compliance reviewer, support administrator) -> 403, logged
A saved value the owner may no longer open -> removed; "Some saved filter values are no longer available"
More than 1,000 rows -> no chart; "Too many rows to chart. Narrow the filters."
Store down -> 503; nothing half saved
```

**S5 — Reporting-service faults**

```text
Scenario engine (F-043) -> reports mock: fault mode on (down | slow | throttled | bad_data | duplicate), logged (RPT-11)
Backend -> CON-10: getViewerRows as in S1
down (503):      retried once (502, 503, 504, time-out, 429 only) -> unavailable -> 503 to the viewer
slow (10 s):     attempt ends at 4,000 ms -> one retry -> timeout -> 504 within the 9,000 ms budget
throttled (429): Retry-After honoured while time is left; Retry-After >= time left -> throttled at once -> 429
bad_data:        not retried -> 502; nothing from the reply shown; logged
duplicate:       the same row twice -> de-duplicated by key; counted once
5 failed calls in a row (timeout, unavailable, throttled only) -> breaker open 30,000 ms -> 503 at once, no call
mock back -> breaker half-open -> success resets the count; views work with no restart

Failure paths:
500, 400, 401, 403, 404, connection refused or reset -> not retried (IA-09)
Any fault -> every other hub screen still works (no shared state with other doors)
```

**S6 — Mode selection and refusal**

```text
Backend start -> connectors/reports/index.ts reads settings.ts (the only place the mode is read)
CON10_MODE=simulated -> https://127.0.0.1:3449; filter location "Australia" (loopback); extra headers = run credential
CON10_MODE=sandbox (set by a person) -> requires CON10_PROCESSING_LOCATION=Australia and CON10_PERMISSION_APPROVED=true,
  CON10_SANDBOX_URL, workspace/report/dataset ids, CON10_REQUEST_LIMIT; CON10_MOCK_RUN_CREDENTIAL must be unset
Sandbox call: Backend -> Entra: on-behalf-of exchange of the viewer's hub token for the Power BI service audience
  (confidential-client credential used for this exchange only); token held in memory until exp, never logged
Backend -> CON-10 -> SYS-008 with that token

Failure paths:
CON10_MODE=live -> refused at start in every simulation environment (selectConnectorMode); nothing starts
Sandbox with location not Australia or permission not approved -> refused at start, naming each unmet condition
On-behalf-of exchange fails -> 503 unavailable to the viewer; no SYS-008 call
```

**S7 — Mock start and seed**

```text
npm run start:local -> system-definition.ts: reports-mock part (port 3449) replaces the generic mock-SYS-008 readiness part
Reports mock: loadMockSeed(sys-008) -> assertSeedPackVersion (2.16.0) -> rebase offsets from T -> ready
Start command waits for every part; reports mock ready within 5 minutes, no network
Reset -> seed state, empty request log (RPT-12)

Failure paths:
Seed of another pack version -> mock refuses it -> start command names the part and the reason, stops the parts it
  started, exits with a failure, never reports ready
Port 3449 taken -> the same failure, naming the part
```

### 23.5 Processing locations added by F-027

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Dashboards screen, personal-view menu | radar frontend React + TypeScript | general (figures, titles, subjects); names from the hub's own reads | browser, loopback; hosted per F-011 | Yes (local) |
| BFF reports module, Office writer | radar backend runtime | general; files classed by their marking | loopback; UST Azure Australian region when hosted (F-011) | Yes |
| CON-10 connector | radar backend runtime | general, sensitive (ids, fixed queries, rows of sensitive records under Q1 option A; the class of a row's subject and title follows its `dataClass`; any other class is `bad_data`) | as the BFF | Yes |
| SYS-008 Power BI capacity (sandbox) | catalogue `residency: "<confirm capacity region; must be Australia>"` | general, sensitive | **Not recorded** (OI-02) | Unknown: CON-10 refuses sandbox and live until recorded `Australia` |
| Reports mock | radar: mock services (simulation only) | synthetic | loopback 127.0.0.1:3449, workstation or CI | Yes (no hub data) |
| CON-08 reads, personal views | SYS-006, F-005 | general, general-personal (owner) | as F-005 | Yes |
| Log entries (access log, outbox, SYS-011) | F-006, F-008 | security | as those features | Yes |
| Pack generator, seeds, answer key | F-003 | synthetic | repository / workstation | Yes |
| Logs and diagnostics | F-002 payload-free | general | as the process | Yes |

### 23.6 Rollback (F-027)

Revert the F-027 merge commit, then restore CR-F027-03's additive access-log detail keys in a follow-up commit. The revert removes the connector, mock, BFF module and routes, the web screen, the personal-view
menu, the generator extension, the probe door and the eight CR changes together, restores pack `2.15.0` and its seeds
(then `npm run generate` to confirm), and sets the navigation item back to `built: false`. The `srih_personalview` table
holds only F-027 rows; in simulated mode it disappears with the run, and in a hosted environment its rows are archived
before the table is removed. No tenant or cloud resource changes. The follow-up commit restores CR-F027-03's additive
access-log detail keys so entries already written stay valid. A partial rollback (keeping the pack, removing the connector) is
not supported.

### 23.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/plan.md` | plan stage | `d8504a96f8a3` |
| `specs/027-dashboards-and-role-based/data-model.md` | plan stage | `1c96fae324a5` |
| `specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml` | 1.0.0 | `2387408a8fd9` |
| `specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml` | 1.0.0 | `0fdafb478286` |
| `specs/027-dashboards-and-role-based/contracts/reports-port.md` | 1.0.0 | `f38fcf47250a` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |

### 23.8 As built (T066, implement stage, simulated mode)

The routes, containers, trust boundaries, the live re-read and the limits are as above, except:

- **Sandbox sign-in (S6) is not built.** The on-behalf-of exchange for the reporting service does not exist: the backend
  gives the dashboards in simulated mode only (`specs/027-dashboards-and-role-based/sandbox-handoff.md`).
- **S4.** The routes are `/api/v1/personal-views` and `/api/v1/personal-views/{id}`. A change takes an `Idempotency-Key`
  and `If-Match`; delete archives the row. Views are offered on the stakeholder list only.
- **S3.** A file over 20 MB is logged with outcome `failed` before the refusal. A repeated export with the same
  `Idempotency-Key` gets the first request id and no second file.
- **S5.** The retry, breaker and limit are in `connectors/reports/resilience.ts`.
- **The link tables (S1).** A link row whose own scope is open but which names a record the viewer may not open is
  dropped by the second check, so `access.mismatch` also occurs on ordinary reads.

## 24. F-037 public feeds and consultation portal connectors (Proposal, plan stage)

**Source:** F-037 spec (G2 approved 2026-12-05, `a241ec10b892`) and plan (`specs/037-public-feeds-and-consultation/plan.md`), ADR-F037-01 to ADR-F037-05, CR-F037-01 to CR-F037-06. **Status:** Proposal for G3. Labels **Source**, **Proposal**, **Observed** as in the plan. (Section 24: it takes the next free number after the base sections 15 to 23, which are F-023, F-041, F-052, F-018, F-021, F-025, F-026, F-024 and F-027; it was section 22 before the base merge of 11 Dec.)

### 24.1 Context (delta)

```text
 F-044 / F-045 jobs (later, on F-012's background service)    F-047 console (later)    F-037 tests (now)
                        \                                         |                       /
                         +------------------ in process ---------+----------------------+
                                             v
                     connectors/public-sources  (no user; acts as the service; read only)
                       CON-15 PublicFeedsPort              CON-16 ConsultationPortalPort
                       settings: public-sources.simulation.json (mode, approved list, address, location)
                                             |  Bearer service mock token, x-request-id; only public query values
                                             v
 simulated: feeds mock  http://127.0.0.1:3452  /directory, /policy  (SYS-013, seed sys-013, own listener)
            portal mock http://127.0.0.1:3450  /gov                 (SYS-023, seed sys-023, own listener)
            the token says which run is read; runs are held by F-002's run manager
 sandbox: none exists (SIM-SBX-03)      live: refused (an approved public source, https, client only)
                                             ^
     scenario engine intake (F-043, through mock-control engine events):
       directory.change, policy.publish -> SYS-013; user.action lodge-submission -> SYS-023
       the engine gives the connector's identity a credential on the engine's own run (ADR-F037-05)
     seeded hub user (by hand): POST /gov/submissions with their own mock credential
```

No BFF route and no web-app call are added (NFR-INT-06). Nothing writes to the hub (NFR-INT-04, NFR-INT-13).

### 24.2 Containers of the started system (delta to §9.2)

`scripts/local-system/system-definition.ts`: the readiness-only parts `mock-SYS-013` and `mock-SYS-023` are replaced by `public-feeds-mock` and `consultation-portal-mock` (ADR-F037-01). `startSimulationEnvironment` makes both mocks on its run manager (built, T026) and registers the engine intake of both on the environment's intake registry (built, T062); the two start parts are built (T027) and listen on the ports below. Each start part opens its mock's own loopback listener (ports 3452 and 3450; DEC-F037-MERGE-02 moved the feeds mock off 3448, which the F-041 SaaS mock holds, and DEC-F037-MERGE-01 moved the portal mock off 3449, which the F-027 reports mock holds), creates a run for its service persona (ADR-F037-02) and fails the start if the seed does not load. The shared mock-control router, request log and fault reply helper are not changed.

### 24.3 Trust boundaries and data flows

| Boundary | What crosses | Control |
|---|---|---|
| B1 caller → connector (in process) | source id, read position, receipt id | No token parameter; the credential comes from the factory; extra fields dropped (FR-010) |
| B2 connector → feeds or portal mock (loopback HTTP; HTTPS to a real source in live) | `org`, `changedSince`, `since`, `status`, `limit`, `receiptId` (all `public`) | Approved list and parsed address before any call; contract validation; 1 MiB ceiling; payload-free diagnostics with duration and retry count; receipt id never logged |
| B3 seeded user or engine → portal mock | lodging (`consultationItemId`, text) | A seeded user's credential, or the engine intake for the one mapped cast person; every other persona refused and logged (FR-006) |
| B4 mocks → callers | directory changes (`general-personal` fields), policy items, consultations, receipts | Only credentials issued on a run of that seed (else 401); only the reading service persona (else 403, FR-023); probe sub-doors (CR-F037-02) |

Flows: (1) directory read; (2) policy-items read; (3) open-consultations read; (4) receipt read; (5) lodging by a seeded user or the engine, and the refusal of the hub identity; (6) engine intake of directory changes and publications; (7) start. One request id travels connector → mock log (FR-018).

### 24.4 Text sequences (each with its failure path)

**S1 — read directory changes**

```text
Caller -> CON-15: readDirectoryChanges({sourceId: SYS-013-feeds-mock}, position{directory, org, since, seenAtSince})
CON-15 -> CON-15: enabled? (mode simulated, location Australia) ; source approved? ; position valid? ; breaker ; limiter
CON-15 -> Feeds mock: GET /directory/people?org&changedSince&limit=200 (Bearer feeds service token, x-request-id)
Feeds mock -> Feeds mock: PF-01 persona check ; fault mode ; PF-02 select, sort, page ; feed mode adds its change
Feeds mock --> CON-15: 200 {items, hasMore}
CON-15 -> CON-15: validate each item ; drop seenAtSince ; drop and report duplicates ; reject and report malformed
CON-15 --> Caller: FeedPage {items, nextPosition, hasMore, report}

Failure paths:
Source not on the list -> not_allowed source_not_approved; no request
Mode live or sandbox, or location not Australia -> not_allowed connector_disabled; no request
Future since, other feed's or organisation's position -> bad_data; no request
401 / 403 -> unauthorised / forbidden; no position
429 Retry-After <= 30 s -> wait, retry (2) within the 45,000 ms budget; else throttled; position unchanged
No reply in 5,000 ms -> retry, then timeout; 503 -> retry, then unavailable; 3 failed reads -> breaker open 30,000 ms
Whole reply invalid or > 1 MiB -> bad_data
Every element rejected, or hasMore with an unchanged position -> bad_data no_progress; position unchanged
```

**S2 — read policy items** — as S1 with `GET /policy/items?since&limit`; consultations appear as `itemKind: consultation` with their own `itemId` (A-07). Failure paths as S1.

**S3 — read open consultations**

```text
Caller -> CON-15: readOpenConsultations({sourceId})
CON-15 -> Feeds mock: GET /policy/consultations?status=open
Feeds mock --> CON-15: 200 {items: closesAt > simulated now}
CON-15 --> Caller: {items, report}   (no position: a snapshot)

Failure paths: as S1, without position rules. A consultation closing exactly now is not returned.
```

**S4 — read a submission receipt**

```text
Caller -> CON-16: readSubmissionReceipt({sourceId: SYS-023-portal-mock}, receiptId)
CON-16 -> CON-16: enabled? ; approved? ; receiptId matches ^RCPT-[A-Z0-9]{8}$ ; breaker ; limiter
CON-16 -> Portal mock: GET /gov/submissions/{receiptId} (Bearer portal service token, x-request-id)
Portal mock --> CON-16: 200 SubmissionReceipt
CON-16 --> Caller: {receiptId, lodgedAt, status, consultationItemId, consultationTitle}

Failure paths:
Unknown receipt -> 404 -> not_found ; malformed id -> bad_data, no request
Throttled / slow / down -> throttled / timeout / unavailable ; receipt id never written to any log
```

**S5 — lodging, and the hub identity refused**

```text
Seeded hub user -> Portal mock: POST /gov/submissions {consultationItemId, text}
  (own mock credential, x-request-id, Idempotency-Key)
Portal mock -> Portal mock: log names ; PP-02 seeded user? ; PP-09 shape ; PP-08 marking ; PP-05 consultation known ; PP-06 same key?
Portal mock --> User: 201 SubmissionReceipt (status received) ; log origin seeded_user
Engine -> Portal mock intake: user.action lodge-submission (user, item)
Portal mock intake: cast person in the mapping table, and the run's persona is that row's -> lodge as the mapped
  hub user under PP-03 to PP-08 ; log origin scenario_engine

Failure paths:
CON-16 identity (or any other persona that is not a seeded user) -> POST -> 403 hub_identity_lodging_refused ;
  log origin service_identity, test_persona or other_persona
No, unknown or expired token -> 401 ; unknown consultation -> 404 ; missing marking -> 400
Engine step for a user not in the mapping table -> 422 event_refused, nothing lodged
```

**S6 — engine intake into the feeds mock**

```text
Engine -> run manager: create the engine's own run for SYS-013
Engine -> run manager: issueFixedPersonaCredential(MOCK-FEEDS-SERVICE-PERSONA) on that run (same for SYS-023)
Engine -> Feeds mock intake: directory.change (role-change | move | departure, person, item) at simulated time S
Feeds mock intake: the step's person is in the mapping table; the item, if named, is that person's
Feeds mock -> run state: add the change at S (all or nothing)
Engine -> Feeds mock intake: policy.publish (item, closes_at) at S -> add item at S with closesAt
Test or caller -> ScenarioRun.connectorAccess() -> {systemId, runId, credential} (in process only)
CON-15 read with that credential after S -> returns it ; read before S -> does not

Failure paths:
Wrong item kind, unknown person, or step person differs from the item's person -> 422 event_refused, nothing added
Mock not running (the run has no state) -> the intake fails, 500, the engine records "target error" (F-043 FR-011) and nothing is added ;
  a `down` fault on the run does not stop the intake, as for every F-043 mock (it stops the reads)
Credential of another run -> reads that run only, never this one ; expired -> 401 ; the grant is never logged
```

**S7 — start**

```text
npm run start:local -> startSimulationEnvironment (makes both mocks, registers their intakes)
  -> public-feeds-mock: listen 127.0.0.1:3452 ; create run (MOCK-FEEDS-SERVICE-PERSONA, sys-013)
  -> consultation-portal-mock: listen 127.0.0.1:3450 ; create run (MOCK-PORTAL-SERVICE-PERSONA, sys-023) -> ready

Failure paths: seed of another pack version -> run refused, start fails ; seed schema fails -> start fails ;
  port in use -> that part fails and the start stops
```

### 24.5 Processing locations added by F-037

| Component | Location | In Australia? |
|---|---|---|
| CON-15, CON-16 | the caller's process (workstation, CI; Azure Australia when hosted, F-011) | Yes |
| Feeds and portal mocks | loopback, own listeners | Yes (synthetic only) |
| Real public sources | unknown (OI-03); refused unless recorded Australia (FR-018; RF-F037-01) | Not recorded |

### 24.6 Rollback (F-037)

Revert the F-037 merge. This removes both connectors, both mocks, the settings file, the two fixed personas, the four probe sub-doors, the engine's credential grant, the two start parts and ports, and the generator extension. It restores the previous pack version, its seeds and the F-043 samples. The identity seed's previous review records still match the restored seed. No tenant, store or cloud resource is changed. A partial rollback (keep the pack, remove the connectors) is not supported: seeds and code move together.

### 24.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` | G2 approved | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` | plan stage | see G3 pack |
| `specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml` | 1.0.0 | see G3 pack |
| `specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml` | 1.0.0 | see G3 pack |

## 25. F-040 Azure integration services connector (proposal, plan stage)

**Source:** `specs/040-azure-integration-services-connector/` (spec, changed at the plan gate and awaiting G2 again; plan, data model, contracts, ADR-F040-01 to ADR-F040-04). **Status:** Proposal for G3. Identifiers (operations, reasons, states, rules MSG and MSB, settings `CON22_*`) are those of the F-040 data model.

### 25.1 Context (delta)

```text
 Hub service or test (no web-app route; no hub function uses CON-22 yet, FS O20)
        | MessagingPort: publishToQueue, publishToTopic, receive, settle, listHeldAside, startWorkflow, health, capabilities
        v
 CON-22 connector (connectors/azure-integration)  -- as its own service identity (ADR-F040-04) --
        |  record rule (hub-wide, General or Sensitive only)
        |  data-class filter (SYS-020 data_classes: [] -> refuse every publish and workflow call; move no message)
        v
 simulated: messaging mock (loopback 3451)     sandbox (person; region, permission, limits recorded): SYS-020     live: refused
                                                     |
                                                     +-- listed workflow (ADR-F040-03) -- onward only as its approved row says
```

### 25.2 Containers and trust boundaries

```text
+-------------------+  in-process  +-------------------------------+  HTTPS >= TLS 1.2, service token  +------------------------------+
| Hub caller / test | -----------> | CON-22 connector              | --------------------------------> | Messaging mock :3451         |
|                   | <----------- | port, mapping, filter, retry, | <-------------------------------- | queue, topic, subscription,  |
+-------------------+   results    | breaker, limiter (no state)   |   201/204/200/202 or error         | held-aside queue, DLQs,      |
                                   +---------------+---------------+                                    | workflows; seed sys-020      |
                                                   | token request                                      +--------------+---------------+
                                                   v                                                                   ^
                                   identity mock (client srih-sim-messaging, idtyp app, no role) / managed identity    |
 Pack generator (data/synthetic, messaging-seed.ts) --seed sys-020 (pack version of config/pack.json)------------------+
 answer key (tests only)        contract azure-integration-services.openapi.yaml read by connector AND mock
```

**Trust boundaries**

1. Hub caller → connector: in-process; no token or user crosses it; the connector takes the service identity itself.
2. Connector → SYS-020 or mock: network, HTTPS TLS ≥ 1.2, CON-22's own token for that audience (never logged). The record rule and data-class filter run before any send; with `data_classes: []` no hub data and no message crosses outwards. Only the four entity names and listed workflows are addressed; simulated addresses must be loopback.
3. SYS-020 → workflow → onward systems (sandbox only): crossed only by workflows approved in ADR-F040-03; none today.
4. Mock-control loopback (F-002), unchanged. Answer key: tests only.

**Data flows**

1. Publish: caller → connector (validate, record rule, filter, limiter) → `sendMessage` → 201 → `published`.
2. Receive: connector → Peek-Lock (repeated up to `maxMessages`) → valid body → `messages`; a second copy → Delete + `duplicates`; invalid body → `malformed`, then forward to the held-aside queue + Delete while `general` is approved, otherwise Unlock after the loop.
3. Settle: Delete (`done`) or Unlock (`give_back`); at the maximum delivery count the service moves the message to its dead-letter sub-queue.
4. List held aside: Peek-Lock everything in the three dead-letter sub-queues and the held-aside queue, then Unlock all; reasons mapped; nothing deleted or resent.
5. Workflow: listed name only → trigger with tracking id → 202 run reference.

### 25.3 Processing locations

See section 3 (rows for `connectors/azure-integration`, `mocks/azure-integration`, SYS-020). SYS-020's region is a placeholder; sandbox is refused until a person records one of the four Australian regions (F-040 FR-011).

### 25.4 Text sequences (each with its failure path)

**S1 — publish, with the catalogue as it stands (fail closed)**

```text
Caller -> CON-22: publishToQueue(message M, request id R)
CON-22 -> CON-22: validate M (kinds, patterns, <= 1,024 bytes)        [fail: bad_data, 0 calls]
CON-22 -> CON-22: record rule: hub-wide, General or Sensitive          [fail: forbidden record_scope_not_allowed, 0 calls]
CON-22 -> CON-22: filter with SYS020_APPROVED_DATA_CLASSES = []        => nothing approved
CON-22 -> Caller: forbidden (no_approved_data_class: SYS-020); mock request log unchanged
```

**S2 — publish with a test-only approved class (tests only), timeout and retry**

```text
Caller -> CON-22: publishToQueue(M, R)   [factory built with testOnlyApprovedClasses ["general"], simulated mode only]
CON-22 -> limiter: acquire                                              [over limit: wait within budget; else throttled]
CON-22 -> identity mock: client_credentials (srih-sim-messaging, scope <audience>/.default) => CON-22 app token
Failure (token refused or identity mock down): unauthorised / unavailable; 0 vendor calls
CON-22 -> Mock: POST /srih-hub-events/messages (BrokerProperties.MessageId M.id, x-ms-client-request-id R) => 201
CON-22 -> Caller: published
Failure (slow 10 s): attempt ends at 3,000 ms -> wait 400 ms ±20% -> attempt -> wait 800 ms ±20% -> attempt -> timeout (outcome_unknown)
  Caller -> CON-22: publishToQueue(M, R2) again -> Mock: 201, duplicate detection keeps one copy (MSG-02)
Failure (429 Retry-After 30 > budget): throttled at once, 1 call
Failure (400 / 403): bad_data / forbidden at once, 1 call (IA-09)
Failure (503 x3): unavailable; after 5 such operations breaker open 30 s -> unavailable (circuit_open), 0 calls
```

**S3 — receive with a malformed message and a second copy (test-only `general` is approved)**

```text
Caller -> CON-22: receive(from queue, max 20, alreadyReceived [finished ids], inHand [id + sequence number])
CON-22 -> Mock: POST /srih-hub-events/messages/head?timeout=1        => 201 MSG-0001, seq 1, lock L1
CON-22 -> Mock: POST .../messages/head                               => 201 MSG-FAULT-MALFORMED, seq 2, lock L2, body not valid
CON-22 -> Mock: POST /srih-held-aside/messages (id HELD-Q-2, srih-original-message-id, srih-held-reason: malformed, same bytes) => 201
CON-22 -> Mock: DELETE .../messages/MSG-FAULT-MALFORMED/L2           => 200   (malformed += {heldAside: true})
CON-22 -> Mock: ... the other queue messages ...
CON-22 -> Mock: POST .../messages/head                               => 201 MSG-0001, ANOTHER sequence number, lock L9 (second copy)
CON-22 -> Mock: DELETE .../messages/MSG-0001/L9                      => 200   (duplicates += MSG-0001; seq 1 stays locked)
CON-22 -> Mock: POST .../messages/head                               => 204   (stop)
CON-22 -> Caller: {messages [...], duplicates [MSG-0001], malformed [MSG-FAULT-MALFORMED], invalidReplies 0}

Unless `general` is approved (the catalogue as it stands approves nothing): no send and no delete for the malformed message; its lock is held until the loop ends,
  then PUT (unlock) => malformed {heldAside: false}; at the maximum delivery count the service dead-letters it
Failure (forward fails): unlock after the loop => malformed {heldAside: false}; never deleted
Failure (a later call fails after retries): success with what was already received, plus interruptedBy; nothing received -> the failure
Failure (bad_data mode): reply not valid -> invalidReplies += 1, the receive goes on
Redelivery (same sequence number as one in hand): returned in messages again, not deleted
```

**S4 — settle, too many deliveries, list held aside**

```text
Caller -> CON-22: settle(queue, MSG-0003, L, give_back)  -> Mock: PUT .../MSG-0003/L => 200 (DeliveryCount n)
... repeated: given back with DeliveryCount at the maximum (10), the mock moves MSG-0003 to srih-hub-events/$DeadLetterQueue (MaxDeliveryCountExceeded)
Caller -> CON-22: listHeldAside(50)
CON-22 -> Mock: POST /srih-hub-events/$DeadLetterQueue/messages/head => 201 MSG-0003, lock L1 ; again => 204
CON-22 -> Mock: POST /srih-hub-events-topic/subscriptions/srih-hub-events-sub/$DeadLetterQueue/messages/head => 204
CON-22 -> Mock: POST /srih-held-aside/messages/head => 201 HELD-Q-2 (original MSG-FAULT-MALFORMED), lock L2 ; again => 204
CON-22 -> Mock: POST /srih-held-aside/$DeadLetterQueue/messages/head => 204
CON-22 -> Mock: only now, unlock all: PUT .../$DeadLetterQueue/messages/MSG-0003/L1 => 200 ; PUT /srih-held-aside/messages/HELD-Q-2/L2 => 200
CON-22 -> Caller: {items [{MSG-0003, too_many_deliveries, queue}, {MSG-FAULT-MALFORMED, malformed, held_aside_queue}], truncated false, unlisted 0}
Failure (unknown DeadLetterReason): item not listed, counted in unlisted; never deleted
Failure (a later read fails): the items already read plus interruptedBy; their locks are given back; nothing deleted
Failure (down on the first read): unavailable after capped retries; nothing deleted
```

**S5 — start a workflow**

```text
Caller -> CON-22: startWorkflow("srih-sim-event-relay", M, R)
CON-22 -> CON-22: name in CON22_ENABLED_WORKFLOWS?                    [no: forbidden workflow_not_enabled, 0 calls]
CON-22 -> CON-22: filter (as S1/S2)                                    [no approved class: forbidden, 0 calls]
CON-22 -> Mock: POST /workflows/srih-sim-event-relay/triggers/manual/paths/invoke (x-ms-client-tracking-id M.id) => 202, x-ms-workflow-run-id W
CON-22 -> Caller: {runReference W, duplicate false}
Failure (repeat M.id): 202, first W, x-srih-duplicate true -> {W, duplicate true}; no second run
Failure (listed name unknown to the target): 404 -> not_found
Failure (time-out, 429, 502, 503, 504, 400, 403, breaker and request limit): as in S2, with the same tracking id on every retry;
  a time-out is outcome_unknown and the real trigger may start a second run
```

**S6 — mode selection and start**

```text
start:local -> system definition: part messaging-mock (replaces mock-SYS-020)
messaging-mock -> seed loader: sys-020.json; packVersion == pack.json?   [no: refuse to start; start:local exits unsuccessfully]
messaging-mock -> MSG-10: seed fits the schema; every item hub-wide, General or Sensitive?   [no: refuse to start]
createMessagingConnector(settings): CON22_MODE
  simulated -> address and token URL must be loopback [else refused]; location "Australia"
  sandbox   -> require a tokenSource, service host suffixes, location in {australiaeast, australiasoutheast, australiacentral, australiacentral2}, PERMISSION_APPROVED, LIMITS_APPROVED
               [any missing: refused, naming each]
  live      -> refused (selectConnectorMode)
  testOnlyApprovedClasses with mode != simulated -> refused
```

### 25.5 Rollback (F-040)

Revert the F-040 merge: removes the connector, the mock and its start part (the generic `mock-SYS-020` part returns), the generator modules and answer-key entries and CON-22's client in the identity mock, and restores the previous pack version and its 25 seeds (`npm run generate` to confirm). No hub table, cloud resource or data migration exists.

### 25.6 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/plan.md` | plan stage | see G3 pack |
| `specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml` | 1.0.0 | see G3 pack |

## 26. F-020 AI capture (inbound) (built, implement stage; read against the code on 10 Dec 2026, T075)

**Built (implement stage).** Sections 26.1 to 26.6 were written at the plan stage and read against the finished doors and
connector at T075; where the build differs, 26.7 says so. Source: `specs/020-ai-capture-inbound/plan.md`, `data-model.md` (§1 is the one list of identifiers),
ADR-F020-01 to ADR-F020-05, `architecture/change-requests.md` (CR-F020-01 to CR-F020-08) and `contracts/`. F-020 adds the
AI part of F-018's review: for an email or meeting capture item opened for the first time, the backend asks SYS-009
once, through CON-11's new operation `proposeCaptureFields`, as the signed-in user. It checks every value as that user
(PC-01 to PC-09) and stores each kept value as one AI Suggestion log row with `action` null. Nothing proposed reaches a
record before the person decides and confirms. Every read, assistant call and business-record write is made as the
signed-in user. The one exception is the AI Suggestion log, which is written by the listed service identity
`ai-suggestion-log-writer` (create plus one outcome update, RS-28). That identity was decided as DEC-F020-02 (ADR-F020-05,
option 1) on 10 Dec 2026; waiver WVR-F020-01 is still to be filed by a person, and the real control (T-SBX-03) is a person's
check before the first sandbox use. No note text, attachment or hub record is sent to SYS-009.

### 26.1 Context (delta)

```mermaid
flowchart LR
  user([Engager]) -->|open item, decide, confirm| web[Web app: capture review with AI parts]
  web -->|hub token| bff[Backend-for-frontend: requestCaptureProposal, finishCaptureFollowUps, F-018 confirm and dismiss]
  bff -->|CON-02 as user| mail[(SYS-002 Outlook mail)]
  bff -->|CON-03 as user| cal[(SYS-021 Outlook calendar)]
  bff -->|CON-11 proposeCaptureFields as user| ai[(SYS-009 Copilot Studio assistant)]
  bff -->|CON-08 as user| dv[(SYS-006 Dataverse)]
  bff -->|CON-08 as ai-suggestion-log-writer| dv
  bff -->|ai.query, ids only| f008[F-008 security events / SYS-011]
  entra[SYS-001 Entra ID] -. sign-in .-> web
```

New: two doors, one CON-11 operation and its mock answers (AST-13), one listed service identity for the log, one column
on the capture item (`aiProposal`) and three sign-off columns on `srih_aifieldmode`. No new backend system.

### 26.2 Containers and trust boundaries

```mermaid
flowchart TB
  subgraph device[User device]
    web[Web app: ProposalPanel, ValueDecision, DraftCommitmentCallout, SentimentField, HighlightedText]
  end
  subgraph backend[Backend-for-frontend, one process]
    doors[Proposal and follow-up doors; F-018 confirm and dismiss]
    ai[capture/ai: proposal-request, proposal-checks, confirm-ai-part, follow-ups]
    locks[In-memory locks: withProposalLock, F-018 locks]
    writer[ai-suggestion-log.ts as ai-suggestion-log-writer]
    con11[CON-11 connector: capture-proposal-reader]
  end
  subgraph m365[Microsoft 365 and Power Platform]
    dv[(Dataverse: capture item, AI Suggestion log, field modes, interaction, links, commitments)]
    mail[(Outlook mail and calendar)]
    agent[(Copilot Studio agent)]
  end
  f008[F-008 / F-006 logs]
  web -->|HTTPS, hub token| doors
  doors --> ai
  ai --> locks
  ai -->|as the user| dv
  ai -->|as the user| mail
  ai --> con11
  con11 -->|as the user, data-class filter| agent
  ai --> writer
  writer -->|service identity, RS-28| dv
  ai -->|ids and outcomes only| f008
```

| Container | Trust boundary | What crosses it | Control |
|---|---|---|---|
| Browser (`apps/web/src/features/capture/ai/`) | TB-A user device ↔ backend | hub token; proposal view; `ConfirmAiPart` | F-004 token checks; owner-only item (404 for others); outcomes and role source decided by the server (AC-01 to AC-07) |
| Proposal and follow-up doors (`services/bff/src/capture/ai/`) | TB-D backend ↔ connectors | user token per call | capture role check; F-006 decisions; `withProposalLock`; claim with If-Match |
| CON-11 (`connectors/assistant/`) to SYS-009 | TB-G backend ↔ assistant (network; Power Platform API as the user) | one item's source content (≤ 32,000 characters of body), `requestedFields`, request id; one `srih.captureProposal` value back | data-class map from `assistant-capture-proposal.schema.json`; no `note` kind; no attachment field; projection then validation; every other activity dropped; F-019 sandbox conditions; live refused |
| Records store as the user (CON-08) | TB-E backend ↔ store | item `aiProposal`; checks (`readOne`); confirm and commitment writes | F-018 RS-21 owner-only; rows owner-only through `parentTables` (CR-F020-01); change sets ≤ 60 |
| Records store as `ai-suggestion-log-writer` (CON-08, new) | TB-H backend service identity ↔ store | ≤ 52 row creates; ≤ 52 outcome updates | RS-28a to RS-28d: only this identity writes; one update while `action` is null; no delete; refused to user tokens; never reads a business record |
| Outlook mail and calendar (CON-02, CON-03) | TB-F | the original, read live as the user | `/me` only; opt-in state for matched meetings |
| F-006 access log, F-008 outbox | internal | one AI query entry per proposal request; no text | create-only writers; 503 `log_unavailable` if not written |
| Assistant mock (test only) | loopback 3447 | synthetic seed | never deployed; field log holds names and classes only |

### 26.3 Data flows

| Flow | From → to | Data | Kept? |
|---|---|---|---|
| Ask | web → backend → CON-02/CON-03 → CON-11 → SYS-009 | source content of one item; request id; requested fields | no (source read live; nothing kept but the stored proposal) |
| Store | backend → Dataverse (writer, then user) | ≤ 52 log rows (`suggestedValue`, `sources` = request id and spans, no text); item `aiProposal` | yes |
| Show | backend → web | `CaptureProposalView` after PC-01 to PC-09 as the user | no (decided again on every call) |
| Confirm phase 1 | web → backend → Dataverse (one change set, as the user) | F-018's writes + `aiProposal: confirming`, `roleSource`, `sentiment` | yes (records) |
| Confirm phase 2 | backend → Dataverse | commitments (as the user, F-021's rules); outcome updates (writer); `aiProposal` emptied | yes |
| Dismiss | backend → Dataverse | rows `rejected` with value and sources emptied (writer); F-018's dismissal update | only F-018's dismissal minimum and the log rows |
| AI query entry | backend → F-006, F-008 | user, time, `aiOutcome`, request id, item reference | event and log entry only |

### 26.4 Text sequences (each with its failure path)

**S1 — Open an item and ask for the proposal**

```text
Web -> Backend: POST /api/v1/capture/items/{id}/review (F-018 openCaptureItem) --> 200 CaptureReview (usable at once)
Web -> Backend: POST /api/v1/capture/items/{id}/proposal (requestCaptureProposal; token)
Backend: capture role check (F-018 FR-040); own item (user eq me), else 404
Backend: item not new -> 200 closed
Backend: aiProposal stored -> rows (action null, this requestId) as the user -> PC-01..PC-09 -> 200 shown (no call, no entry)
Backend: otherwise this is a proposal request (one AI query entry at the end):
  sourceType note                          -> 200 not_for_notes   (aiOutcome not_sent_note)
  ai.enabled off, or every field Off       -> 200 switched_off    (ai_switched_off)
  matched meeting, user not opted in       -> 200 opted_out       (not_sent_opted_out)
Backend: withProposalLock(itemId) (held -> 200 preparing at once, no entry)
Backend -> CON-08: claim aiProposal {state: requested, requestId} (If-Match), as the user
Backend -> CON-02 readSavedMessage / CON-03 readEvent, as the user  (unreadable -> source_gone)
Backend: requestedFields = Suggest-mode fields (no sentiment without the column profile); body plainTextOf, cut at 32,000
Backend -> CON-11: proposeCaptureFields(request) as the user --> event srih.captureProposal
  (sandbox: CON-11 first exchanges the user's hub token for a token for SYS-009 on the user's behalf, F-019 S-03)
CON-11: projection (drop undeclared parts), validate; drop every other activity; de-duplicate
Backend: PC-01..PC-09 as the user; caps (52 rows); dropped values leave no row; not-known names only if in the source text
Backend -> CON-08: re-read item: still new and requestId mine?
Backend -> CON-08 (ai-suggestion-log-writer): one change set, <= 52 rows (ids uuid v5 of item, request, index)
Backend -> CON-08: aiProposal {state: stored, rowCount, notKnownNames} (If-Match), as the user
Backend -> F-006 / F-008: AI query entry (door capture, aiOutcome proposed, rows = n)
Backend --> Web: 200 CaptureProposalView {proposalState: shown, values, notKnownNames, mayCreateCommitments}

Failure paths:
Assistant down / slow (after the 28,000 ms budget) / throttled / bad data -> 200 not_available; aiOutcome ai_unavailable,
  timeout, throttled or bad_data; no row; aiProposal cleared; asked again at the next opening (FR-026)
Duplicate reply (same value twice) -> one proposal; two different values -> bad_data, nothing stored
Unmet sandbox condition (location, cross-region, permission, spend cap, log-writer control, NFR-AI-12 approval)
  -> refused before any call -> not_available
Token exchange fails (no consent, expired or refused user token) -> no call to SYS-009; CON-11 returns unauthorised
  (or forbidden) -> 200 not_available; aiOutcome ai_unavailable; no row; no token or text in any log; asked again next opening
SYS-009 answers 401 or 403 to the call -> the same result (unauthorised or forbidden, not retried); never falls back to
  a service identity (a service identity is refused with forbidden and no call)
Item confirmed or dismissed before the reply is stored -> reply discarded, no row -> 200 closed (discarded_item_closed)
Second request while one runs -> 200 preparing, nothing done; claim If-Match stale (another process) -> preparing
Access log or AI query entry not writable -> 503 log_unavailable; nothing stored
Records store down or throttled -> 503 / 429; review (F-018) still works
Process stops after the claim: requested older than 60 s at the next opening -> rows for its requestId exist? mark stored
  (notKnownNames empty), no call : else new requestId and ask again (data-model §5.3)
```

**S2 — Reopen an item and check the stored proposal**

```text
Web -> Backend: POST /api/v1/capture/items/{id}/proposal
Backend -> CON-08: own item; aiProposal stored -> list rows (targetRecord capture-item:<id>, action null) as the user
Backend: PC-01 register and access (F-006 readOne), PC-02 organisation, PC-03 role active and side, PC-04 topic active,
         PC-05 sentiment scale, PC-06 deadline, PC-07 summary length, PC-08 field still on, PC-09 column profile
Backend: sentiment row read only with the column profile; that read logged (column-secured)
Backend --> Web: 200 shown with the values that pass now (no assistant call, no new row, no AI query entry)

Failure paths:
A person the user may no longer open (mover) -> not shown, cannot be accepted, recorded rejected at close
A role retired or a topic made inactive since -> not shown; recorded rejected at close
A field switched Off, or AI switched off, since -> those values not shown (PC-08); recorded rejected at close
Access log not writable for the sentiment read -> 503 log_unavailable, nothing shown
```

**S3 — Confirm: phase 1 and phase 2**

```text
Web -> Backend: POST /api/v1/capture/items/{id}/confirm (If-Match, Idempotency-Key, ConfirmRequest + ai: ConfirmAiPart)
Backend: F-018 checks (own item, create decision, note profile, already recorded, source check)
Backend: AC-01 requestId matches the stored proposal; AC-02 one outcome for every value shown now
Backend: AC-03 accepted = unchanged in the request; AC-04 edited = present and different; AC-05 rejected = no condition
Backend: AC-06 roleSource ai-confirmed for an accepted role, user otherwise; AC-07 commitments complete, create right,
         mayOwnRecord for the owner; sentiment only with the column profile
Backend -> CON-08 phase 1 (one change set, as the user, <= 60): F-018's writes (links with roleSource, interaction with
         sentiment, CR-F020-04) + item update with aiProposal {state: confirming, outcomes, commitments}
Backend --> Web: 201 ConfirmResult
Phase 2 (straight after, under the user's attachment lock; and finishCaptureFollowUps from the session tick):
  2a for each pending commitment: F-021 checkAndBuildNewCommitment -> change set [commitment (id uuid v5 of item and
     row), history row, <= 27 links] as the user; an existing id is not created again
  2b CON-08 (ai-suggestion-log-writer): one change set of <= 52 outcome updates: accepted / edited with targetRecord
     interaction:, link: or commitment:; rejected keeps capture-item:<id>; a row already recorded is left as it is
  2c CON-08: aiProposal = null, as the user

Failure paths:
A value shown with no outcome -> 400 ai_values_unresolved naming each value; nothing saved
Outcome does not match the values sent -> 400 ai_outcome_mismatch; unknown valueId -> 400 ai_value_unknown
Incomplete commitment -> 400 commitment_incomplete; owner cannot own -> 400 owner_cannot_own
No create right for commitments -> 403 commitments_not_allowed; sentiment without the profile -> 403 sentiment_masked (logged)
Phase 1 fails (store down, 412, outcome_unknown) -> nothing of F-020 written; no commitment; rows keep action null
Phase 2 step fails -> the interaction stays saved; aiProposal stays confirming; finishCaptureFollowUps retries the step
  (fixed ids and write-once rows, so nothing is doubled)
F-021's rules refuse a pending commitment at phase 2 (a race) -> not created; its row recorded rejected; run counts refused
  (DEC-F020-06)
```

**S4 — Dismiss**

```text
Web -> Backend: POST /api/v1/capture/items/{id}/dismiss (If-Match, Idempotency-Key)
Backend: F-018 checks (own item, new)
Backend -> CON-08 (ai-suggestion-log-writer): one change set: every row of the item with action null ->
         action rejected, suggestedValue "", sources ""   (Q5)
Backend -> CON-08: F-018's dismiss update {status dismissed, EMPTIED_VALUES incl. aiProposal null}, as the user
Backend --> Web: 200

Failure paths:
Writer set fails -> 503; nothing changed; the item stays new
Writer set done, dismiss update fails -> 503; the item stays new with every row rejected; a reopen shows no AI values
  and asks nothing (stored); a second dismiss finds no open rows and completes
Item not new -> 409 item_closed; nothing written
```

**S5 — Sentiment field mode change**

```text
Hub administrator -> Backend: PUT /api/v1/ai/field-modes/capture-item/sentiment {mode, privacySignOff?}
Backend: F-019 role check (hub administrator only); auto -> 422 auto_not_available (SM-05)
Backend: mode suggest:
  simulation environment (profile mode simulated and environment developer or simulation):
    privacySignOff {signer, date, reference} recorded by the administrator; any empty part -> 400 (SM-03);
    all parts non-empty -> allowed; stored on the row (SM-02)
  outside simulation (sandbox, live) -> 422 privacy_sign_off_required whatever is entered or left out;
    nothing changes, refusal logged (SM-02, SM-03; narrowed by plan feedback 2)
Backend -> CON-08: update srih_aifieldmode row, as the user; settings-change entry with old and new value hashes and
         signOffReference (SM-04)
Backend --> 200; the next proposal request reads the new mode (no release)

Failure paths:
No row for capture-item sentiment -> reads off (SM-01; seed writes an explicit off row)
Not a hub administrator -> 403, logged; store down -> 503, mode unchanged
```

**S6 — Faults (assistant mock, F-002 fault modes, CON-11 rules unchanged)**

```text
Scenario engine -> mock control: PUT /v1/mock-runs/{runId}/fault {down | slow | throttled | bad_data | duplicate}
down       -> 503 -> CON-11 retries once -> unavailable -> 200 not_available (ai_unavailable); nothing stored
slow       -> 10,000 ms per attempt; budget 28,000 ms -> timeout -> 200 not_available (timeout)
throttled  -> 429 Retry-After 30 s >= time left -> throttled at once -> 200 not_available (throttled)
bad_data   -> malformed stream, no end event -> bad_data -> 200 not_available (bad_data)
duplicate  -> every activity twice -> one srih.captureProposal value -> 200 shown; one set of rows; one AI query entry

Failure paths:
Five failures in a row (timeout, unavailable, throttled) -> breaker open 30 s -> not_available at once, no call
404, 500, connection refused -> not retried -> not_available
```

**S7 — Mock start and seed**

```text
npm run generate -> pack 2.17.0: ai-capture-cases.ts builds the AI capture cases from capture-plan.json and test-plants.ts;
  ai-capture-answer-key.json written before each case's text; sys-009.json captureProposals[] built from the key
  (scripted differences for hard cases; extraActivities for traps); ai-capture-prompts.json for the sandbox
npm run start:local -> part assistant-mock (127.0.0.1:3447) loads sys-009.json; assertSeedPackVersion (AST-10)
CON-11 -> mock: event srih.captureProposalRequest
Mock (AST-13): sourceFingerprint = SHA-256(sourceKind, subject, from-or-organiser address, sentAt-or-startsAt);
  match -> scripted reply minus fields not in requestedFields, plus extraActivities; no match -> no srih.captureProposal
Mock field log: field names and classes received, request id, outcome; never text

Failure paths:
Seed of another pack version -> the mock refuses to start; npm run start:local exits unsuccessfully
Seed fails ai-capture-seed.schema.json -> generation fails; no pack written
```

### 26.5 Processing locations added by F-020

| Component | Region | In Australia? |
|---|---|---|
| BFF capture AI module, CON-11 connector | existing backend (F-011 Australian region when hosted); workstation or CI now | Yes |
| SYS-009 Copilot Studio agent and models (sandbox only) | not recorded (catalogue placeholder; spec OI-04) | Unknown: CON-11 refuses sandbox and live until recorded Australia |
| Assistant mock | loopback, port 3447 | Yes (synthetic only) |
| Outlook mail and calendar reads | as F-017 (catalogue placeholder) | Per F-017 |
| AI Suggestion log, capture item, field modes, commitments | Dataverse, Australia geography | Yes |
| AI query entry | F-006, F-008 (SYS-011) | Yes |
| Pack generator, answer key, scoring run | repository or workstation | Yes |
| Build-time content writer (coding agent) | outside Australia; no hub data (WVR-002) | No; covered by WVR-002 |

### 26.6 Rollback (F-020)

Revert the F-020 merge commit, then `npm run generate` to rebuild pack 2.16.0 and its seeds. This removes the two doors, the
CON-11 operation, the mock answers, the screen parts, the generator module and the CR-F020-01 to CR-F020-08 changes
together. It also returns the sentiment default to F-019's. `aiProposal` and the sign-off columns are optional; rows
written in a simulated run disappear with the run. In a real store, existing log rows stay (no delete). Before the
revert, a person runs `finishCaptureFollowUps` for each owner with an item in `confirming`. The hub administrator can
switch AI off without a release; the proposal door then answers `switched_off`.

### 26.7 As built: where the code differs from 26.1 to 26.6 (T075, 10 Dec 2026)

The components, the three trust boundaries (TB-A, TB-G, TB-H) and the seven sequences S1 to S7 above match the finished doors
(`proposal-door.ts`, `confirm-ai-part.ts`, `follow-ups.ts`, `dismiss-capture.ts`) and the connector, with these differences.
The code and its tests are the authority; the plan documents are not edited (they are listed in `implementation-notes.md`).

- **S1, the claim.** The `requested` state also holds `requestedOn` and `fromVersion` (the item's version the claim replaced).
  Confirm and Discard sent with the version read before the claim are accepted while the state is `requested` (T062), so the
  review never has to wait; the reply that arrives afterwards is thrown away as `discarded_item_closed` (FR-008).
- **S3, the wire shape of the refusals.** `ai_values_unresolved`, `ai_outcome_mismatch` and `ai_value_unknown` are not wire
  codes: each is a 400 `bad_request` with `field: "ai"` and a plain-text `detail` (for example "Decide on each AI suggestion
  before saving"). `commitments_not_allowed` and `sentiment_masked` are refusals the access log records as `action_not_allowed`.
  A commitment F-021 refuses at phase 2 is not made, its row is recorded `rejected`, and the run counts it in `refused`.
- **S3, phase 2** runs straight after the confirm and again from the session tick through `POST /capture/ai-follow-ups/runs`
  (`finishCaptureFollowUps`).
- **Observability (T069).** Text sequence for the log lines, which carry ids, outcome words and counts and never a source,
  value, name or note:

```text
Web -> Backend: POST .../proposal   (X-Request-Id = correlation id of the call)
Backend: refusal before any request (401, 403, 404, 429, 400)
  -> one line {source: capture-proposal-door, correlationId, result: <problem kind>}; F-006's access log holds the
     correlation id for a refusal it logs (403); a 404 for another user's item is not logged there (F-018's rule)
Backend: proposal request made, or declined for a reason of its own
  -> one line {source: capture-proposal, requestId, correlationId, outcome: <AI query entry word>}
  -> one AI query entry whose request id is the same requestId (T-RID-01)
Backend: at the end of every call
  -> one line {source: capture-proposal-door, correlationId, result: <view state or problem kind>}
Web -> Backend: POST /capture/ai-follow-ups/runs
Backend: one line {source: capture-follow-ups, correlationId, state, finished, stillWaiting, refused}

Failure paths:
An id that is not a plain identifier (A-Z, a-z, 0-9, _ . : -, up to 64) is written as "invalid", so free text cannot get in
A follow-up run asked while another runs -> state running, counts 0; a rising stillWaiting or refused marks a stuck item
Access log not writable -> 503 log_unavailable; the request's line says log_unavailable; nothing stored
```

- **S5.** The sign-off reference is written into the access log `detail` under the existing `action` key
  (`action=sign_off_ref:<reference>`), because F-006's detail keys are fixed (SM-04 names a `signOffReference` detail; a change
  request is needed if a key of its own is wanted). The environment `live` cannot be loaded, so only `developer`, `simulation`
  and `sandbox` are tested.
- **26.5, processing locations.** Unchanged. `check_residency.py` (10 Dec 2026): 0 region problems; SYS-009 and 11 other systems
  have no recorded location, so CON-11 still refuses sandbox and live (T-MODE-01). `check_graph_scopes.py`: 0 problems; F-020
  adds no Graph scope.
- **ADR status for their owner** (not edited here): ADR-F020-01 to ADR-F020-05 stand as built and may move from Proposed to
  Accepted; ADR-F020-02 (a claim in the item's column) gained the `fromVersion` field above.

### 26.8 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/plan.md` | plan stage | see G3 pack |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | see G3 pack |
| `specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml` | 1.0.0 | see G3 pack |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` | port 1.3.0 delta | see G3 pack |
| `specs/020-ai-capture-inbound/architecture/` (ADR-F020-01 to 05, change-requests) | plan stage | see G3 pack |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | see G3 pack |

## 27. F-033 migration, OneNote import, knowledge sessions and Excel export (proposal, plan stage)

**Source**: `specs/033-migration-import-and-knowledge/plan.md`, ADR-F033-01 to ADR-F033-07, CR-F033-01 to CR-F033-07,
contracts `migration-bff.openapi.yaml` (24 operations), `onenote-graph.openapi.yaml`, `excel-graph.openapi.yaml`,
`notes-workbooks-ports.md` and `migration-screens-ui.md`. **Status**: Proposal for G3; simulated mode only.

### 27.1 Context (delta)

```text
  Data steward (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse
                                                                    --CON-07 as the user--> SYS-022 Excel (own drive)
  Hub user (browser)     --HTTPS, user token--> Backend-for-frontend --CON-06 as the user--> SYS-005 OneNote (own notebooks)
                                                                    --CON-07 as the user--> SYS-022 Excel (own drive, export)
                                                                    --CON-05 as the user--> SYS-004 SharePoint (documents)
```

New for F-033: two external systems reached for the first time (SYS-005 OneNote, read only; SYS-022 Excel, read and
write in the user's own drive), both delegated as the signed-in user. No application permission, no service identity,
no direct call from the browser. The AI assistant (SYS-009) is **not** reached by F-033 until F-020 merges
(DEC-F033-01).

### 27.2 Containers (delta)

```text
Web app
  features/migration/*  (UI-01 Migration review list, UI-02 start dialog, UI-03 batch page, UI-04 exception actions)
  features/knowledge/*  (UI-05 OneNote import dialog, UI-06 OneNote capture item, UI-07 sessions list, UI-08 session page)
  shared/export/*       (UI-09 Export to Excel, UI-10 Refresh) in F-013 RecordList slots.export (CR-F033-04)
Backend-for-frontend
  migration/*  (routes; stage, check, act, load, reconcile, sign-off steps; csv-reader.ts; templates.ts; matching.ts)
  onenote/*    (routes, import-step.ts, notes-gateway.ts)                    --> CON-06 connectors/onenote-notes
  knowledge/*  (routes, sessions.ts, proposals.ts, proposal-source.ts seam; unbound until F-020)
  exports/*    (routes, export-lists.ts, blank-workbook.ts, workbooks-gateway.ts) --> CON-07 connectors/excel-workbooks
    --> F-006 decideAction (+ migration, knowledge-session, spot-check, session-participant; CR-F033-02)
    --> F-014 / F-016 writes, F-018 capture items (+ onenote-page; CR-F033-03), F-007 storeDocument --> CON-08, CON-05
Data (SYS-006, CR-F033-01): srih_migrationbatch, srih_migrationrow, srih_knowledgesession, srih_sessionproposal
Mocks (test only, never deployed)
  mocks/onenote-notes   https://127.0.0.1:3453 (rules ON-01 to ON-06), replaces the generic mock-SYS-005 part
  mocks/excel-workbooks https://127.0.0.1:3454 (rules XW-01 to XW-07), replaces the generic mock-SYS-022 part
Synthetic data: pack 2.18.0; seeds sys-005.json, sys-022.json; answer-key/migration-answer-key.json (CR-F033-06)
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides with F-006). **B2** backend ↔ CON-08 and
CON-05 as the signed-in user (existing). **B3 (new)** backend ↔ CON-06 ↔ Graph OneNote, delegated `Notes.Read`
(proposed, OI-01); owner-only pages; content treated as data. **B4 (new)** backend ↔ CON-07 ↔ Graph drive and
workbook, delegated `Files.ReadWrite` (proposed, OI-01); `/me/drive` only; only `general` and `general-personal`
columns written (Q5 interim A).

### 27.3 Data flows

1. ARIA CSV text in the request body (≤ 2,000,000 characters; body limit 2,100,000) → `csv-reader` → template mapping → staging rows (mapped fields only) with
   the batch scope and sensitivity.
2. S&E spreadsheet → CON-07 `readTable` from the steward's own drive (allowed columns only; comments and status colour
   not read) → staging rows.
3. Check step → required fields, F-014 `likelyDuplicates` over readable records, organisation match → row results.
4. Load step (spreadsheet batch first) → F-014 / F-016 writes as the steward, `source` and `verified` from the batch;
   conflict lines recorded; held values unchanged except gap-fill.
5. OneNote listing → capture items holding reference, title and changed time only; on confirm → page read again →
   interaction (F-016) + document (F-007).
6. Session → transcript document (F-007, parent session) → proposals (seam; `ai_unavailable` today) → participant
   decisions → F-014 / F-016 writes.
7. Export → `exportRows` (the list's scoped query) → class filter → CON-07 `writeListTable` into the user's own
   workbook; `record.export` event; alert above 500 rows.

### 27.4 Text sequences (each with its failure path)

**S1 — Stage an ARIA file**

```text
Web app -> Backend: POST /api/v1/migration/batches (CSV text, template, scope, sensitivity; X-Request-Id, Idempotency-Key)
Backend -> F-006: decide migration (data_steward, scope held)
Backend: body <= 2,100,000 chars; csv-reader; <= 1,000 rows, <= 60 columns; template columns present
Backend -> CON-08: create srih_migrationbatch (staged) and one srih_migrationrow per row (mapped fields only)
Backend -> F-006: access-log entry; change-log entries
Backend --> Web app: 201 MigrationBatch

Failure paths:
Not a steward -> 403 + access log; scope not held -> 404 (one body)
Too large -> 413; too many rows or columns, or a required column missing -> 400 naming the field; no batch
Same Idempotency-Key from another user -> refused and logged; no kept reply
Store down / slow / bad data -> 503 unavailable; throttled -> 429 Retry-After; no batch created
```

**S2 — Stage the S&E spreadsheet through CON-07**

```text
Web app -> Backend: POST /api/v1/migration/batches (template se-contacts, workbook path, table)
Backend -> F-006: decide migration
Backend -> CON-07 readTable (steward's token; path in /me/drive; allowed columns only)
CON-07 -> Graph (mock 3454): getItemByPath, listTableColumns, listTableRows (500 per page)
Backend -> CON-08: batch + rows
Backend --> Web app: 201 MigrationBatch (discardedColumns: Comments, Status colour)

Failure paths:
Workbook or table not in the steward's drive -> 404 (same as missing)
More than 2,000 rows or 60 columns -> 400 too_large
CON-07 unavailable / timeout -> 503 unavailable; throttled -> 429 Retry-After; no batch
```

**S3 — Check step**

```text
Web app -> Backend: POST /api/v1/migration/batches/{batchId}/check (If-Match)
Backend -> F-006: decide migration
Backend -> CON-08: next unchecked rows (step size, DEC-F033-06)
Backend -> F-014: likelyDuplicates over records the steward may read; organisation match
Backend -> CON-08: update rows (checkResult, exceptionReason, outcome, reason, match)
Backend --> Web app: 200 MigrationBatch (checking | checked)

Failure paths:
Batch signed off -> 409 batch_closed; stale If-Match -> 412
Store fails part way -> 503; rows already checked keep their result; the next call continues
A match only among hidden records -> the row is "new"; nothing about the hidden record is returned
```

**S4 — Steward action and load**

```text
Web app -> Backend: POST .../rows/{rowId}/action (accept | merge | reject; If-Match; Idempotency-Key)
Backend -> F-006: decide migration -> CON-08 update row -> access log
Web app -> Backend: POST /api/v1/migration/batches/{batchId}/load (If-Match)
Backend: every exception acted on? spreadsheet batch for the scope loaded first?
Backend -> F-014 / F-016: create or merge as the steward (source, verified) -> CON-08
Backend -> CON-08: row outcome loaded | merged | rejected; conflict lines
Backend --> Web app: 200 MigrationBatch (loading | loaded)

Failure paths:
Open exception -> 409 exceptions_open; ARIA people before the spreadsheet -> 409 spreadsheet_first
Store down part way -> 503; the next load call resumes per row with no duplicate (once())
Write outcome unknown -> 503 outcome_unknown; the resume reads the store before writing
```

**S5 — Reconcile and sign off**

```text
Web app -> Backend: GET .../reconciliation -> counts per table (source, loaded, merged, rejected, balanced)
Web app -> Backend: POST .../sign-off (If-Match) -> F-006 decide -> CON-08 batch signed-off (who, when) -> access log
Backend --> Web app: 200 MigrationBatch (signed-off)

Failure paths:
Not balanced -> 409 not_balanced; already signed off, or any later change -> 409 batch_closed
```

**S6 — OneNote import**

```text
Web app -> Backend: GET /api/v1/onenote/notebooks -> CON-06 listOwnNotebooks (user's token) -> Owner notebooks only
Web app -> Backend: POST /api/v1/onenote/imports (notebook or section refs; Idempotency-Key)
Backend -> CON-06: listSections, listPages (parentNotebook userRole Owner)
Backend -> F-018: one capture item per new page (onenote-page; ref, title, changed time; no text)
Backend --> Web app: 200 import result (imported, already-imported, notImported with reason)

Failure paths:
Notebook shared, not owned -> 404 (same as missing); no content request
Page bad data -> notImported bad_data; the step continues
CON-06 throttled -> waits Retry-After within budget, else 429; down -> 503; items already created stay, a rerun skips them
```

**S7 — Confirm a OneNote capture item**

```text
Web app -> Backend: F-018 confirm (capture item, interaction fields)
Backend -> CON-06 readPage (owner's token) -> text
Backend -> F-007 storeDocument (scope and sensitivity folder) -> F-016 create confirmed interaction (document linked)
Backend --> Web app: 200 confirmed

Failure paths:
Page gone or no longer owned -> 404; nothing created
Document store fails -> 503; no interaction created; a repeat confirm stores the document once (once())
Dismiss -> keeps status and reference only; content never read
```

**S8 — Knowledge session with the AI unavailable**

```text
Web app -> Backend: POST /api/v1/knowledge-sessions (data_steward or se_lead) -> CON-08 session planned
Web app -> Backend: POST .../step (held); POST .../document (<= 210,000 chars) -> F-007 storeDocument (parent session)
Web app -> Backend: POST .../proposals -> ProposalSource (unbound until F-020)
Backend --> Web app: 503 ai_unavailable; session unchanged with its document
User adds records by hand through F-014 / F-016; steward spot-checks; facilitator closes

Failure paths:
Role not allowed -> 403 logged; document too large -> 413
Decision by a non-participant -> 403 logged; issue or state-of-play accept -> 409 not_available_yet
Close with open proposals -> 409 proposals_open; without spot-check -> 409 spot_check_missing
```

**S9 — Export a list to Excel**

```text
Web app -> Backend: POST /api/v1/exports (listId, filters, sort; Idempotency-Key)
Backend -> F-006: decide export (FS 2.2 roles; engager only own saved views)
Backend -> exportRows (the list's scoped query as the user) -> <= 10,000 rows
Backend: keep general and general-personal columns; name the rest in SRIHAbout
Backend -> CON-07 writeListTable (own drive; blank workbook if missing; session; clear; write; table)
Backend -> F-006: access log (list, record ids); record.export event (rows) -> F-008 alert when rows > 500
Backend --> Web app: 200 ExportResult (path, rows, left-out columns)

Failure paths:
No export right -> 403 + access log; more than 10,000 rows -> 409 too_many_rows; nothing written
Workbook exists and replacing not confirmed -> 409 refresh_overwrites
CON-07 fails part way -> 503 outcome_unknown (the workbook may be part-written; the next refresh rewrites it)
Log write fails -> 503 log_unavailable; nothing written
```

**S10 — Refresh a workbook**

```text
Web app -> Backend: POST /api/v1/exports/refresh (listId, confirmReplace true)
Backend -> CON-07 readTable SRIHAbout (own drive) -> list id and filters -> checked against the registry and rights
Backend -> exportRows as the user now -> CON-07 writeListTable (replaceExisting) -> access log, record.export
Backend --> Web app: 200 ExportResult

Failure paths:
Workbook missing in the user's drive -> 404; confirmReplace false -> 409 refresh_overwrites
Tampered SRIHAbout -> 400; nothing written
Scope lost since the export -> those rows removed by the rewrite
```

**S11 — Start the mocks**

```text
npm run start:local -> parts ... outlook-calendar -> onenote-notes (3453) -> excel-workbooks (3454)
Each mock: loadMockSeed (pack 2.18.0) -> re-base dates -> TLS 1.2 -> ready

Failure paths:
Seed of another pack version -> the mock refuses to start; the start command reports the part as failed
Port in use -> part failed; override ONENOTE_NOTES_MOCK_PORT / EXCEL_WORKBOOKS_MOCK_PORT
```

### 27.5 Processing locations added by F-033

CON-06 and CON-07 run inside the backend-for-frontend (Australia, F-011 hosting); each refuses to build unless its
`*_PROCESSING_LOCATION` is `Australia`. SYS-005 and SYS-022 are in the client's Microsoft 365 tenant; their catalogue
residency is a placeholder (OI-03), so only simulated mode is used until a person confirms it. Mocks run on loopback.

### 27.6 Rollback (F-033)

Set `MIGRATION_ENABLED`, `ONENOTE_IMPORT_ENABLED`, `KNOWLEDGE_SESSIONS_ENABLED` and `EXPORTS_ENABLED` to false (doors
answer 403 `NotAllowed` and log the refusal; screens hidden); revert the F-033 merge commits with CR-F033-01 to CR-F033-07; run
`npm run generate` to rebuild pack 2.17.0. The four new tables keep their rows (read by nothing) until a person decides
to remove them. Workbooks already exported stay in users' drives (threat model RR-02). Owner: tech lead.

### 27.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `specs/033-migration-import-and-knowledge/plan.md` | plan stage | see G3 pack |
| `specs/033-migration-import-and-knowledge/contracts/migration-bff.openapi.yaml` | 1.0.0 | see G3 pack |

### 27.8 As built (T103, implement stage)

**Status**: the sequences S1 to S11 above were checked against the code at the implement stage. **Observed**: each file below
exists and holds the step named; the failure paths of S1 to S10 are the tests named in the second column. Simulated mode only.

| Sequence | Code (built) | Failure paths shown by |
|---|---|---|
| S1 Stage an ARIA file | `services/bff/src/migration/stage.ts`, `csv-reader.ts`, `templates.ts` | `tests/system/migration-stage.test.ts`, `tests/unit/migration-csv-reader.test.ts` |
| S2 Stage the S&E spreadsheet | `migration/stage.ts` with `services/bff/src/exports/workbooks-gateway.ts`, CON-07 `readTable` | `tests/contract/workbooks-connector-read.test.ts` |
| S3 Check step | `migration/check.ts`, `matching.ts` | `tests/system/migration-check.test.ts`, `tests/security/migration-match-secrecy.test.ts` |
| S4 Steward action and load | `migration/act.ts`, `load.ts` | `tests/system/migration-load.test.ts` |
| S5 Reconcile and sign off | `migration/reconcile.ts`, `sign-off.ts`, `audit.ts` | `tests/system/migration-reconcile.test.ts`, `migration-audit.test.ts` |
| S6 OneNote import | `services/bff/src/onenote/import-step.ts`, `notes-gateway.ts`, `onenote-doors.ts` | `tests/system/onenote-import.test.ts` |
| S7 Confirm a OneNote capture item | `services/bff/src/capture/` (`onenote-page` source type, CR-F033-03) | `tests/system/onenote-capture-confirm.test.ts` |
| S8 Knowledge session, AI unavailable | `services/bff/src/knowledge/` (`sessions.ts`, `proposals.ts`, `decide.ts`, `proposal-source.ts`, `knowledge-doors.ts`) | `tests/system/knowledge-ai-unavailable.test.ts`, `knowledge-session.test.ts`, `knowledge-proposals.test.ts` |
| S9 Export a list | `services/bff/src/exports/export-step.ts`, `export-lists.ts`, `blank-workbook.ts` | `tests/system/export-lists.test.ts`, `export-log-alert.test.ts` |
| S10 Refresh a workbook | `exports/export-doors.ts`, `export-step.ts` | `tests/system/export-refresh.test.ts` |
| S11 Start the mocks | `scripts/local-system/system-definition.ts` | `tests/system/notes-workbooks-started.test.ts` |

Deltas from the plan-stage text:

- **Connector framework (T092, T093).** CON-06 and CON-07 share `connectors/shared/call-guard.ts`: the per-user limiter first, then the
  breaker, then attempts cut off at 8 s and repeated twice at most (reads: throttled, unavailable, timed out; writes: throttled only),
  inside a 30 s budget, never sooner than `Retry-After`. `health()` is a TLS connect and the breaker state.
- **One request id (T094).** The backend's `X-Request-Id` goes to each connector as `client-request-id`, and each connector writes one
  payload-free diagnostic line (`source` `onenote-notes-connector` or `excel-workbooks-connector`) to standard output beside the backend's own.
- **Area doors.** A plain conflict (no detail, no field) on an area door is sent as 412 (`services/bff/src/server.ts`); the session and
  proposal doors are in `knowledge/knowledge-doors.ts`, not `knowledge/routes.ts`.
- **Screens.** The UI-01 to UI-10 components are built; the routes and navigation items for the migration and knowledge screens are
  held (T053, T055, T087): the navigation catalogue is a human-owned, shared fixture, and adding the items needs F-010 changes.
- **Ring-fence probe.** The seven F-033 read doors have probe ids and calls (`mocks/ring-fence-probe/door-registry.ts`).

**Processing locations and rollback**: unchanged from §21.5 and §21.6 (no new service, region or model).

## 30. F-035 activity feed and light social features (built in simulated mode; awaiting G5)

**Source**: `specs/035-activity-feed-and-light/plan.md`, ADR-F035-01 to ADR-F035-03, CR-F035-01 to CR-F035-06,
contracts `activity-bff.openapi.yaml` (10 operations) and `activity-screens-ui.md`. **Status**: Checked against the code at
the implement stage (T081); simulated mode only. The differences from the plan's text are listed here (**Observed** in the
files named; sequence S1 to S7 are exercised by the system tests `activity-feed`, `activity-follow`, `activity-mention`,
`activity-noted`, `activity-record`, `activity-faults` and `activity-change-history` under `tests/system/`):

- The five write doors are in three files, not one: `api/activity-write-doors.ts` (follow, stop following), `api/activity-mention-doors.ts`
  (`sendMention`) and `api/activity-noted-doors.ts` (noted); `listFeed`, `listRecordActivity` and `listColleagues` are in `api/activity-doors.ts`; `getRecordSocial` and `listFollowing` in `api/activity-social-doors.ts`.
- S4: a mention saves one row per reached colleague, not one change set; a colleague already reached the same Canberra day keeps the
  first row and its `mentionKey`. A not-sent outcome is written to the F-006 access log (who, when, request id, refusal receipt;
  no name and no value) **before** any row, and never to the change history (a history entry is a row the colleague could read,
  FR-008); see `implementation-notes.md`, "Decisions taken by default".
- The navigation item `feed` **is built** (CR-F035-05 A and B, DEC-F035-COORD-01, 11 Dec 2026): F-010's environment-profile contract
  and shell answer key now allow 16 rows, the eight profile fixtures list `feed` for the six business roles, and the page registers
  as a feature page that owns its sub-paths (`/feed/following`, `/feed/for/<kind>/<id>`). Checked by `tests/e2e/activity-feed.spec.ts`.
- Sequence to test (each system test passes, **Observed** 11 Dec 2026): S1 `activity-feed.test.ts`; S2 `activity-record.test.ts`;
  S3 `activity-follow.test.ts`; S4 `activity-mention.test.ts`; S5 `activity-noted.test.ts`; S6 `activity-change-history.test.ts` and
  `activity-writes-doors.test.ts`; S7 `activity-mention.test.ts` (the colleague search).
- The pack's soft-deleted commitment has its F-035 change as an activity row (`A57`), not a history row, so F-021's commitment page
  keeps the history count its own key names (DEC-F035-COORD-02).
- The "Activity" tab is registered for person, organisation, commitment and issue pages; a commitment page gains a "Details" tab
  strip as a result (CR-F035-04 C).

### 30.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
```

New for F-035: the activity doors (5 read, 5 write), four tables in SYS-006 (`srih_activities`, `srih_follows`,
`srih_mentions`, `srih_notedmarks`), one widened F-006 rule (`x-party-columns`). No new external system, service
identity or direct call from the browser. Teams (SYS-003, CON-04) and Outlook mail (SYS-002, CON-02) are **not** reached:
mentions stay in the hub; delivery by Teams or mail is F-032's.

### 30.2 Containers (delta)

```text
Web app
  features/activity/* (FeedPage /feed, FollowingPage /feed/following, RecordActivityPage /feed/for/<kind>/<id>,
                       RecordActivityTab, FollowAction, MentionAction, NotedBy)
  shared/feed/* (FeedCard, NotedToggle, RelativeTime, ColleaguePicker, feed-words.ts) — shared with F-031, F-032
  shared/records/record-header-actions.ts: registerRecordHeaderAction (CR-F035-04 A)
  features/register/PersonRecordPage, OrganisationRecordPage; features/commitments/CommitmentRecordPage:
                       draw registered tabs and header actions (CR-F035-04 B, C)
  navigation item "feed" under My work (CR-F035-05)
Backend-for-frontend
  api/activity-doors.ts (listFeed, listFollowing, listColleagues, listRecordActivity, getRecordSocial)
  api/activity-write-doors.ts (followRecord, stopFollowing, sendMention, markNoted, removeNotedMark)
    --> activity/* (feed-window, record-set, feed-sources, feed-merge, item-access, feed-items, noted-views,
                    mention-send, colleagues, activity-ids)
    --> F-006 access-reads / access-changes / access-logging-steps --> CON-08
  activity/activity-writes.ts: activityWriteOf — called inside the change sets of
    api/register-write-doors.ts, register-owner-doors.ts (F-014), interactions/confirmed-write.ts (F-016, F-018),
    commitment-write-doors.ts removeCommitment (F-021)  (CR-F035-03)
packages/canonical-model: + activity, follow, mention, noted-mark schemas (CR-F035-01 A)
packages/access-model: + x-party-columns (owner-only widened), rights party-is-caller / actor-is-caller (CR-F035-02)
Mocks
  records mock: + RS-36 (srih_activities, srih_mentions create and read only), RS-37 (party-only rows on
                srih_follows, srih_mentions, srih_notedmarks) (CR-F035-01 C)
  ring-fence probe: + five read door ids (CR-F035-02 E)
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides with F-006). **B2** backend ↔ CON-08 as
the signed-in user (store row security; party-only rows; append-only on activities and mentions; the mock applies its
copy). No new boundary. The generic record doors of F-013 refuse the four new tables (CR-F035-02 D).

### 30.3 Data flows

1. Feed: followed and owned records (each ≤ 500) read as the user → five sources (activity entries, commitment history,
   overdue worked out, mentions to the user, the user's own mentions) read by keyset from the Canberra window start →
   each item's records read as the user, unreadable dropped → merge newest first → page of ≤ 100 with a cursor.
2. Record activity: record read as the user first (hidden → 404) → its sources → items as in flow 1.
3. Follow: record read as the user → F-006 create with `party-is-caller` → change logged → UUID v5 row.
4. Mention: record read as the caller → each colleague checked with `accessOfNamedUser` + `mayOpen` → rows for reached
   colleagues; not-sent outcomes in the access log only, never with a reason.
5. Noted: item's records read as the caller → mark row (party-only to noter and item author) → "Noted by" lists noters
   who may still open the record.
6. A change in F-014, F-016, F-018 or F-021: the owning door adds one activity row (field names only, opinion names
   dropped) to its change set; both saved or neither.

### 30.4 Text sequences (each with its failure path)

**S1 — Open the feed**

```text
Web app -> Backend: GET /api/v1/activity/feed?filter=all&pageSize=20 (token, X-Request-Id)
Backend -> F-006: decide view
Backend -> CON-08: follows of the user, owner assignments (as the user; <= 500 each)
Backend -> CON-08: activities, commitment-history, commitments due, mentions (whereIn <= 100; orderBy; after window start)
Backend -> CON-08: each named record read as the user; items without them dropped
Backend --> Web app: 200 FeedPage (items, nextCursor, windowStart, complete)
Failure paths: store down/slow -> 503 with F-013 read words, "Try again"; throttled -> 429 Retry-After;
  log unavailable for a ring-fenced read -> 503 log_unavailable; bad cursor -> 400 field cursor.
```

**S2 — A record's activity**

```text
Web app -> Backend: GET /api/v1/activity/records/{kind}/{id}
Backend -> CON-08: read the record as the user (hidden or missing -> one 404 body)
Backend -> CON-08: its activities / commitment history; related records read as the user
Backend --> Web app: 200 FeedPage
Failure paths: 404 one body; store faults as S1.
```

**S3 — Follow and stop following**

```text
Web app -> Backend: PUT /api/v1/activity/records/{kind}/{id}/follow (Idempotency-Key)
Backend -> F-006: decide again before any kept reply; read the record as the user
Backend -> F-006: decideAction create follow (party-is-caller); withChangeLogged
Backend -> CON-08: createRecord(callerId = UUID v5 of user + record)
Backend --> Web app: 200 FollowResult (following = true, since)
DELETE same path -> updateRecord following = false, stoppedOn set (the row is never archived or deleted; R-06) -> 200 FollowResult
Failure paths: hidden record -> 404, nothing saved; time-out after send -> outcome_unknown, retry gives one row;
  a role that may not view business records -> 403 not_allowed; same key with another body -> 409.
```

**S4 — Send a mention**

```text
Web app -> Backend: GET /api/v1/activity/colleagues?q=... (internal hub users, <= 20)
Web app -> Backend: POST /api/v1/activity/records/{kind}/{id}/mentions (colleagues <= 10, Idempotency-Key)
Backend -> CON-08: read the record as the caller
Backend -> F-014: accessOfNamedUser + mayOpen per colleague (groupsOfNamedUser undefined -> not sent)
Backend -> F-006: refuseLogged for each not-sent colleague (no reason to the caller), BEFORE the store call
Backend -> CON-08: applyChangeSet of mention rows (UUID v5 per colleague, record and Canberra day)
Backend --> Web app: 201 MentionResult (sent, notSent names)
Failure paths: 0 or 11 colleagues, or the caller named -> 400 field colleagues; log unavailable -> 503, no mention row
  written (the log comes first); change set fails after the log -> nothing sent, F-013 save words, and the refusal
  entries stay in the access log (they record what was decided; a retry logs them again, TS-11).
```

**S5 — Mark noted and "Noted by"**

```text
Web app -> Backend: PUT /api/v1/activity/items/{itemKind}/{itemId}/noted (Idempotency-Key)
Backend -> CON-08: read the item's records as the caller (hidden -> 404)
Backend -> F-006: decideAction create noted-mark (party-is-caller); withChangeLogged
Backend -> CON-08: createRecord (UUID v5 of user + item; parties notedBy, itemAuthor)
Backend --> Web app: 200 MarkResult
Author's later read: marks (party-only) -> noters who may still open the record -> notedBy names and dates
Failure paths: own item -> 400 field item (FR-007); store fault -> toggle returns to its earlier state with F-013 words.
```

**S6 — A change writes its activity entry**

```text
Web app -> Backend: an existing write door (e.g. register edit, owner change, interaction confirmed, commitment removed)
Backend -> F-006: the door's own decision and change log (unchanged)
Backend: activityWriteOf(change) -> one activity row as the user (field names only; opinion dropped)
Backend -> CON-08: applyChangeSet(change + activity row)
Failure paths: change set refused or fails -> neither saved, the door's existing words. Exception (R-03): when an
  interaction's writes and entries pass 60, the entries go in separate sets of 2 to 60 written first and the
  interaction's own set last; if any set fails past its retries the interaction is not saved, the written entries stay
  hidden, and the next door call derives the same entry ids and writes none again (OI-F035-11, decided).
```

**S7 — The colleague picker**

```text
Web app -> Backend: GET /api/v1/activity/colleagues?q=ab (2 to 100 characters)
Backend -> F-009/F-014: internal hub users, not the caller, not leavers; <= 20 by name
Backend --> Web app: 200 colleagues (HubUserRef)
Failure paths: q too short or long -> 400 field q; directory unreadable -> 503.
```

### 30.5 Processing locations

As §3: browser and backend on loopback (hosting F-011); the four tables in SYS-006 per the integration catalogue. No new
region, service or model.

### 30.6 Rollback

Revert the F-035 merge commits (the six CRs with them) and run `npm run generate` to rebuild the base pack (2.26.0, or the base pack current at the time). The four tables
keep any rows saved while F-035 was live; nothing reads them after the revert, and a person decides whether to drop
them. The F-014, F-016, F-018 and F-021 doors stop writing entries. Revert F-022, F-031 or F-032 first if they have
merged and call `activityWriteOf` or `feed-words.ts`.

### 30.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/035-activity-feed-and-light/spec.md` | G2-approved | `eb18ffd30520` |
| `specs/035-activity-feed-and-light/plan.md` | plan stage | see G3 pack |
| `specs/035-activity-feed-and-light/contracts/activity-bff.openapi.yaml` | 1.0.0 | see G3 pack |

## 29. F-034 Administration (built in simulated mode; checked against the code at T040)

**Numbering:** section 22 before the base merge (11 Dec 2026). F-024 holds section 22 on the base and sections 23 to 26 are
taken by F-027, F-037, F-040 and F-020; F-033, F-035 and F-015 stage sections 27 and 28 at the same time, so F-034 takes 29.

**Source:** `specs/034-administration/` (spec approved at G2, `b3e4a85065f0`; plan, data model, contracts, ADR-F034-01 to ADR-F034-07, CR-01 to CR-15). Identifiers (lists, setting keys, kinds, measure ids, rules RS-20 to RS-23, test ids) are those of the F-034 data model. **CR-03 (interaction types and rating values) was accepted at plan feedback 1.**

### 29.1 Context (delta)

```text
 Hub administrator (browser)                      SRIH Compliance Reviewer (browser)
    | Admin (Care)                                    | Access report (Care)  [new item, CR-07]
    v                                                 v
 Web app: features/admin (Reference lists | Settings | Usage | Success measures | [AI field modes: registry, hidden])
          features/access-report
    | HTTPS, hub bearer, X-Request-Id (/api) or x-correlation-id (/bff)
    v
 Backend-for-frontend
    |-- F-014 reference-value doors (extended, CR-06) --as the user--> CON-08 --> srih_role, srih_stakeholdergroup,
    |                                                                    srih_topic, srih_category,
    |                                                                    srih_interactiontype, srih_ratingvalue (CR-03)
    |-- F-014 register list (retiredRolesSeen, CR-13) and F-013 record doors (referenceNames, CR-15) --as the user--> CON-08
    |-- F-034 doors: settings (3), usage, success measures, manual results
    |        --as the user--> CON-08 --> srih_setting, srih_measureresult
    |        --service identity, count-only--> CON-08 $count --> capture items, AI suggestions, commitments, weekly activity
    |-- GET /api/me (F-004) --service identity, create only--> srih_weeklyactivity (held-business-role, opened) [CR-10]
    |-- after the directory pick-up (F-009) --service identity, create only--> srih_weeklyactivity (held-business-role) [CR-09]
    |-- F-008 GET /bff/v1/security/access-report (unchanged) --> elevation records
    |-- F-006 access log (service writer): oldValue/newValue for configuration and totals only [CR-05]
    '-- F-006 security events: admin.action for each admin change [CR-02] --> outbox --> SYS-011 (F-008)

 A person (sandbox/client only) --runs--> scripts/migrations/f034-existing-environment.ts
        prepare, archive: as the hub administrator --> CON-08 ; check: service identity, count-only --> CON-08
```

No direct call (NFR-INT-06). No new connector, mock, region, licence or permission. New tables live in SYS-006 (Dataverse); in simulated mode, in the records mock.

### 29.2 Containers and trust boundaries (delta)

```text
+------------------------------ Browser ------------------------------+
| Shell (F-010): Care > Admin (built), Care > Access report (new)      |
| features/admin  -> admin-client.ts -> createBffClient (/api)         |
| features/access-report -> createBffClient (/bff, x-correlation-id)   |
+---------------------------------|------------------------------------+
                                  | B1 (unchanged)
+---------------------------------v------------------------------------+
| BFF: src/admin (settings, usage, measures, results, usage marks)     |
|      src/api/register-reference-doors.ts (CR-06)                     |
|      packages/settings-catalogue (definitions; no access keys)       |
|      packages/access-model (class totals, CR-01)                     |
+------|------------------------------|-------------------|-----------+
       | B3 as the user               | B3 service:        | service writers
       v                              v count / mark      v (existing)
  CON-08 -> records mock :3443 / SYS-006 (Australia)     access log, outbox -> SYS-011

 B7 (new): a person runs the migration in a sandbox or client environment (never by an agent outside simulated mode)
```

**Trust boundaries:**
- B1 is unchanged.
- **B3 gains two service-identity uses:** count-only `$count` with a `CountQuery`, and `markWeeklyActivity`. Both are refused to user tokens.
- **B7 is new:** the person who runs the migration.

**Data flows added:**
1. A reference or setting change, as the user. One log entry per change, with the old and new configuration value, is written first; then the store; then, only on success, `admin.action`.
2. A usage mark: created (never updated) per week, user and kind, on `GET /api/me` and after the directory pick-up. It is never read by a user token.
3. Usage and measures: a decision on `totals`, then counts. The reply is numbers only.
4. The access report: F-008's door, read through the BFF. F-034 stores nothing.
5. Retired role names to the register filter and current names of codes to record views, as the user, from rows the user may open.
6. The migration check: counts only, as the service identity; field names and numbers in its report.

### 29.3 Processing locations

§3 gains rows for:
- `apps/web/src/features/admin` and `access-report`;
- `services/bff/src/admin` and `packages/settings-catalogue`;
- the four new Dataverse tables;
- the migration script.

All are in Australia. In simulated mode the elevation store is loaded from the pack (CR-08).

### 29.4 Text sequences (each with its failure path)

**S1: change a reference value (rename, details, retire, reinstate)**

```text
Admin -> Web app: Rename "<value>" (list role) ; Save
Web app -> Web app: name 1..200 after trim; not equal (ignore case) to another value of the loaded list; not a reserved category name
Web app -> BFF: PATCH /api/v1/register/reference-values/role/{id} {name} (Idempotency-Key K, If-Match V, X-Request-Id R)
BFF -> BFF: request id, rate limit, token, body rule (F-006 steps); list, id, headers, body checked (contract 1.2.0)
BFF -> F-006: decideAction(user, edit, configuration srih_role)            => allowed (hub_administrator)
BFF -> BFF: key K seen? no ; rules: duplicate? no ; last active? n/a ; parent cycle? n/a
BFF -> Access log (service writer): edit srih_role id, oldValue {"name":"A"}, newValue {"name":"B"}   => written
BFF -> CON-08 (as user): updateRecord(role, id, V, {name})                  => version V2
BFF -> Events: admin.action (record {srih_role, id}; detail door;requestId=R;rows=1;adminRole;action=edit)
(an add is the same: the BFF chooses the new id before the log entry, which names it)
BFF --> Web app: 200 ReferenceValue {id, list, name B, active, side, order, version V2}
Web app -> User: "Saved. Users see the change on their next pick list."

Failure paths:
not hub_administrator -> 403 not_allowed, refusal logged, access.denied ; nothing written
duplicate name / own ancestor / last active / status-rating add -> 400 with field (name|parent|active|list) ; nothing written
stale V -> 412 conflict -> "Someone changed this first. Nothing was changed." + Reload
log unwritable -> 503 log_unavailable ; no store call ; "The hub could not record this change. Nothing was changed."
store down -> 503 ; a failed entry follows the allowed one ; no admin.action ; input kept on screen
event send fails -> the change and its entry stand
same K repeated -> decided again first; allowed -> first reply, no second write; refused -> 403 logged
DELETE on the door -> refused (no such method) ; DELETE at the store -> RS-20 403 ; value unchanged
```

**S2: reorder a list**

```text
Admin -> Web app: Move up "<value>" (role)
Web app -> BFF: POST /api/v1/register/reference-values/role/order {values:[{id,version}...all]} (K, R)
BFF -> F-006: edit configuration srih_role => allowed
BFF -> BFF: same id set as the stored list, at most 200? yes
BFF -> Access log: one entry per changed value (old/new order), all first     => written
BFF -> CON-08 (as user): applyChangeSet([update order ...], up to 200)        => all or nothing
BFF -> Events: admin.action per changed value, after success
BFF --> Web app: 200 ReferenceValuePage in the new order

Failure paths: a missing or extra id, or more than 200 values -> 400 field values ; any stale version -> 412, no order changed ;
list without set order -> 400 field list ; an entry cannot be written -> "failed" entries for those written, no store call, 503 ;
store failure -> "failed" entries, 503, nothing changed ; other role -> 403 logged
```

**S3: change a setting (and read it back)**

```text
Admin -> Web app: Settings > Stale relationship threshold = 45 ; Save
Web app -> Web app: kind days, 1..365 => ok
Web app -> BFF: PUT /api/v1/admin/settings/stale.days {value: 45} (K, If-Match V, R)
BFF -> BFF: catalogue has stale.days, change here ; not an access key ; kind and limits ok
BFF -> F-006: decideAction(user, edit, configuration srih_setting) => allowed
BFF -> Access log: edit srih_setting, settingKey stale.days, oldValue "60", newValue "45" => written
BFF -> CON-08 (as user): updateRecord(setting, rowId, V, {value: "45"})
BFF -> Events: admin.action
BFF --> Web app: 200 SettingView {value 45, version V2}
Engager -> BFF: GET /api/v1/settings/stale.days => 200 {key, kind days, state readable, value 45}

Failure paths:
access key (e.g. access.hiddenFields) or sensitivity.levels -> 403 for every caller, logged ; F-006's door unchanged
ai.enabled -> read only on the page, no control ; PUT -> 403 logged ; only F-019's own control changes it
0, negative, text, > limit, risk escalation "none" -> 400 field value ; value unchanged
row text does not parse for its kind -> listed "cannot-be-read", no editor ; diagnostic setting_unreadable (key, reason)
stale V -> 412 ; log unwritable -> 503, nothing changed ; non-administrator -> 403 logged
access settings unusable -> every admin door 403, repair group included ; only F-006's repair route works
```

**S4: usage marks**

```text
User (business role) -> Web app: open the hub
Web app -> BFF: GET /api/me
BFF --> Web app: 200 (unchanged reply)
BFF -> BFF: (week W, user U, mark) in this process's marked set? no
BFF -> CON-08 (service, create only): markWeeklyActivity({weekStart W, user U, mark held-business-role}) => created ; add to set
BFF -> CON-08 (service, create only): markWeeklyActivity({W, U, mark opened})                            => created ; add to set
After each directory pick-up (F-009 hook) -> CON-08 (service): markWeeklyActivity({W, each business-role holder, held-business-role})

Failure paths:
mark already there (412 on If-None-Match: *) -> ignored, success ; nothing is updated
first mark fails -> opened is not written
store down -> /api/me reply unchanged ; diagnostic weekly_activity_unwritten (no user id) ; usage undercounts (D05)
user without a business role (e.g. hub_administrator) -> no mark
user token reads srih_weeklyactivities -> no class -> refused ; mock RS-23 403
```

**S5: usage report**

```text
Admin -> Web app: Usage (current week first) ; Previous week
Web app -> BFF: GET /api/v1/admin/usage?week=2026-11-23
BFF -> BFF: week is a Monday, not after the current week, within 104 weeks
BFF -> F-006: decideAction(user, view, totals hub-totals)          => allowed (hub_administrator only, CR-01)
BFF -> CON-08 (service, count-only) x 8: weekly activity (held marks; opened marks), capture items (created in W;
        confirmed and modified in W), AI suggestions (time in W; by action x3)      => numbers only
BFF --> Web app: 200 UsageReport {week, pilotUsers M, activeUsers N, captures, confirmations, aiSuggestions{...}, hasActivity}
Web app -> User: "N of M pilot users active", tiles ; no names

Failure paths:
other role -> 403 logged ; week not a Monday / future / too early -> 400 field week
all zero -> "No activity recorded for this week." ; a count fails -> 503, no partial figures shown
```

**S6: success measures and a manual result**

```text
Admin -> Web app: Success measures
Web app -> BFF: GET /api/v1/admin/success-measures
BFF -> F-006: view totals => allowed
BFF -> CON-08 (as user): read 6 target settings ; latest srih_measureresult per manual measure
BFF -> CON-08 (service, count-only): commitments counted set; with owner and due date ; last full week M and N
BFF -> BFF: capture-rate, briefing-time, ai-lines -> not-measured-yet, measuredBy (F-018, F-030, F-028/F-030)
BFF --> Web app: 200 {measures[6]} ; Commitments "Not met" (one migrated commitment without a due date)
Admin -> Web app: Enter result (six-week question): met, date, who checked, note
Web app -> BFF: POST /api/v1/admin/success-measures/six-week-question/results (K, R)
BFF -> F-006: create totals srih_measureresult => allowed ; choose id ; Access log (id, values) ; CON-08 create(id) ; admin.action
BFF --> Web app: 201 ManualResult ; page shows "Last checked <date> by <who>: Met"

Failure paths:
other role -> 403 logged ; M = 0 -> Use "No data for this period", "Not measured yet" ; empty counted set -> no-data
date after today, name > 200, note > 1000 -> 400 with field ; change or delete of a result at the store -> RS-22 refused
log unwritable -> 503, nothing stored
```

**S7: access report**

```text
Compliance reviewer -> Web app: Care > Access report ; From, To ; Show report
Web app -> BFF: GET /bff/v1/security/access-report?from&to&pageSize=50 (x-correlation-id R)    [CR-07 client path]
BFF (F-008 elevation routes) -> F-008: compliance_reviewer? yes ; period within retention (7 years, D-Q10)
BFF --> Web app: 200 {from, to, entries[<=50] oldest first, nextPageToken}
Web app -> User: table of F-008's fields (ids for requester and approver) ; Next page

Failure paths:
other role (the administrator included) -> nav item hidden ; address -> RefusedPage ; a direct call -> 403, access.denied event
    queued, no F-006 log entry (F-008's door)
start after end / not a date -> stopped in the browser, nothing sent
outside retention -> F-008 400 bad_request -> title mapped to words beside the period ; no entries
no entries -> "No access report entries for this period." ; door down -> F-013 read words
simulated only: the elevation store is loaded from the pack inputs at start (CR-08); sandbox and live load nothing
```

**S8: migration of an existing environment (three steps; owner: tech lead)**

```text
Person -> script: f034-existing-environment.ts --target <sandbox|mock> --step prepare (as the hub administrator)
script -> CON-08: read statusRating.scale (4), sentiment.scale (3), commitment.reminders      => as expected
script -> CON-08: create srih_ratingvalue and srih_interactiontype rows ; the 14 new setting rows ; skip existing
script -> CON-08: set commitment.reminders to [7,1,0]
Person -> script: --step check (run where the backend holds the service identity, never from a workstation; the credential is copied nowhere)
script -> CON-08 (service identity, count-only; needs column read on srih_sentiment and srih_statusrating, else both totals read zero): per field, count(set) and the sum of count(code) over known codes => equal
script -> Person: report of field names and numbers
Person -> script: --step archive --check-report <file> (as the hub administrator)
script -> CON-08: archive the two scale setting rows
Result: no interaction or assessment written ; counts per code unchanged ; a second run writes nothing

Failure paths:
a row not as expected -> stop "row not as expected", nothing written
totals differ -> check fails, naming the field and two numbers ; archive refuses ; nothing archived
store failure mid-step -> stop ; rerun is safe (idempotent)
```

**S9: retired roles in the register filter (CR-13)**

```text
User (business role) -> Web app: open the register
Web app -> BFF: GET register list ; GET /api/v1/register/reference-values/role (active only)
BFF -> CON-08 (as user): people page, their links and interactions (already read for last contact)
BFF -> BFF: roles-seen rule over those links ; keep the retired ones
BFF --> Web app: 200 cards + retiredRolesSeen [{id, name, retired}]
Web app -> User: filter offers active roles and those retired ones, marked "(no longer in use)"

Failure paths:
includeRetired=true by anyone but the hub administrator -> 403 logged, access.denied
role list read fails -> the register still lists people ; F-014's words for the filter
no retired role seen on the page -> none offered
```

**S10: current names of codes on a record (CR-15)**

```text
User -> Web app: open an interaction or issue record
Web app -> BFF: GET record (F-013 door)
BFF -> F-006: view the record => allowed ; mask fields the user may not see
BFF -> CON-08 (as user): reference rows for the unmasked code fields
BFF --> Web app: 200 RecordView + referenceNames {field: {name, retired}}
Web app -> User: current name, "(Retired)" where retired

Failure paths:
record not allowed -> F-013's refusal, no names read
field masked -> no entry for it
reference read fails, or no row for a code -> record returned ; the screen shows the stored value
```

### 29.5 Rollback (F-034)

- **Revert the F-034 merge.** This removes the pages, the doors, the catalogue, the CR edits and the generator extension. It restores the base pack version and seeds (`npm run generate`) and the "not ready yet" Admin page.
- **This build:** no tenant or cloud resource changes.
- **If the migration ran in a sandbox:** a person un-archives the two scale rows and restores the reminder row's FS §5.4 text. New rows and tables may stay. The migration touched no business record; a record given a newly added type or sentiment since then is re-coded by a person first.

### 29.6 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/034-administration/plan.md`, `data-model.md`, `contracts/*` | plan stage | see G3 pack |

## 28. F-015 role lens (built in simulated mode; awaiting G5)

**Source**: `specs/015-role-lens/plan.md`, ADR-F015-01 to ADR-F015-06, CR-F015-01 to CR-F015-05.
**Status**: Built in simulated mode at the implement stage (see 28.8 for what differs from the proposal below). Builds on §15 (F-016) and §14 (F-051). The sections 28.1 to 28.7 are the plan-stage text, kept as written; 28.8 is what the code does. (Section 28: it takes the next free number after the base sections 24 to 26, which are F-037, F-040 and F-020, and section 27, which F-033 and F-035 take; it was section 24 before the base merge of 11 Dec.)

### 28.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
```

No new external system, connector, identity or direct call. New for F-015: three read doors, lens inputs on four
existing read doors (timeline, removed list, record list, record search), suggestion decisions on F-016's save, a second
yes-or-no on F-016's hidden-links question, one column and one rule (RS-31) on `srih_aisuggestion`, kept by the
scope-change action.

### 28.2 Containers (delta)

```text
Web app
  shared/role-lens/* (RoleLens, RoleLensProvider + useRoleLens, RoleLensSummary, RoleLensEmpty, words, client)  <- shared
  shared/components/AiSuggestedMark
  shared/shell/browser-marks: + session mark srih.roleLens (cleared at sign-out)
  features/register/Person-, OrganisationRecordPage: RoleLens under the tabs; Summary lists and tiles via listLinkedRecords
  shared/timeline: getTimeline sends lens; features/interactions: form rows from listRoleSuggestions; removed list lens
  features/framework-proving: RoleLens on the proving lists and the proving timeline
Backend-for-frontend
  api/role-lens-doors.ts (getRoleLensChoices, listLinkedRecords, listRoleSuggestions)
     --> role-lens/* (lens-input, lens-match, lens-choices, role-suggestions, suggestion-outcomes)
     --> register/linked-records (keep-predicate before the 100 cut), roll-up (F-014)
     --> interactions/interaction-entry-kind (role post-filter + lens), interaction-write-doors (save, confirm)
     --> assistant/ai-controls-routes (field-mode reader), ai-switch (F-019)
     --> timeline/entry-kinds (supportsLens), timeline-merge (cursor bound to the lens)
     --> api/record-doors (listRecords, searchRecords with the lens), api/interaction-removed-door
     --> F-006 access reads / changes / log
Contracts: every served read door carries x-srih-role-lens (coverage check)
Connectors
  CON-08: + ai-suggestion.suggestedPerson; hasHiddenLinks -> {hidden, hiddenWithoutRole}; change sets with ai-suggestion updates
Mocks
  records mock: + RS-31 (suggestion takes the stricter access of interaction and person; kept by the scope-change
                action; hidden with another's draft); srih_HasHiddenLinks answers HasHiddenLinksWithoutRole
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides; the lens arrives as two role ids or a
`lens` body and is checked for side). **B2** backend ↔ CON-08 as the signed-in user (row security in the store; the mock
applies its copies RS-03, RS-09, RS-20, RS-31). No other boundary is crossed.

### 28.3 Data flows

1. Lens choice: user picks a pill → session mark → each list door receives the two role ids.
2. Filtered list: door → links of the chosen roles (or of the candidate records) read as the user → I-LENS-1 →
   cut / page / count → reply.
3. Suggestions: form → `listRoleSuggestions` → draft, suggestions, links, people, AI settings read as the user →
   shown rows.
4. Save: rows + `suggestion` ids + `rejectedSuggestions` → one change set as the user (links with derived role source),
   then, as the `ai-suggestion-log-writer`, one call that sets each suggestion's `action`, `user`, `time` (RS-28a: a user
   token never writes the log; DEC-F015-COORD-02). If that call fails the links stand and the answer is `outcome_unknown`;
   the same key sent again finishes the outcomes.
5. Confirm: C1 (visible role-less, shown pending, hidden role-less) → C2 (other hidden) → C3, C4 → status confirmed.

### 28.4 Text sequences (each with its failure path)

**S1 — Choose a role on a person page**

```text
Web app: user chooses "Regulator" in External role -> session mark srih.roleLens {externalRole: R}
Web app -> Backend: GET /api/v1/register/people/P/linked-records?externalRole=R (token, X-Request-Id)
Backend -> F-006: decide view; read person P as U (404 if not visible)
Backend -> CON-08: P's links; their commitments, issues, risks, documents (as U)          [F-014 reads]
Backend -> CON-08: links whereIn artefact [candidate ids] (as U, 30 ids a call, pages of 100)
Backend -> Backend: keep records with a visible link holding R; then cut each list at 100 (more)
Backend --> Web app: 200 LinkedRecordsView {linked, rollUpComplete}
Web app -> Backend: POST /api/v1/timeline/query {recordType: person, recordId: P, lens: {externalRole: R}}
Backend: F-016 timeline; only entry kinds that declare lens support; role post-filter keeps entries with a visible link holding R
Web app: lists, tiles ("n with the chosen role"), W-05, W-07

Failure paths:
R is a client-side role -> 400 role_side_mismatch naming externalRole -> lens drops the choice, shows All contexts
Store down / slow / bad data -> 503 -> W-10 + Try again; the choice stays
Throttled -> 429 Retry-After -> W-10
No visible record holds R -> empty lists -> W-08 + "Show all contexts"
Organisation with > 300 people -> rollUpComplete false -> W-14
```

**S2 — A paged list with the lens (removed interactions; proving list)**

```text
Web app -> Backend: GET /api/v1/interactions/removed?removal=archived&externalRole=R&pageSize=25
Backend -> F-006: right of the kind, in scope
Backend -> CON-08: links where role = R (as U), pages of 100, at most 50 pages -> matching record ids
Backend -> CON-08: the list's own query (removed rows, or the proving list or search), at most 50 pages (as U)
Backend -> Backend: keep matching rows in the list's own order; then page; cursor bound to the query and the lens
Backend --> Web app: 200 {items, pageSize, complete or lensComplete, nextCursor}

Failure paths:
More than 5,000 visible links hold R, or more than 5,000 rows -> flag false -> W-15
Cursor from another lens, or its last row gone -> 400 cursor -> the list starts again
User without the kind's right -> 403 (as today)
Store fault -> 503 / 429 -> W-10; nothing partial
```

**S3 — Open a draft with suggestions**

```text
Web app -> Backend: GET /api/v1/interactions/D (F-016) and GET /api/v1/interactions/D/role-suggestions
Backend -> CON-08: read D as U (404 if another's draft, hidden, removed)
Backend -> F-019: field modes capture-item.people, capture-item.roles; AI switch (as U)
Backend -> CON-08: ai-suggestion where targetRecord = interaction:D, field = roles, action null (as U; RS-31 applies)
Backend -> CON-08: D's links; suggested people whereIn id (as U); roles whereIn id
Backend -> Backend: keep S1-S4; role null when F-016 FR-015 would not allow it; cut to the cap (research R-12)
Backend --> Web app: 200 {suggestions, more}
Web app: one row per suggestion; role pre-filled + "AI suggested" (or no role, no mark); more -> W-21

Failure paths:
A setting is off -> empty list -> no row; save and confirm not blocked
Settings or store unreadable -> 503 -> W-18 + Try again; typed input kept; no Save until the load succeeds
Suggested person not openable -> left out (no name, no count)
```

**S4 — Save the decisions**

```text
Web app -> Backend: PATCH /api/v1/interactions/D {people: [{person, role, suggestion?}], rejectedSuggestions: [ids]} (If-Match, Idempotency-Key)
Backend -> F-006: decide edit (owner only for a draft)
Backend -> Backend: shown suggestions of stored D (S3 reads, capped); each must be on a row or rejected
Backend -> Backend: role source per new link (ai-confirmed if role = suggested role, else user)
Backend -> F-006: change log entry
Backend -> CON-08: applyChangeSet [update D; create/archive links; update ai-suggestion action, user, time (backend clock)] (as U)
Backend --> Web app: 200 WriteResult

Failure paths:
A shown suggestion neither kept nor rejected -> 400 people suggestion_not_decided -> W-19; nothing saved
An id not shown for D, a different person, one id twice, kept and rejected -> 400 people suggestion_not_shown (one body)
The same key sent before and the first send may have applied -> outcome_unknown, not either 400
Store fails inside the change set -> nothing written; suggestions stay pending -> F-016's busy message
Store fails when the log writer sets the outcomes (links already saved) -> outcome_unknown; the same key sent again sets them
Stale version -> 412 (F-016)
Writes stay within 60 because the shown suggestions are capped
```

**S5 — Confirm a draft with a hidden link that has no role**

```text
Web app -> Backend: POST /api/v1/interactions/D/confirm (If-Match, Idempotency-Key)
Backend -> F-006: owner check; decide edit
Backend -> CON-08: srih_HasHiddenLinks(D) as U -> {HasHiddenLinks: true, HasHiddenLinksWithoutRole: true} (logged)
Backend -> Backend: C1 -> confirm_rule_role_missing
Backend --> Web app: 400 people "Each person needs a role before you can confirm. Add the missing roles."

Failure paths:
Hidden link with a role only -> C2 -> F-016's hidden-people sentence
Shown pending suggestion -> C1 -> same missing-role sentence
Store question unavailable (sandbox/live before DEC-F015-02) -> 503; stays Draft
All rules met -> 200; status confirmed
```

**S6 — A scope or sensitivity change re-sets suggestions**

```text
Web app -> Backend: F-006 scope-change request for interaction D or person P (token, X-Request-Id)
Backend -> F-006: decide the change; write the log entry
Backend -> CON-08: srih_ChangeScopeAndSensitivity (as U)
Store: moves the record; re-sets its children and links; then, in the same transaction, every suggestion whose
       targetRecord or suggestedPerson is that record gets the stricter values of both ends (RS-31)
Backend --> Web app: reply as today (ChildrenReset counts each suggestion once)

Failure paths:
Store fails part way -> the whole action is undone; record, links and suggestions keep their old values -> plain busy message
Not allowed to change -> refused as today; nothing moves
```

### 28.5 Processing locations added by F-015

None new. All parts run in the browser, the backend-for-frontend and CON-08 already listed in §15.5; the records mock on
loopback in simulated mode.

### 28.6 Rollback (F-015)

Revert the F-015 merge: the lens, the three doors and the lens inputs go; F-016's interaction contract returns to 1.0.0;
the mock loses RS-31, its scope-change handling and the second answer. The `suggestedPerson` column, if already added in
a real store, stays unused (additive); a real rule that is already there stays, as it only narrows who reads. Rebuild pack 2.12.0 with `npm run generate`. No data migration.

### 28.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/plan.md` | plan stage | see G3 pack |
| `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` | 1.0.0 (plan stage) | see G3 pack |
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |

### 28.8 As built (T045, implement stage, simulated mode)

**Trust boundaries are as drawn in 28.2.** The lens and the suggestions add no external system, connector, identity or direct call. Every
read and write runs as the signed-in user through CON-08; the only new store questions are `hasHiddenLinks` (now answering two yes or no
values) and reads of the suggestion table with its `suggestedPerson` column. Residency and Graph scope checks pass with no change.

| Part | Where it is | Note |
|---|---|---|
| Lens inputs and the matching set | `services/bff/src/role-lens/` (`lens-input`, `lens-match`, `lens-records`, `lens-linked`, `lens-choices`) | the lens is worked out in the backend over links the user may open (ADR-F015-01) |
| Three new doors | `services/bff/src/api/role-lens-doors.ts` | `getRoleLensChoices`, `listLinkedRecords`, `listRoleSuggestions`; all reads |
| Changed doors | `record-doors.ts` (`listWithLens`, `searchWithLens`), `interaction-doors.ts`, `interaction-removed-door.ts`, `interaction-write-doors.ts` | list doors take the lens; the save takes `suggestion` and `rejectedSuggestions` |
| Suggestions shown and decided | `role-suggestions.ts`, `suggestion-outcomes.ts` | S1 to S5; a cap of `min(19, floor((39 - K - K0) / 2))` keeps one full save inside the 60-write change set; the role source is derived by the backend (ADR-F015-05) |
| Confirm rule | `confirmProblem` in `interaction-write-doors.ts` | C1 first (one sentence for a visible, hidden or pending role gap), then F-016's hidden-people sentence, then the internal and external rules (ADR-F015-03) |
| Web | `apps/web/src/shared/role-lens/`, `features/interactions/` (`PeopleGrid`, `useRoleSuggestions`, `InteractionForm`), `shared/components/AiSuggestedMark.tsx` | the lens choice is a session mark (ADR-F015-02) |
| Coverage check | `tests/system/role-lens-coverage.test.ts`, `tests/e2e/role-lens-coverage.spec.ts` | a door needs `x-srih-role-lens`; thirteen others are named as pending (ADR-F015-06) |

**Differences from the proposal in 28.1 to 28.6**

- The failure path of a save sent again after a lost reply: the suggestions are already decided, so the door answers `outcome_unknown` and not a 400 (found by `role-suggestion-save.test.ts`).
- The store-call budgets in `nfr-verification-plan.md` were corrected from measured figures; `getRoleLensChoices` reads one draft-owner record for each link of a retired role it returns.
- The sections 28.5 and 28.6 say pack 2.12.0; the pack is now 2.31.0 and `npm run generate` rebuilds it.
- No route calls the scope-change action until F-049.

**Failure paths** (each tested): the store down, slow, throttled, returning bad data or repeating rows gives the plain busy reply with
nothing partial and no lost change (`role-lens-door-faults.test.ts`); a change set that fails leaves no link and every suggestion pending; a reply lost after
the store applied gives `outcome_unknown`.

## 31. F-022 issues, positions and message library (built in simulated mode; awaiting G5)

**Source**: `specs/022-issues-positions-and-message/plan.md`, ADR-F022-01 to ADR-F022-06, CR-F022-01 to CR-F022-11.
**Status**: Built in simulated mode (T072); awaiting the code gate (G5). The design below is as planned; where the build differs, this note says so.

**As built (T072; differences from the plan, none changes a trust boundary):**

- The 25 doors are in `services/bff/src/api/` (`issue-doors.ts`, `position-doors.ts`, `position-write-doors.ts`, `position-version-doors.ts` and their registries) and are served (`scripts/local-system/served-contracts.ts`).
- The store's three actions are called through `PositionStorePort` of CON-08; the mock's rules are in `mocks/record-store/position-*.ts`. Outside simulated mode the backend builds no access services, so every door answers 503 (fail closed), which is stricter than the plan's "issues and person links still work".
- Access log, as built (`data-model.md` section 1.7): a Draft's content change is logged against the version; a new version is a `create` naming the version; a 409 the backend gives before any write is logged as a `refused` entry (T060).
- Open items for a person: three conflicts between the answer key and the rights (`implementation-notes.md`, G02); six doors over their proposed store-request budget (T067); the real-store steps are in `sandbox-handoff.md`.
- The ten sequences and their failure paths below are unchanged. The browser runs that would confirm the screens did not happen (seed GEN-034).

### 31.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
                                                  |   (reads, writes, change sets, 3 position store actions)
                                                  +--CON-08 as the access-log identity (create-only)--> SYS-006 access log
  Scenario engine (simulated) --user.action as a seeded persona--> Backend-for-frontend (showcase step 7)
```

New for F-022: the issue and message-library doors and screens; draft privacy in the store (audience, RS-20);
three store actions on a position, called as the user, each writing its own access-log entry
(`srih_ChangePositionState`, which makes every state change; `srih_PositionOpenVersionState`; `srih_DiscardOpenDraft`); two new tables in the same
store (issue–interaction relation, return reasons). No new external system, identity or direct call. Notifications
(FS-NOT-02, 03) are F-032's; F-022 only records the events.

### 31.2 Containers (delta)

```text
Web app
  features/issues/* (list, page, form, link dialog)            -- navigation item issues built (CR-F022-06)
  features/message-library/* (library, position page, version editor, decision dialogs, library-messages.ts)
  features/register/LinkedRecordsSection.tsx: + type chip, state of play (CR-F022-05)
Backend-for-frontend
  api/issue-doors.ts, api/position-doors.ts, api/position-version-doors.ts --> issues/*, positions/*
  positions/: lifecycle.ts (which action a screen may offer), viewer-status.ts,
              approver-eligibility.ts (F-009 groupsOfNamedUser, F-006 canSee), wording-to-use.ts (shared, FR-018)
  issues/issue-status.ts (isOpenIssue, shared); links/roles-of-links.ts (shared role filter helper)
  assistant/source-check.ts: + SCK-08 (CR-F022-04)
  register/register-facts.ts, linked-records.ts: + issueType, stateOfPlay (CR-F022-05)
packages/access-model: + authors, audience, namedApprover, positionStatus facts (from the parent position for a
                       version); draft_audience step; decideReturn (no new Action value); narrowed approver and
                       relationship-owner grants (CR-F022-01); class of the two new tables (CR-F022-11)
packages/canonical-model: + issue-interaction and position-return schemas (CR-F022-11); access-log detail key
                          positionEvent (CR-F022-01 J)
Connectors
  CON-08: + PositionStorePort (openVersionState, discardOpenDraft, changePositionState); refuses positions, versions,
            return records and the actions outside simulated mode until RS-20 to RS-24 and RS-26 exist in the real store,
            and issue-interaction rows until RS-25 does (CR-F022-03, -11)
Mocks
  records mock: + RS-20 draft audience, RS-21 allowed writes only, RS-22 the three actions (position-actions.ts, which
                  computes the submission fingerprint), RS-23 change outside the audience, RS-24 one open version,
                  RS-25 issue-interaction rows, RS-26 return records; search limited to current approved and
                  audience-visible open wording
  scenario engine: + submit-, return-, approve-position-version actions (CR-F022-07)
data/synthetic: + message-library-items.ts, message-library-answer-key.ts, SAF-F022-01 (CR-F022-08)
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides again). **B2** backend ↔ CON-08 as the
signed-in user: the store applies row security, the audience rule (RS-20), allows only the listed plain writes (RS-21)
and itself checks who may submit, approve, return or discard (RS-22); the mock applies its copy. A user calling the
store directly meets the same rules. The three actions cross B2 as the user and return no draft content. **B3**
backend ↔ CON-08 as F-006's access-log identity, create-only (unchanged). No service identity reads or writes a
business record.

### 31.3 Data flows

1. Lists, pages, search: user → B1 → doors → F-006 reads as the user (B2) → `viewer-status` per caller → replies with
   hidden records not listed, named or counted; open-version wording only to its audience.
2. Draft work: create and edit write only version rows as the user; submit, return and discard are
   `changePositionState`, which also moves the audience. The position row of an approved position is untouched
   (ADR-F022-01).
3. Approval: `changePositionState approve` as the approver → the store checks named approver, not an author, In review,
   submission number and fingerprint → writes version, position and access-log entry in one transaction.
4. Blocked change: role right → `openVersionState` as the user → open and not visible → 409 `change_in_progress`; the
   store refuses too (RS-23).
5. Existing routes (generic doors, search, feed, export, history, Ask): unchanged code paths; the store's RS-20 and
   F-006's `draft_audience` step remove hidden rows; SCK-08 refuses non-approved positions as AI sources.
6. Record pages: linked issues read as the user with type and state of play (F-014 doors).
7. Interaction links: relation rows written and read as the user; a row is returned only to a user who can see both
   the issue and the interaction (RS-25).
8. Return reasons: the return action appends one record; no signed-in user reads the table (RS-26, DEC-F022-12).

### 31.4 Text sequences (each with its failure path)

**S1 — Submit, then approve (one named approver)**

```text
Owner  -> Backend: POST /api/v1/positions/{p}/versions/{v}/submit (If-Match v7, Idempotency-Key k1)
Backend -> F-006: decide edit (owner or author, update right); approver-eligibility(named approver)
Backend -> CON-08: changePositionState(p, submit, If-Match v7) as the owner
Store: checks RS-22; version {in-review, submittedBy/On, fingerprint F, submissionNumber 1, return fields cleared,
       audience += approver}; access-log entry positionEvent submitted; one transaction
Backend --> Owner: 200 PositionView (In review - not approved)
Approver -> Backend: GET /api/v1/positions/{p} --> openDraft {submissionNumber 1, wording}
Approver -> Backend: POST .../versions/{v}/approve {submissionNumber 1} (If-Match v8, Idempotency-Key k2)
Backend -> F-006: sight; own draft; decide approve (named approver, eligible)
Backend -> CON-08: changePositionState(p, approve, submissionNumber 1, If-Match v8) as the approver
Store: caller is the named approver, not an author; version In review; number matches; recompute fingerprint == F;
       version {approved, locked, approvedBy/On, audience []}; position {currentApprovedVersion v, status approved,
       title/type/issue, nextReviewDate +3 months, audience []}; access-log entry; one transaction
Backend --> Approver: 200 PositionView (Approved, Version N)

Failure paths:
No or ineligible approver at submit -> 409 approver_not_eligible -> "That person can't approve this position..."
Approver is an author -> 409 own_draft (logged) -> "You helped write this version..."
No approve right -> 403 not_allowed; right but not the named approver -> 409 not_named_approver
Outside the audience -> 404 not_found
Content differs or older submissionNumber -> 409 content_changed / stale_submission (logged, no wording); nothing locked
A return arrived first -> 412 conflict -> "Someone changed this first. Nothing was changed." + Reload
Direct store write of status, locked or currentApprovedVersion -> store 403 (RS-21); nothing changed
Store times out after the action was sent -> 503 outcome_unknown -> "Open the position again..."
Store down / throttled before sending -> 503 unavailable / 429 throttled; nothing changed
Access-log entry cannot be written -> the transaction rolls back -> 503 log_unavailable
```

**S2 — Return, and the owner's return when the approver is no longer eligible**

```text
Approver -> Backend: POST .../versions/{v}/return {comment} (If-Match v8)
Backend -> F-006: decideReturn (approve right, named approver, eligible; an author-approver may return)
Backend -> CON-08: changePositionState(p, return, comment, If-Match v8) as the approver
Store: version {draft, returnComment, returnedBy/On, returnKind approver-return, audience -= approver unless an author
       or owner}; append return record; access-log entry action approve, positionEvent returned; one transaction
Backend --> Approver: 200 PositionView, or {returned: true} when a never-approved position is no longer theirs to see

Owner (approver lost role, scope or clearance) -> Backend: POST .../versions/{v}/return-to-draft {reason}
Backend -> approver-eligibility(named approver) = false; decide edit (owner, update right, scope, clearance)
Backend -> CON-08: changePositionState(p, return-to-draft, reason) as the owner
Store: as above with returnKind owner-return

Failure paths:
No comment / reason -> 400 field comment -> "Add a comment so the authors know what to change."
Return record cannot be written -> the transaction rolls back; the version stays In review -> 503
Owner's return while the approver is eligible -> 409 approver_still_eligible
Anyone else asks for the owner's return -> 403 not_allowed (or 404 outside the audience)
Store failure -> 503 / 429 as S1; nothing changed
```

**S3 — A user outside the audience is blocked; the S&E Lead discards blind**

```text
S&E Lead -> Backend: PATCH /api/v1/positions/{p} {nextReviewDate}
Backend -> F-006: decide the role right first (no right -> 403, the open version is never asked about)
Backend -> CON-08: openVersionState(p) as the S&E Lead --> {open: true, visibleToCaller: false,
                   canDiscardUnseen: true}; the store logs action read (no positionEvent)
Backend -> access log: refused edit (the blocked write)
Backend --> S&E Lead: 409 change_in_progress "This position has a change in progress. Ask the position owner."
                      {discardPossible: true}
Web app adds "This change in progress can be set aside" with the discard button (only from this reply; a page read
never calls the action and allowedActions never offers it)
S&E Lead -> Backend: POST /api/v1/positions/{p}/discard-open-draft (Idempotency-Key k)
Backend -> F-006: decide edit (S&E Lead, scope, clearance)
Backend -> CON-08: discardOpenDraft(p) as the S&E Lead --> {discarded: true}
Store: version discarded; access-log entry positionEvent discarded; one transaction
Backend --> S&E Lead: 200 PositionView (Approved; no marker, no text)

Failure paths:
Open version is In review -> canDiscardUnseen false: same message, no discardPossible; a discard call gets the same 409
Never-approved position -> 404 not_found (no route shows it, Q7)
A store action cannot write its entry -> nothing changed or answered -> 503 log_unavailable
Caller lacks scope or clearance -> 404 / 403 as F-006
Positions and actions outside simulated mode (DEC-F022-05 open) -> 503 unavailable, no store call
Store bypass attempt (direct update of the position by the S&E Lead) -> store RS-23 403; nothing changed
```

**S4 — Draft privacy on an existing route (record search and the Ask pane)**

```text
User U (not in the audience) -> Backend: POST /api/v1/records/position/search {keyword only in draft v4}
Backend -> CON-08: searchRecords as U --> store RS-20 and the search limit: no hit from v4
Backend --> U: 200 {items: []} (identical to a keyword found nowhere)
U -> Ask pane: question only v4's phrase answers -> F-019 ask route -> source check SCK-06, SCK-08
  --> no source from v4 or from a non-approved position -> no answer, as F-028

Failure paths:
F-006 second check finds a row RS-20 should have hidden (mock/store drift) -> row dropped, access-log refusal;
  the T-CON-03 parity test fails the build
Store down -> 503 unavailable (as every read)
```

**S5 — Create a position and its first Draft; start a new Draft after a discard**

```text
Engager -> Backend: POST /api/v1/positions {title, positionType, wording, sensitivity} (Idempotency-Key k)
Backend -> F-006: decide create on srih_position and srih_positionversion
Backend -> CON-08: applyChangeSet [create position {never-approved, audience [E]};
                                   create version {draft, number 1, authors [E], audience [E]}]
Backend --> Engager: 201 PositionView (Draft)

Owner (never-approved, every version Discarded) -> Backend: POST /api/v1/positions/{p}/versions
                      {title, positionType, wording} typed in an empty form
Backend -> CON-08: createRecord version {draft, number 1} as the owner
Store: owner only (RS-21); authors [owner]; version and position audience [owner]; nothing copied from the discarded
       row, which stays hidden. In the same write the store sets the position row's title, positionType and issue from
       the new draft (plan gate feedback 3, B-E13-01), so a later named approver finds nothing of the discarded version

Failure paths:
Title, type or wording missing on a restart -> 400 naming the field; nothing made
Not the owner, or a version is already open -> refused; nothing made
Relationship Owner only -> 403 not_allowed; nothing made
Issue hidden or missing -> 400 link_target_not_found (one body)
Body over 24,000 characters -> 400 before any read
Repeat with the same key -> decided again, then the kept 201 (P7)
Store down / timeout after sending -> 503 unavailable / outcome_unknown
```

**S6 — Showcase step 7 by the scenario engine (simulated only)**

```text
Scenario engine -> Backend: user.action return-position-version as SEED-USER-005 {comment}
Scenario engine -> Backend: user.action submit-position-version as the pricing position's owner
Scenario engine -> Backend: user.action approve-position-version as SEED-USER-005 {submissionNumber}
Each step -> the doors of S1 and S2, with the persona's mock token

Failure paths:
Any step refused -> the run stops at that step and reports the problem type; nothing is retried automatically
Run outside simulated mode -> the engine refuses (F-043, unchanged)
```

**S7 — Raise an issue from a meeting with many people**

```text
Engager -> Backend: GET prefill from interaction {i} --> title and the people with their roles the Engager can see
Engager -> Backend: POST /api/v1/issues {..., fromInteraction i, links[12 people]} (Idempotency-Key k)
Backend -> F-006: decide create on the issue and each link
Backend -> CON-08: applyChangeSet 1 [create issue; create srih_issueinteraction; first person links]
Backend -> CON-08: applyChangeSet 2.. [the remaining person links]
Backend --> Engager: 201 IssueView (the meeting and every person with their role)

Failure paths:
Change set 1 fails -> nothing made -> 503 / 429 / refusal
A later change set fails -> 201 with the issue and notLinked [{person, role, not_saved | not_confirmed}]
  -> the screen lists them with a retry; linking twice makes one link
A Relationship Owner cannot retry (no update right) -> told to ask someone who can (DEC-F022-11)
```

**S8 — Link a position to an issue**

```text
User -> Backend: POST /api/v1/issues/{iss}/links {position p} (Idempotency-Key k)
Backend -> F-006: sight of both; role right; then openVersionState(p) as the user
Never approved, open Draft  -> write the version's proposed issue; shown only to the draft audience
Approved, open Draft        -> write the version's proposed issue; the position row is untouched
Backend --> User: 200 IssueView (position listed as proposed)

Failure paths:
Approved with no open version -> 409 new_version_needed
Open version In review        -> 409 version_locked
Position Retired              -> refused; nothing changed
Open version the user cannot see -> 409 change_in_progress
Position or issue hidden or missing -> 400 link_target_not_found (one body)
Store failure -> 503 / 429; nothing changed
```

**S9 — Expired sign-in on a write door**

```text
User -> Backend: POST /api/v1/positions/{p}/versions/{v}/approve  (token expired)
Backend -> F-004: validate token --> refused before any read or store call
Backend --> User: 401 not_signed_in (Problem, no body detail); no access-log entry for a request with no identity
Web app: keeps nothing; asks the user to sign in again; the page in view is reloaded after sign-in

Failure paths:
Token expires between the backend's check and the store call (on-behalf-of token) -> store 401 -> CON-08 category
  `unauthorised` -> backend 401; nothing changed; the call is not retried with another identity (P6)
```

**S10 — Connector retry, and a refused change that is never retried**

```text
Backend -> CON-08: changePositionState (approve) as the user
Store 429 before the call was applied -> CON-08 waits Retry-After once, sends once more (write-once) -> 200
Store 503 before sending (down) -> one resend -> still down -> `unavailable` -> backend 503 "The hub could not save this change..."
Timeout after sending -> `outcome_unknown`; never sent again; the user is told to open the position again
Store 409 SRIH:RS-22:own_draft (or any other reason of data-model.md section 6) -> CON-08 category `refused` with
  `reason` own_draft -> never retried -> backend 409 refused {reason} -> the screen's plain message

Failure paths:
A 409 mapped to `unavailable` would be repeated: prevented by the `refused` category (T-CON-06)
Reason not in the list -> `conflict`, not `refused`; still not retried
```

### 31.5 Processing locations added by F-022

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| Issue and library screens | general, general-personal, sensitive | browser; hosted F-011 | Yes (local now) |
| F-022 doors and `positions/*` | as above | loopback; hosted F-011 | Yes |
| CON-08 / records mock changes | as above; synthetic | loopback; Dataverse per catalogue | Yes |
| Generator and answer key | synthetic | repository | Yes |

### 31.6 Rollback (F-022)

Revert the F-022 merge commit: this removes the doors, screens, shared helpers, the access-model and mock rule changes
(CR-F022-01 to -12 together, the assistant configuration back to 1.0.0 included) and the generator extension; then `npm run generate` rebuilds the base pack version. No
tenant, store or cloud resource changes; the schema changes are new optional fields and enums on existing tables and
two new tables that exist only in the mock, and simulated data goes with the regenerated seed. The access-log key
positionEvent is reverted with them; no log entry outlives a simulated run. A partial rollback (the access-model change without the store rule, or
the reverse) is not supported: the parity test ties them.

### 31.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/plan.md` | plan stage | see G3 pack |
| `specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml` | 1.0.0 | see G3 pack |

## 32. F-031 data quality, stewardship and weekly digest (awaiting G3)

**Source**: `specs/031-data-quality-stewardship-and/plan.md`, ADR-F031-01 to ADR-F031-06, CR-F031-01 to CR-F031-11.
**Status**: **Proposal** at the plan stage (G3). Builds on §28 to §30 only through shared parts; depends on F-014
(stakeholder register), F-006 (access), F-009 (pick-up), F-012 (background service), F-034 (settings). Section 31 is the
next free number. CR-F031-01 (the no-user settings read) is **Open**: the owner decides it at G3; the flows below show
option B, the recommended one, and 31.7 says what changes under option A.

**What was built (T120, read against the doors in this build).** The nine doors, the web screens (Data quality page, record
section, digest page, profile card), the pick-up listener, `personStatus` sync, `confirmedOn` and the review-date rules match
31.2 to 31.4 for sequences S1, S2, S3 and S6 (status). **S4 (the weekly notice job), the outbox, the no-user settings read
(CR-F031-01 B, RS-45), the notice-input forwarding and the hub-group listing for the job are NOT built: decision DEC-F031-01
option A.** So there is no background job, no B4 or B5 boundary in this build, and no notice trigger; sections 31.1 and 31.2
show them as the proposed design, not as running code. **S5 has no mover**: no mover event is built (DEC-F031-01 option A), so
nothing marks a person Moved and the leaver handover list holds leavers only; FR-009's mover rule is carried, not met. The doors are logged by one wrapper
(`api/data-quality-door-logging.ts`: operation, outcome, request id, no content). Status of the ADRs is the owner's to
record (ADR-F031-01 to 07 are listed in implementation-notes.md and are not edited here).

### 32.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
  Background service --CON-08 listed no-user settings read (CR-F031-01 B)--> SYS-006 (four setting rows, digest choices)
  Background service --CON-01 service, read-only--> SYS-001 Entra ID (identity mock): hub-group members
  Backend-for-frontend (directory pick-up, F-009) --CON-08 directory-sync identity--> SYS-006: internal person personStatus
  Background service --> notice-request outbox --> F-032 (not built; sends by CON-02 / CON-04)
```

No new external system, connector or direct call. New for F-031: nine doors, one job, one outbox port, one listed
no-user read (if option B), one new table (`srih_digestchoice`), five optional columns, one widened mock rule (RS-18) and
one new rule (RS-45).

### 32.2 Containers (delta)

```text
Web app
  features/data-quality/* (DataQualityPage, DataQualityList, MeasuresStrip, StewardDialog, RecertifyButton, client, types)
  features/digest/* (DigestPage, DigestChoiceCard, client)
  shared/data-quality/RecordDataQualitySection  <- shared (person, organisation pages now; issue, position later)
  features/register/Person-, OrganisationRecordPage: + RecordDataQualitySection      (CR-F031-04 B)
  features/capture/ProfilePage: + DigestChoiceCard                                   (CR-F031-08 B)
Backend-for-frontend
  api/data-quality-doors.ts (getDataQualitySummary, listDataQualityItems, getRecordDataQuality, recertifyRecord,
                              assignSteward, listStewardCandidates)
  api/digest-doors.ts (getWeeklyDigest, getDigestChoice, changeDigestChoice)
     --> data-quality/* (settings, stewarded-records, lists, measures, leaver-handover, record-flags, steward-eligibility,
                         recertify, assign-steward)
     --> digest/* (digest-choice, digest-window, digest-sections, digest-views)
     --> packages/data-quality-rules (review dates, stale reasons, digest time, window, week)  <- NEW shared
     --> register/owners (accessOfNamedUser, mayOpen, mayChangePrimaryOwner), linked-records (lastContactOf) (F-014)
     --> F-006 access reads / changes / log
  directory-access/directory-pickup: listener receives {previous, next, changes}               (CR-F031-05)
  directory-access/internal-people-sync: + personStatus on leaver / mover / join events          (CR-F031-04 A)
  interactions/confirmed-write, api/interaction-write-doors: + confirmedOn on every confirm path (CR-F031-06)
Background service
  jobs/weekly-digest-notices (every 5 minutes; item per user per digest week)                     (CR-F031-11)
  domain/ports/notice-request-outbox; adapters in-memory-notice-request-outbox, no-user-settings-reader, hub-group-members
Connectors
  CON-08: + steward on issue and position, interaction.confirmedOn, lastRecertifiedOn, srih_digestchoice (CR-F031-02);
          + readNoUserSettings, readDigestChoices (CR-F031-01 B)
Mocks
  records mock: + RS-45 (the no-user settings identity reads four setting rows and the choice columns, nothing else;
                user tokens refused); RS-18 widened by personStatus; RS-21 owner-only rule applied to srih_digestchoice
```

**Trust boundaries**: **B1** browser ↔ backend (user token; every door decides; the hub administrator is refused before
any read). **B2** backend ↔ CON-08 as the signed-in user (row security in the store; mock rules). **B3** backend ↔ CON-08
as the directory-sync identity (internal people only; RS-18). **B4** background ↔ CON-08 as the no-user settings identity
(RS-45; no business record). **B5** background ↔ CON-01 as the service (read-only directory). The outbox to F-032 is
inside the background service; it carries no record content.

### 32.3 Data flows

1. Data quality page: user → summary and list doors → stewarded records, settings, links, interactions read as the user →
   lists, counts and measures over returned rows → reply. Nothing stored.
2. Record flags: record page → `getRecordDataQuality` → the record, its links and interactions as the user → steward,
   review state, stale reasons, actions.
3. Recertify and assign: dialog or button → door → F-006 change sequence → one CON-08 write as the user with `If-Match`.
4. Digest: digest page → `getWeeklyDigest` → the user's choice and settings → window → records changed, created,
   confirmed or recertified in the window, read as the user → four sections.
5. Notice: job every 5 minutes → settings and choices (B4) → hub-group members (B5) → for each user whose digest time
   passed in this digest week and with no item yet → one `NoticeRequest` in the outbox.
6. Status: pick-up run → listener → internal-people sync → `personStatus` Left, Moved or Active on internal people (B3).
7. Choice: profile card → `changeDigestChoice` → the user's own row (owner-only).

### 32.4 Text sequences (each with its failure path)

**S1 — Open the data quality page**

```text
Web app -> Backend: GET /api/v1/data-quality (token, X-Request-Id)
Backend -> F-006: decide edit on business, condition any (403 before any read otherwise; hub administrator included)
Backend -> CON-08: settings review.months.*, stale.days, dataQuality.completeness.* (as U)
Backend -> CON-08: person, organisation, issue, position not archived, pages of 100 (as U); per-row view; masked null
Backend -> CON-08: links and confirmed interactions whereIn record ids (as U) -> lastContactOf per viewer
Backend -> Backend: packages/data-quality-rules -> reviewState, staleReasons, stewardState; five lists; four measures
Backend --> Web app: 200 DataQualitySummary {counts, measures}
Web app -> Backend: GET /api/v1/data-quality/lists/reviews-due?view=mine&pageSize=25

Failure paths:
Caller without edit any -> 403 data_quality_not_allowed -> refusal page; no count
A setting unreadable -> 200 with settingsState unavailable; affected counts and measures null -> UI-07 words; support
  told once; never a guess
Store down / slow / bad data -> 503 -> F-013 words + Try again; nothing partial
Throttled -> 429 Retry-After -> F-013 words
Restricted read and the access log down -> 503 log_unavailable; nothing shown
```

**S2 — Recertify a record, or assign a steward**

```text
Web app -> Backend: POST /api/v1/data-quality/records/person/P/recertify (Idempotency-Key K, If-Match E)
Backend -> F-006: approve recertify (CR-F031-03) and edit on P; archived or internal person refused
Backend -> Backend: kept reply for K? -> return it (after the access decision)
Backend -> CON-08: read the review setting (as U); next = nextReviewDateFrom(today in Canberra, months)
Backend -> F-006: change sequence: log, then CON-08 update P {lastRecertifiedOn, nextReviewDate} If-Match E (as U)
Backend --> Web app: 200 RecordDataQuality {nextReviewDate, reviewState not-due}
(assign: PUT .../steward {steward: H} -> F-006 edit any + edit on the record -> steward-eligibility (left -> no role ->
 cannot open, from H's own access) -> update {steward} If-Match)

Failure paths:
Caller without the grant -> 403 recertify_not_allowed / steward_assign_not_allowed (data_quality_not_allowed first
  for a caller without edit any)
Archived record -> 403 archived_record; recertify an internal person -> 403 recertify_not_allowed;
  assign on an internal person or another type -> 404 not_stewarded_type (as missing)
H not eligible -> 400 steward_not_eligible (one body; no reason that reveals access)
E stale -> 412 -> "This record changed. Reload it." ; nothing written
Review setting unreadable -> 503 settings_unavailable; nothing written
Store fails after the log -> 503; nothing half written; same K repeats safely
```

**S3 — Open the weekly digest**

```text
Web app -> Backend: GET /api/v1/digest (token)
Backend -> F-006: view on business, any (403 otherwise)
Backend -> CON-08: own srih_digestchoice row (as U; defaults from settings if none); notification.digest.dayAndTime
Backend -> Backend: digestTime, digestDate, window [previous digest time, latest digest time) in Canberra time
Backend -> CON-08: people and organisations created or modifiedOn in the window; interactions confirmedOn in the window;
                   records with lastRecertifiedOn in the window or reviews due (as U; per-row view; restricted logged)
Backend -> Backend: four sections (FR-017); se_lead also gets "New interactions by role" (FR-018, DEC-F031-13)
Backend --> Web app: 200 WeeklyDigest {window, sections}

Failure paths:
No hub role -> 403 digest_not_allowed
Day-and-time setting unreadable -> 503 settings_unavailable -> UI-07 words
Store fault -> 503 / 429 -> F-013 words; nothing partial
Hidden record changed in the window -> not counted, not named (T-10)
The change history is never read, so there is no history failure path (ADR-F031-02)
```

**S4 — The weekly notice job**

```text
Scheduler (every 5 minutes) -> weekly-digest-notices.run(now)
Job -> CON-08 no-user settings read (B4): role mapping, scope mapping, digest default channel, day and time; all choices
Job -> CON-01 (B5): members of each hub group
Job -> Job: hub users = businessRoleHoldersOf(members, mapping); for each user: digestTime for this digest week
Job -> Job: due (digestTime <= now) and no item weekly-digest-notices:<hubUserId>:<digestWeek> done? -> RecipientGuard
Job -> Outbox: NoticeRequest {requestKey, recipient, channel, digestWeek, fixed text, link, requestedAt}
Job -> F-012: item done; run result counts only

Failure paths:
No-user read fails -> no item for anyone this run; one support alert (no content); next run tries again
CON-01 fails -> as above
Outbox write fails for one user -> that item retried by F-012; others go on; alert after the retry limit
Service down over the digest time -> catch-up on the next run inside the same digest week; never two requests (itemRef)
Recipient not a hub user -> RecipientGuard refuses; counted, not sent
```

**S5 — Status from a directory pick-up**

```text
F-009 pick-up run -> afterSuccessfulPickup({previous, next, changes})               (CR-F031-05)
Listener -> internal-people-sync: for each change: account_disabled / removed from every hub group -> Left;
            group_removed + group_added across scopes in one run -> Moved; account_enabled or first hub group -> Active
Sync -> CON-08 writeInternalPerson {directory fields, personStatus} as the directory-sync identity (B3; RS-18)

Failure paths:
Pick-up fails -> listener not called; no status change; F-009's alert
One person's write fails -> logged with the request id; the others go on; the next pick-up writes again
Mover split across two pick-ups -> shown Left then Active, not Moved (OI-F031-06)
Write to anything but internal people or IPS-03's fields -> refused by RS-18
```

**S6 — Save the digest choice**

```text
Web app (profile card) -> Backend: PUT /api/v1/me/digest-choice {channel, day} (Idempotency-Key)
Backend -> F-006: view on business, any (403 digest_not_allowed otherwise); channel and day checked against the enums
Backend -> CON-08: create or update the caller's own srih_digestchoice row (as U; owner-only, RS-21)
Backend --> Web app: 200 DigestChoiceView

Failure paths:
Value outside the enum -> 400 naming the field
Same Idempotency-Key sent again -> the kept reply; one row
Another user's row -> never addressed (the door has no id); the store refuses it anyway
Store fault -> 503; nothing written
```

### 32.5 Processing locations

All new parts run in the existing web app, backend-for-frontend and background service (loopback locally; hosted by
F-011 in Australia). Records stay in Dataverse (SYS-006). Directory reads use Entra ID (SYS-001, residency placeholder
REG-002, existing). No new region, service or AI.

### 32.6 Rollback

Revert the F-031 merge commits (the eleven CRs with them) and run `npm run generate` to rebuild pack 2.30.0. The new
columns are optional and the new table can stay empty; no tenant change or data migration.

### 32.7 If CR-F031-01 is refused (option A)

B4 is removed; the backend forwards copies of the settings and choices to the background service (a new port and store,
its own ADR). The sync has no scope mapping, so S5 cannot mark Moved, and FR-009's mover rule is reported not met for the
owner's decision. S1 to S3 and S6 do not change.

## 33. F-042 data warehouse, database and reporting tool connectors (Proposal, plan stage)

**Source:** F-042 spec (G2 approved 2026-12-05 at `497fee7cf753`; changed at plan stage under the G2 note, `specs/042-data-warehouse-database-and/checklists/spec-changes.md`) and plan (`specs/042-data-warehouse-database-and/plan.md`), ADR-F042-01 to ADR-F042-04, CR-F042-01 to CR-F042-03; changed after plan feedback (2026-12-08). **Status:** Proposal for G3. Labels: **Source**, **Proposal**, **Observed** as in the plan.

### 33.1 Context (delta)

```text
 Hub user (browser) --HTTPS /api/v1/reference-data/*--> Backend-for-frontend (services/bff)
                                                          - reference-data gateway (route; canSee per row; 1,000 ms call limit)
 Test / F-047 sample call / later feature --in process--> - warehouse-load gateway (no route)
                                                          - report-push gateway (no route; audience setting report-audiences.json)
                                                                 |  as the signed-in person (one identity-mock token per target; no service identity)
                     +--------------------------+----------------+-------------------+---------------------------+
                     v                          v                                    v                           v
            CON-08 record store (F-005)   CON-24 data-warehouse              CON-25 reference-database     CON-26 reporting-tool
            read through F-006's export   (load, readLoadStatus)             (readReferencePage,           (pushRows,
            path as the user, and the     row rules; class filter            runNamedQuery; no write)      readReportStatus)
            access log                             |                                 |                           |
                                         simulated: 127.0.0.1:3455          simulated: 127.0.0.1:3456    simulated: 127.0.0.1:3457
                                         sandbox: none (refused)            sandbox: none (refused)      sandbox: refused until OI-02
                                         live: refused                      live: refused                live: refused
 All three connectors: readiness() = blocked / OI-01 while the catalogue approves no class (today) -> nothing is sent.
```

No direct call from the web app is added (NFR-INT-06; IA-01 "warehouse, database or reporting tool"). The catalogue's `acts_as: "service"` for SYS-016, SYS-025 and SYS-026 is not used: every flow here has a user present (Q7, A-05). The identity for work with no user present is OI-03.

### 33.2 Containers of the started system (delta to §9.2 and §11.2)

`scripts/local-system/system-definition.ts`: `... outlook-mail -> outlook-calendar -> data-warehouse -> reference-database -> reporting-tool -> {together: [...], mock-SYS-* without SYS-002, SYS-016, SYS-021, SYS-025, SYS-026} -> backend -> ...`. The three new parts use the shared run manager, the `.local/tls` certificate, F-002's seed loader (pack-version check, `rebaseSeedDates`) and F-019's `verifyMockToken` (ADR-F042-01). The backend gains the two reference routes and the three gateways. The ring-fence probe gains doors `warehouse-load`, `report-push` (under `connector-endpoints`) and `reference-read` (under `backend-for-frontend`).

### 33.3 Trust boundaries and data flows

| Boundary | What crosses | Control |
|---|---|---|
| B1 browser → backend | `table`, `after` cursor, named-query parameters, hub token | Shared request steps; contract schemas with `additionalProperties: false`; 401 with no token |
| B2 gateway → F-006 access path → CON-08 (in process) | The user's token; change tokens | Export right per record; `canSee` again; export and restricted reads logged before anything is sent, else nothing is sent (P3, P7) |
| B3 connector → target or mock | Rows of approved classes only (`general` in tests); the person's token for that target (audience `urn:srih:mock:*`); `x-ms-client-request-id` | TLS ≥ 1.2; restricted, ring-fenced and opinion-holding records never sent; F-002 class filter; payload-free diagnostics; dropped-field log without values |
| B4 tests / scenario engine → mocks | Fault modes; run settings `approvedDataClasses`, `failAfterRows`, `reconciliationFault`, `accessFilterOff` | Loopback; mocks never deployed (SIM-MCK-18) |
| B6 gateway → F-008 outbox | `flow.failed` with `flowId`, `step`, `refusal`, `requestId` | No row content |

Flows: (S1) warehouse load and reconciliation; (S2) reference read through the backend; (S3) report push; (S4) blocked by the catalogue; (S5) mock start. One request id travels gateway → connector → mock request log (FR-019).

### 33.4 Text sequences (each with its failure path)

**S1 — warehouse load (FR-001 to FR-004; ADR-F042-02)**

```text
Caller -> Load gateway: forUser(user, requestId).runLoad({loadId, changePoint})
Load gateway -> CON-24: readiness()                      [blocked -> not_allowed OI-01; stop: see S4]
Load gateway -> Access path: readChangesForExport(user, interaction|commitment|risk, changePoint.<table>)
Access path -> CON-08: listChangesSince (id and version), then readRecord for each changed record (second read)
Access path --> Load gateway: records the user may see and export + nextChangeTokens      (A-07, FS-ACC-02, P7)
Load gateway -> CON-24: load(ctx as user, {loadId, loadTime, records, rules, beforeSend})
CON-24 -> CON-24: refusals (identity, input, limiter, breaker); row rules (data-model 3.3); map;
                  drop fields of unapproved class and always opinion/restricted/prohibited (log name, class, id only);
                  sentChecksum = loadChecksum(rows); no row left -> nothing_to_send, no request
CON-24 -> Load gateway: beforeSend(rows) -> Access path: logExport, one entry per table (whole-load count)
CON-24 -> Warehouse mock / warehouse: POST /warehouse/loads (Bearer person, x-ms-client-request-id, Idempotency-Key = loadId)
Warehouse mock -> Warehouse mock: WM-01 token; WM-02 record fields and classes; WM-03/WM-04 marks; replace rows for loadId
Warehouse mock --> CON-24: 202 LoadStatus
CON-24 --> Load gateway: LoadSent {sentRowCount, sentChecksum, refusedRows}
Load gateway -> CON-24: readLoadStatus(loadId) --> LoadStatus {rowCount, checksum}
Load gateway -> Load gateway: reconciled if counts and checksums are equal; log line warehouse.load.reconciliation
Load gateway --> Caller: LoadOutcome {..., reconciliation, nextChangePoint}

Failure paths:
Service identity or no token -> unauthorised; no request
Record with no scope/sensitivity -> refusedRows (missing_scope / missing_sensitivity); others load
Restricted record (requester cleared to restricted) -> refusedRows restricted_record; never sent
Ring-fenced scope -> ring_fenced_scope; hub-wide -> unsupported_scope; opinion value or unreadable opinion columns -> refused whole
No export right on any record -> not_allowed; no request
Export entry cannot be written -> log_unavailable; nothing sent
More than 5,000 rows -> bad_data LOAD-SIZE; nothing sent
429 Retry-After -> wait >= Retry-After, retry (2) -> once, or throttled
No reply in 8,000 ms -> timeout (never reported as loaded); re-run with the same loadId replaces
failAfterRows / 503 -> unavailable; re-run replaces -> one row per source record
5 failed calls -> breaker open 30,000 ms (BREAKER-OPENED) -> unavailable; one flow.failed (flowId=warehouse-load)
Status count or checksum differs (mock reconciliationFault) -> reconciliation_failed; flow.failed (step=reconcile)
Duplicate mode (a row delivered twice) -> one row kept -> reconciled
Malformed reply -> bad_data; nothing passed on
CON-08 failure (a second read other than not_found) -> its category returned; nothing sent; no new change point
```

**S2 — reference read through the backend (FR-005 to FR-008, FR-007a, FR-007b; ADR-F042-03)**

```text
Browser -> Backend: GET /api/v1/reference-data/sites?after=c1 (Bearer hub token, X-Request-Id)
Backend -> Backend: shared steps (request id, rate limit, input limits, token check)
Backend -> Reference gateway: forUser(user, requestId).readPage("sites", "c1")
Reference gateway -> CON-25: readiness()   [blocked -> 200 not_available blocked_no_approved_data_class "blocked: no approved data class (OI-01)"]
Reference gateway -> CON-25: readReferencePage(ctx as user, {table, after}, {maxAttempts: 1, timeoutMilliseconds: 1000})
CON-25 -> Database mock / database: GET /db/reference/sites?after=c1 (Bearer person, x-ms-client-request-id)
Database mock -> Database mock: WM-01 token; DB-01 rows the person may see (unless accessFilterOff); 50 a page
Database mock --> CON-25: 200 ReferencePage {rows, nextCursor}
CON-25 -> CON-25: validate; drop repeated rowId
Reference gateway -> Reference gateway: keep row if canSee(userAccess, row.scope, row.sensitivity); drop scope/sensitivity from output
Reference gateway -> Access log: one entry if any returned row is ring-fenced (table and count, no ids)
Backend --> Browser: 200 {status: available, rows, nextCursor}

Failure paths:
No hub token -> 401; nothing read
No hub role -> 403; nothing read
Access log cannot be written -> 503 log_unavailable; no rows
Free text / unknown query / undeclared parameter -> 400 with field; no call (and the mock refuses it too)
Database slow (> 1,000 ms) / down / throttled / breaker open -> 200 not_available database_unavailable (p95 <= 1,500 ms)
Malformed reply -> 200 not_available database_bad_data
Cursor unknown after reset -> 200 incomplete cursor_unknown; no rows; nothing shown as complete
Mock filter off -> backend canSee still removes the rows the user may not see
```

**S3 — report push (FR-009 to FR-011)**

```text
Caller -> Push gateway: forUser(user, requestId).pushReport({reportId: RPT-EXEC-001, pushId})
Push gateway -> Push gateway: audience from report-audiences.json (missing/invalid -> refused, nothing read)
Push gateway -> CON-26: readiness()             [blocked -> not_allowed OI-01; see S4]
Push gateway -> Push gateway: user may see the whole audience and has an export role, else not_allowed AUDIENCE-ACCESS
                              (logged; no read, no call: US3-7)
Push gateway -> Access path: readSnapshotForExport(user, commitment|risk, audience): every page of listRecords (full snapshot);
                              notExportableInAudienceCount = records inside the audience that the export right removes
Push gateway -> Push gateway: keep records inside the audience
Push gateway -> Push gateway: sum of notExportableInAudienceCount above 0 -> not_allowed EXPORT-PARTIAL
                              (one refusal entry, no call; the dataset keeps its last full load: US3-8)
Push gateway -> CON-26: pushRows(ctx as user, {datasetId, pushId, records, rules, beforeSend})
CON-26 -> CON-26: row rules; map; class filter (as CON-24); no access rule
CON-26 -> Push gateway: beforeSend(rows) -> Access path: logExport (count may be 0)
CON-26 -> Reporting mock: POST /reporting/datasets/DS-EXEC-001/rows (Idempotency-Key = pushId)
Reporting mock -> Reporting mock: WM-01..04; mark rows never to be received; replace dataset rows (empty -> no_data)
Reporting mock --> CON-26: 200 PushReceipt
Caller -> Push gateway: readReportStatus(RPT-EXEC-001) -> CON-26 -> GET /reporting/reports/RPT-EXEC-001 -> {status: ready, link}

Failure paths:
Malformed reply (bad-data mode) -> bad_data; nothing passed on; flow.failed (flowId=report-push); other requests still served
Unknown reportId -> not_found; nothing read
A page read fails -> the push fails; the dataset is left as it was
The export right removes any record inside the audience (an "own" engager) -> not_allowed EXPORT-PARTIAL; logged; no call; the dataset is left as it was
Export entry cannot be written -> log_unavailable; nothing sent
More than 5,000 rows -> refused; nothing sent
Throttled / slow / down -> throttled / timeout / unavailable (breaker; flow.failed); a repeated push replaces -> one row per report row
```

**S4 — blocked by the catalogue (today's state; Q1)**

```text
Connector factory -> integration-catalogue.yaml: SYS-0xx data_classes [] ; residency "<must be Australia>"
Connector factory -> readinessOf(record): blocked, ruleId OI-01
Any operation -> createFailureResult(not_allowed, ruleId OI-01); no network call; mock request log empty
Backend reference route -> 200 not_available {code: blocked_no_approved_data_class, text: "blocked: no approved data class (OI-01)"}
F-047 (later) -> readiness() -> shows the same text

Failure paths:
Classes approved but location not recorded -> blocked, ruleId NFR-ARC-02 (FR-018)
catalogueRecordForTest passed outside simulated mode -> throws at construction (A-04)
```

**S5 — mock start (FR-023 to FR-025)**

```text
npm run start:local -> start-system: ... -> data-warehouse, reference-database, reporting-tool parts
Each part -> loadMockSeed(sys-0xx, expectedPackVersion) -> seed-loader: packVersion == pack.json? -> rebaseSeedDates(T)
Each part -> listen https 127.0.0.1:344x (TLSv1.2 minimum) -> ready()

Failure paths:
Seed from another pack version -> refused; start exits unsuccessfully
Port taken -> part fails; start exits unsuccessfully (T001 checks ports first)
Directory seeds without review records after the pack bump -> start refused (DEC-F042-01; a person writes the records)
```

### 33.5 Processing locations added by F-042

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| Three gateways, CON-24, CON-25, CON-26 | in transit only (`general` in tests; nothing today) | loopback / CI; hosted by F-011 | Yes |
| Warehouse, database and reporting mocks | synthetic | loopback 3455 to 3457 | Yes (no hub data) |
| SYS-016, SYS-025, SYS-026 | none approved | not recorded (OI-01) | Must be Australia before enabling |

### 33.6 Rollback (F-042)

Revert the F-042 merge commit. The generic `mock-SYS-016`, `mock-SYS-025` and `mock-SYS-026` parts, routing rule R7 as it was, and the previous pack with its seed files come back in the same revert; `npm run generate` reproduces them. No data migration, cloud resource or tenant change; nothing is stored in the hub. The directory review records written for the bump stay in `governance/approvals/` as history.

### 33.6a As built (implement stage; Observed from the code)

- **One guard for the three connectors**: `connectors/shared/wider-guard.ts` holds the per-user limiter (half the configured limit), the retries (2, 500 ms doubling with jitter, `Retry-After` honoured) and the breaker (5 failed calls, open 30,000 ms; the call that opens it answers `BREAKER-OPENED`, the next `BREAKER-OPEN` with no request). Each connector builds one (DEC-F042-08). Per-call `CallLimits` can only tighten these.
- **Report push**: `services/bff/src/exports/report-push-gateway.ts` reads `report-audiences.json` fresh on each push (missing or invalid: `not_allowed`, fail closed), refuses with `AUDIENCE-ACCESS` or `EXPORT-PARTIAL` and no call, and otherwise always pushes, an empty snapshot included. Like the warehouse-load gateway it has no route; tests and later features call it in process.
- **Probe doors**: `mocks/ring-fence-probe/wider-backend-doors.ts` adds `warehouse-load`, `report-push` and `reference-read` under `connector-endpoints`. They run in `npm run probe` only when the caller supplies a started system (`widerDoors`); a door with no adapter is `not-tested`, which gives `incomplete`.
- **Reference budget**: the backend path gives the database connector one 1,000 ms attempt and no retry (P-05); other callers get the guard's defaults.

### 33.7 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/plan.md` | G3 draft | see the G3 pack |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |

## 34. F-039 Dynamics 365, Power Apps and Power Pages connectors (built in simulated mode; awaiting G5)

**Source:** `specs/039-dynamics-365-power-apps/` (spec approved at G2; plan, data model, contracts, ADR-F039-01 to ADR-F039-04). **Status:** Built in simulated mode at the implement stage; the sequences below were checked against the code at T058. Identifiers (operations, reasons, rules PAR, DYN, PRT, APC, settings `CON19_*`, `CON20_*`, `CON21_*`) are those of the F-039 data model. **Built fail-closed** (DEC-F039-F042-FAIL-CLOSED, 2026-12-18): with OI-01 open, CON-19 and CON-21 are disabled in every mode, and CON-20 replies hold no record content.

### 34.1 Context (delta)

```text
 Web app user --HTTPS, user token (azp = web client)--> BFF /api/v1/dynamics/* --DynamicsPort--> CON-19 --as the user--> Dynamics 365 (SYS-015) | Dynamics mock :3464
 Power App (outside the hub) --HTTPS, user token (azp in CON20_POWER_APP_CLIENT_IDS)--> BFF /api/v1/app-actions/{actionId}
        --> reused F-014 read handler (as the user; F-006 rules) --> CON-08 --> records (SYS-006) | records mock
        --> CON-20 reply filter (PAR-01..06; SYS-024 catalogue entry)
 Background service job portal-submission-read (no schedule; test-runner) --PortalSubmissionsPort--> CON-21 --as its service identity--> Power Pages table (SYS-019) | portal site mock :3465
 App client mock :3466 (test caller) --as named users, clientApp power-app--> BFF /api/v1/app-actions/*
 Every data-carrying call first reads the catalogue entry (connectors/shared/catalogue-entry.ts)
```

### 34.2 Containers and trust boundaries

```text
+------------+  B1 HTTPS user token  +------------------------------------------------------------+
| Web app    | --------------------> | BFF                                                         |
+------------+                       |  token step: issuer, audience, tid, scp, hub role, + azp    |
+------------+  B2 HTTPS user token  |  caller application: web-app | power-app | unknown          |
| Power App  | --------------------> |  app-actions: power-app only; every other route: web-app only|
| (Power     |                       |  app actions -> F-014 handler -> CON-08 -> filterAppReply   |
| Platform)  |                       |  /api/v1/dynamics/* -> CON-19 (dataverse-read-client)       |
+------------+                       +------------------------------+-----------------------------+
                                        B3 HTTPS, user token        |  catalogue entry read per call
                                        (refused while location     v
                                         is a placeholder)    Dynamics 365 / Dynamics mock
+---------------------------+  B4 HTTPS, CON-21 app token  +----------------------------------+
| Background service        | ---------------------------> | Power Pages table / portal mock  |
| job portal-submission-read|  (refused while placeholder) +----------------------------------+
| handed-on ids (memory)    | <--- identity mock client srih-sim-portal-reader (simulated)
+---------------------------+
 Pack generator --> seeds sys-015, sys-019, sys-024 (pack version) --> the three mocks; answer key: tests only
```

**Trust boundaries**

1. **B1, web app to BFF**: unchanged for a `web-app` token. Fail closed (DEC-F039-13): web and Dynamics routes accept only `web-app`; `power-app` and `unknown` tokens (an `azp` that is neither the web client nor in `CON20_POWER_APP_CLIENT_IDS`, including when that list is empty or mistyped) are refused (ADR-F039-03).
2. **B2, Power App to BFF**: a new entry point. The checks are the token, a listed client application and the closed action list. The reply goes through the web app's own access rules, then the reply filter. No record content crosses while SYS-024 approves no class.
3. **B3, BFF to Dynamics 365**: the user's own token. Only mapped work-detail columns are requested. Nothing crosses while SYS-015's location is a placeholder.
4. **B4, background service to the Power Pages table**: CON-21's read-only identity. GET only. Nothing crosses while SYS-019's location is a placeholder.
5. Mock control (F-002) and the answer key are unchanged; the answer key is used by tests only.

**Data flows**

1. **Dynamics read**: BFF → CON-19 → GET page (the mapped `$select`) → validate → map → filter by the catalogue → page to the user.
2. **App action**: BFF caller check → offered-action check → reused handler (role, scope, sensitivity, masking) → PAR-01 to PAR-06 → reply.
3. **Submissions**: job → CON-21 → list pages → skip handed-on and duplicate ids → validate → filter by the catalogue → record the ids → return to the job → the job keeps counts only.

### 34.3 Processing locations

See section 3 (the F-039 rows). SYS-015 and SYS-019 are not recorded, so CON-19 and CON-21 are refused in every mode until a person records an Australian location (OI-01).

### 34.4 Text sequences (each with its failure path)

**S1: Dynamics read with the catalogue as it stands (fail closed)**

```text
User -> BFF: GET /api/v1/dynamics/contacts (X-Request-Id R, user token, azp web client)
BFF -> BFF: token step; caller web-app                          [no or bad token: 401; azp power-app or unknown: 403 caller_not_allowed_on_route]
BFF -> CON-19: listContacts(ctx with user token and R)
CON-19 -> catalogue-entry: readCatalogueEntry("SYS-015") => dataClasses [], residency "<must be Australia>"
CON-19 -> CON-19: recordedLocationIsAustralia => false => disabled (location_not_approved); diagnostic connector_disabled
CON-19 -> BFF: forbidden (location_not_approved); 0 network calls
BFF -> User: 503 unavailable (cause in the log only); the Dynamics mock's log is unchanged
```

**S2: Dynamics read once OI-01 is recorded (or under the test-only view in tests), with faults**

```text
CON-19 -> limiter: acquire                                      [over: wait within budget, else throttled]
CON-19 -> Dynamics: GET /api/data/v9.2/contacts?$select=...  (Bearer user token, x-ms-client-request-id R, Prefer maxpagesize=50)
Dynamics -> CON-19: 200 page + @odata.nextLink (same origin)  => validate, map, filter by approved classes, drop unmapped columns
CON-19 -> BFF -> User: page of the contacts this user may read, nextPageToken (signed)
Failure (401, token expired): unauthorised -> 401; no retry with any other identity
Failure (429 Retry-After 1): wait >= 1 s, retry; Retry-After beyond the 9,000 ms budget -> throttled -> 429
Failure (slow 10 s): attempt cut at 2,000 ms, two retries -> timeout -> 504
Failure (503 repeatedly): unavailable -> 503; after 5 such calls breaker open 30 s -> 503 with no call
Failure (malformed reply): bad_data -> 502; nothing passed on
Failure (next link to another origin or a forged pageToken): bad_data; no call
```

**S3: Power App calls an offered action (catalogue as it stands)**

```text
App client mock -> identity mock: test token for SEED-USER-001, clientApp power-app => token (azp srih-sim-power-app)
App client mock -> BFF: GET /api/v1/app-actions/list-stakeholders?pageSize=25 (R)
BFF -> BFF: token step; caller power-app (listed)               [not listed: 403 caller_not_allowed_on_route, logged, access.denied]
BFF -> BFF: action offered?                                     [no: 403 action_not_offered, logged]
BFF -> F-014 handler: listStakeholders as SEED-USER-001         [list: the web app's own refusal body, logged; one-record read by a user whose role lacks view: 403 not_allowed, logged role_refused (the web app answers 404 there); a record the user may not see: 404]
F-014 handler -> CON-08 -> records mock: read as the user => cards (F-006 scope, sensitivity, masking)
BFF -> CON-20 filterAppReply: PAR-01 (drop restricted or ring-fenced), PAR-02 (drop restricted and opinion fields), PAR-03, PAR-04,
                              PAR-05 (SYS-024 data_classes [] => no field passes), PAR-06
BFF -> App client mock: 200 (action, items [], nextCursor null, heldBack no_class_approved)
Failure (records store down): 503 unavailable; nothing kept
Failure (malformed call, bad-data fault): 400 bad_request, logged
Repeat (duplicate fault): decided again against the current settings; same reply; no effect
```

**S4: Power App or unknown-client token on a web route (refused)**

```text
Power App -> BFF: GET /api/v1/register/people/{id} (token azp srih-sim-power-app, or any azp in neither list)
BFF -> BFF: token step => caller power-app or unknown on a non-app-action route (only web-app is accepted)
BFF -> Power App: 403 not_allowed; request.refused caller_not_allowed_on_route; access.denied (door backend-for-frontend)
```

**S5: Submissions read by the job (catalogue as it stands, then with data flowing)**

```text
test-runner -> background service: start job portal-submission-read (request id R created here)
job -> CON-21: readNewSubmissions(ctx with R, handedOn)
CON-21 -> catalogue-entry: SYS-019 => no class, placeholder location => disabled (location_not_approved)
CON-21 -> job: forbidden; 0 calls; the job run ends failed with failureCategory forbidden (F-012's `refused` outcome is for trigger refusals; the reason location_not_approved is in the job's lastResult); handedOn.count() = 0

Once OI-01 is recorded (or under the test-only view):
CON-21 -> identity mock: client_credentials srih-sim-portal-reader => app token
CON-21 -> portal: GET .../srih_consultationsubmissions?$select=...&$orderby=createdon asc,... (x-ms-client-request-id R)
portal -> CON-21: page 1 (15), nextLink -> page 2 (15)
CON-21: skip ids already handed on or seen in this read; validate; filter; handedOn.addAll(good ids); return
CON-21 -> job: handedOn 30, rejected 0, duplicatesSkipped 0, interruptedBy null; the job keeps counts only
Second run: handedOn 0
Failure (duplicate fault): the same id on two pages -> handed on once, duplicatesSkipped 1
Failure (bad-data fault): that item goes to rejected and is not recorded; the read goes on
Failure (page 2 fails after retries): page 1 handed on and recorded, interruptedBy unavailable; the next run hands on page 2's items
Failure (token refused): unauthorised; 0 reads
```

**S6: Start and mode selection**

```text
start:local -> parts dynamics-365-mock, portal-site-mock, app-client-mock (replacing mock-SYS-015, -019, -024)
each mock -> loadMockSeed: packVersion == pack.json?   [no: refuse to start; start:local exits unsuccessfully]
start-system: CON19_MODE, CON20_MODE, CON21_MODE must be simulated   [live: LocalStartRefused]
factories: testOnlyCatalogueEntry passed?  [only when mode simulated and NODE_ENV=test; never by startSystem()]
```

### 34.5 Rollback (F-039)

Revert the F-039 merge. This removes:
- the three connectors, the two shared modules, the app-action and Dynamics routes, the caller-application check and the `azp` claim;
- the identity mock's two clients;
- the job, the three mocks and their parts (the generic `mock-SYS-015`, `-019` and `-024` parts return);
- the generator rules and answer-key entries.

It also restores the previous pack version and seeds (`npm run generate` to confirm). CON-23 goes back to its own catalogue functions. No hub table, cloud resource or migration exists.

### 34.6 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/plan.md` | plan stage | see G3 pack |
| `specs/039-dynamics-365-power-apps/contracts/f039-bff.openapi.yaml` | 1.0.0 | see G3 pack |
| `specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml` | 1.0.0 | see G3 pack |
| `specs/039-dynamics-365-power-apps/contracts/power-pages-submissions.openapi.yaml` | 1.0.0 | see G3 pack |

## 35. F-030 briefing pack (built in simulated mode except the AI lines, which DEC-F030-03 keeps shut; awaiting G5)

**Proposal (G3).** Source: `specs/030-one-click-briefing-pack/plan.md`, ADR-F030-01 to ADR-F030-04. Everything runs in simulated mode; nothing is deployed.

### 35.1 Context (delta)

A hub user (engager, relationship owner, S&E lead, data steward, executive or approver) asks the hub for a briefing pack about a person, an organisation, an issue or, behind F-018's calendar switch, one of their own upcoming meetings. The hub reads its own records as that user. It may ask the assistant (SYS-009, through CON-11) for summary and insight lines. It gives the pack to that user only, on screen and as their own download. No outside person or system receives anything (FR-025).

### 35.2 Containers (delta)

| Container | Change |
|---|---|
| Web app | New `apps/web/src/features/briefings/` (lazy page); shared `DocSectionNav`, `CitationLink`, `AiDraftRow`; F-014's "Brief me" link gains the kind (CR-F030-05) |
| BFF | New `services/bff/src/briefings/` (six routes, section builders, seal, AI line checks, export mapping); new `services/bff/src/reports/pdf/`; F-027's `Marking` gains `restricted` (CR-F030-06); `AI_ENABLED_FIELDS` gains `briefing-pack.body` (CR-F030-02) |
| `packages/access-model` | New pure function `isNoMoreRestricted` (CR-F030-03) |
| CON-11 and the assistant mock | New operation `proposeBriefingLines`, its reader and instruction file 1.0.0; mock rule AST-14 (CR-F030-01) |
| Records mock | RS-28a accepts briefing targets for AI Suggestion rows (CR-F030-04) |
| Stores | **None added.** `srih_briefingpack` and `srih_briefingsource` are not written |

### 35.3 Trust boundaries and data flows

| Flow | From → to | Boundary | Data | Class |
|---|---|---|---|---|
| D1 generate | browser → BFF → records mock or Dataverse (as the user) | B1, B3 | subject and filter out; records back | up to restricted |
| D2 AI lines | BFF → CON-11 → assistant (as the user) | B2 | **ids only**, filter and request id out; lines with citations back | general out; as the records back |
| D3 AI log | BFF → log writer (service identity, create only) → Dataverse | B3 | references and action, no text | general |
| D4 seal | BFF ↔ browser | B1 | ids and digests, signed | general |
| D5 export | browser → BFF; file → browser (download) | B1 | seal and confirmed AI texts out; file back | as the pack |
| D6 events | BFF → access log and outbox → SYS-011 | existing | read, export, refusal and AI query entries | security |
| D7 meetings (switch on only) | BFF → CON-03 → calendar (as the user, own calendar) | B4 | subject, start and attendee addresses | general-personal |

### 35.4 Text sequences (each with its failure path)

**S1 Generate a pack (with AI)**

```
User -> Web: Brief me (subject, time frame, roles)
Web -> BFF: POST /api/v1/briefings  (X-Request-Id r1)
BFF -> Access: token, rate limit, role (view business)
BFF -> Records (as user): subject; links; linked artefacts; assignments; [assessment only with the column profile]
BFF: build "From records" lines; eligibility; candidates = allowed ids passing isNoMoreRestricted(target)
BFF -> AI controls: ai.enabled; mode(briefing-pack.body); roleStep(create)
BFF -> CON-11: proposeBriefingLines(ids only, r1)  [28 s budget]
CON-11 -> Assistant: srih.briefingLinesRequest
Assistant -> CON-11: srih.briefingLines (projected, validated)
BFF: per line: candidates only; checkSources as user; isNoMoreRestricted; refs <= 4000
BFF -> Log writer: create AI Suggestion rows (action null) for kept lines
BFF -> Access log: one read entry (restricted / ring-fenced / statusRating); AI query entry
BFF -> Web: 200 pack + seal (no-store)
Failure paths:
- subject hidden or missing -> 404 not_found (same reply); nothing else read
- records store down -> 503 unavailable; nothing partial
- assistant down / slow / throttled / bad data -> 200 with "From records" lines incl. history (FR-037), notice ai-unavailable
- CON-11 retry (E12-6): one attempt, then ONE retry in a new conversation only for a time-out, 429, 502, 503 or 504,
  all inside the 28 s budget (F-002's retry and breaker); a 429 whose Retry-After is longer than the budget is not
  waited for -> `throttled` at once; retries exhausted or breaker open -> notice ai-unavailable, "From records" lines only
- CON-11 sign-in (E12-6): the assistant answers 401 or 403 (user token refused or expired) -> no retry, `unauthorised`
  or `forbidden` -> 200 with "From records" lines, notice ai-unavailable (never a hub 401 or 403); no AI line, no log row
- a citation denied -> whole line dropped; AI query entry denied (permissionTest=failed) -> SYS-011 alert
- a source more restricted than the target -> line left out before any log row; notice ai-lines-left-out
- log writer refuses -> line not shown; access log not writable -> 503 log_unavailable
```

**S2 Records-only pack (Executive, Approver, AI off, mode Off)**

```
Web -> BFF: POST /api/v1/briefings
BFF: no create grant OR ai.enabled=false OR mode=off -> no CON-11 call
BFF: relationship-history = first, latest, counts by type (after access filtering)
BFF -> Web: 200 pack, notice ai-not-for-role / ai-switched-off; canMarkReviewed=false for Executive and Approver
Failure path: as S1 for records and the log
```

**S3 Act on an AI line**

```
Web -> BFF: POST /api/v1/briefings/ai-line-actions {seal, lineId, action[, text]} (Idempotency-Key)
BFF: verify seal (HMAC, oid, expiry); roleStep(create); line is AI in the seal
BFF -> Log writer: create row (accepted | edited | rejected)
BFF -> Web: 200 pack + new seal (digest of the edited or confirmed text)
Failure paths: bad seal -> 409 seal_not_valid; another user's seal -> 403 seal_not_yours (logged);
Executive -> 403 not_allowed (logged); log writer down -> 503, seal unchanged
```

**S4 Mark reviewed**

```
Web -> BFF: POST /api/v1/briefings/reviews {seal}
BFF: verify seal; roleStep(create); no ai-draft or ai-edited lines; >= 1 source
BFF -> Records (as user): re-read every source; rebuild "From records" lines; compare digests
BFF -> Access log: one read entry
BFF -> Web: 200 status reviewed (reviewer and date set by the service) + new seal; dropped lines noticed
Failure paths: not ready -> 409 not_ready (logged as refused); source now hidden -> line dropped,
notice lines-dropped-access (AI line: denied entry + alert); store down -> 503, seal unchanged
```

**S5 Export**

```
Web -> BFF: POST /api/v1/briefings/exports {seal, format, confirmedTexts} (Idempotency-Key)
BFF: verify seal; status reviewed; each confirmed text's SHA-256 = the seal's digest of an ai-confirmed line
BFF -> Access: decideAction(export) for every id in drawnOn
BFF -> Records (as user): re-read; rebuild; drop failing, changed and retired-position lines
BFF: ExportContent -> docxOf | pdfOf; marking = highest level; SIMULATED DATA footer
BFF -> Access log: export entry (alwaysLogged) -> outbox -> SYS-011 record.export
BFF -> Web: 200 file, content-disposition attachment, no-store
Failure paths: not reviewed -> 409 not_reviewed; foreign AI text -> 400 confirmedTexts;
export right fails -> 403 export_not_allowed (fixed message, logged, access.denied);
file > 20 MB -> 413; log not writable -> 503 log_unavailable, no file
```

**S6 Meetings (behind F-018's switch and the user's opt-in; body-free read, CR-F017-BRIEF, owner ruling on OI-F030-MEETING-BODY)**

```
Web -> BFF: GET /api/v1/briefings/meetings
BFF: isMatchingSwitchedOn()? no -> 200 {switched-off, []}  (no calendar call)
BFF -> Records (as user): srih_calendaroptin; not on -> 200 {not-opted-in, []}  (no calendar call)
BFF -> CON-03 (as user, own calendar, body-free read `withoutBody`: $select has no body or bodyPreview): next 14 days; subject, start, attendees
BFF: drop cancelled, private and started events -> 200 {listed, meetings}
Failure path: calendar down or throttled -> 503 unavailable for this list only; briefing from records still works
```

### 35.5 Processing locations

As the "F-030" rows of section 3. SYS-009 is not recorded, so sandbox stays refused until it is recorded as Australia (F-019 OI-02).

### 35.6 Rollback (F-030)

Revert the feature's merge commit. This removes the routes, the page, the CON-11 operation, AST-14, the RS-28a targets, the PDF writer and the generator slice, and restores the previous pack version (then run `npm run generate`). There is no store, table or tenant change, and no data migration. AI Suggestion rows written in a simulated run disappear with the run.

### 35.7 Sources

`specs/030-one-click-briefing-pack/` (plan, data model, contracts, ADRs); the F-019, F-020, F-027 and F-018 sections above.

## 36. F-032 notifications (built in simulated mode; read against the code at T116; awaiting G5)

**Source**: `specs/032-notifications/plan.md`, ADR-F032-01 to ADR-F032-05, CR-F032-01 to CR-F032-09, contracts
`teams-activity-graph.openapi.yaml`, `notifications-bff.openapi.yaml`, `teams-ports.md`. **Status**: built and run in simulated
mode only; sandbox is a person's (`connectors/teams/SANDBOX-HANDOFF.md`). The catalogue lines OI-F032-SVC-TEAMS and
OI-F032-SVC-OUTBOX are closed and the consulted users are in the reminder read (OI-F032-CONSULTED closed). Where this section
and the code differ, the code is right: the differences found at T116 are listed in 34.8. This section replaces, for F-032, the forward notes in
§15 ("F-032 (later; reads escalation-event rows)"), §19 ("Teams and mail") and §31: F-032 reads no event row and sends
no mail (Ruling 1, ADR-F032-04).

### 36.1 Context (delta)

```text
  Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
      ^ header control, profile section        |  (owner change, position action, escalation: + notification rows)
      |                                        |  (list, count, read marks, choices: party-only rows)
      |                                        v
      |                                   SYS-006 srih_notification, srih_notificationchoice
      |                                        ^
  Background service: notification-send job ---+--CON-08 notification delivery use (claim, outcome; OI-F032-SVC-OUTBOX)
      |                                        +--CON-08 commitment reminder read (listed; consulted: OI-F032-CONSULTED)
      +--F-012 HubUserDirectory --> SYS-001 hub-user list
      +--CON-04 as the notification service (OI-F032-SVC-TEAMS, OI-01)--> SYS-003 Teams (simulated: Teams mock :3458)
  Scenario engine --teams.meeting--> Teams mock (simulation only; nothing reads it)
```

New for F-032: two SYS-006 tables and rules RS-47 to RS-51; `packages/notification-rules`; the BFF notification doors
(6 operations); the `notification-send` job; CON-04; the Teams mock. No new external system beyond SYS-003 (already in
the catalogue), no new package, no direct call from the browser, no mail.

### 36.2 Containers (delta)

```text
Web app
  features/notifications/* (NotificationsControl in the header place "notifications" (CR-F032-07), NotificationList,
                            ProfileNotificationSection); shared/feed/* reused for item layout and words
Backend-for-frontend
  api/notification-doors.ts (listMyNotifications, countMyUnreadNotifications, markNotificationRead,
                             markAllNotificationsRead, getMyNotificationChoices, saveMyNotificationChoices)
    --> notifications/* (list, count, choices, capture-summary (F-018 countNewItems), item-words)
    --> F-006 access-reads / access-changes --> CON-08 as the user
  notifications/raise.ts: notificationRowsFor -- called inside
    api/register-owner-doors.ts changePrimaryOwnerDoor (CR-F032-06), api/position-write-doors.ts (CR-F032-04),
    risks/escalation.ts escalateWrites (CR-F032-05)
Background service (F-012)
  jobs/notification-send.ts --> adapters/dataverse-notification-rows.ts --> CON-08 (delivery use)
                            --> adapters/commitment-reminder-reader.ts --> CON-08 (listed reminder read)
                            --> RecipientGuard (HubUserDirectory, seeded hub users in simulation, CR-F032-08)
                            --> adapters/teams-sender.ts --> CON-04
                            --> HeldAsideActions (send-back, discard; outcome_unknown added, CR-F032-08)
packages/notification-rules (kinds, words, teamsAllowedFor, event keys, channel defaults, wording validator)
Connectors
  CON-04 connectors/teams (sendNotification, health, capabilities; F-002 call guard, filter, mode, limiter)
  CON-08: + srih_notification, srih_notificationchoice, conditional claim (CR-F032-01)
Mocks
  teams mock :3458 (TM-01 to TM-07; teams.meeting intake) -- replaces the generic mock-SYS-003 part (CR-F032-08)
  records mock: + RS-47 to RS-51; the scope-change action also applies RS-50; changePositionState writes rows (CR-F032-04)
  ring-fence probe: + notifications-list, notifications-count, notification-choices
```

**Trust boundaries**:
- **B1** browser ↔ backend: user token; every door decides with F-006.
- **B2** backend ↔ CON-08 as the signed-in user: row security, party-only rows (RS-48, RS-51), create rule RS-47.
- **B3** background service ↔ CON-08 under the delivery use (RS-48, RS-49) and the listed reminder read; refused to user
  tokens; reads no business record.
- **B4** background service ↔ CON-04 ↔ Teams: service identity; `general` only plus the recipient id (OI-02); hub users
  only; Australia only.
- **B5** Teams: outside the hub's access rules (A-05), which is why a message carries no record fact.

### 36.3 Data flows

1. **Raise** (owner change, position submit / approve / return, escalation): the owning door builds rows with
   `notificationRowsFor` as the causing user (hub user, `mayOpen`, de-duplicate, `teamsAllowed`) and writes them in the
   same change as the event; the reply carries `notNotifiedCount`.
2. **Reminder raise**: each minute the job asks whether a step time has passed today (Canberra); if so it calls
   `dueRemindersOn(today)` under the listed read and creates rows under the delivery use; the row id stops a repeat.
3. **Send**: the job lists pending rows, checks the hub-user list and the recipient's choice, claims the row (RS-49),
   calls CON-04, and records the outcome. The in-hub row exists whatever happens.
4. **Scope change**: the store's scope-change action changes the record and, in the same transaction, sets
   `teamsAllowed = no` on the record's open rows (RS-50).
5. **List and count**: the viewer's rows (party-only), then each record as the viewer; hidden records give nothing.
6. **Choices**: the viewer's own rows; risk escalation is fixed on.

### 36.4 Text sequences (each with its failure path)

**S1 — Raise in the causing request (escalation shown; owner change and positions alike)**

```text
User -> BFF: escalateRisk(riskId, level) (user token, Idempotency-Key)
BFF -> F-006: decide escalate (as the user)
BFF -> raise.ts: notificationRowsFor(event{kind risk-escalated, record, recipients from risks.escalationContacts.<level>}, user)
raise.ts -> HubUserDirectory: is each a hub user?
raise.ts -> F-006: accessOfNamedUser + mayOpen for each (as the record is in this request)
raise.ts -> notification-rules: teamsAllowedFor(sensitivity, scope, ringFencedScopes)
raise.ts --> BFF: rows (one per recipient, id UUID v5), notNotifiedCount
BFF -> CON-08 (as the user): one change set: flag + history + event + notification rows
CON-08 --> BFF: saved
BFF --> User: 200 {notified, notNotifiedCount}

Failure paths:
Store refuses or is down -> the whole change set fails -> 503; no flag, no event, no row
Hub-user list unreadable -> every recipient refused (fail closed) -> rows for none; notNotifiedCount = all
Same level again -> F-023 writes no event (E-1) -> no row
A recipient may not open the risk -> no row for them; counted only
Row id already exists (a repeat) -> store refuses the second create; the first row stands (FR-008)
```

**S2 — Reminder raise**

```text
Scheduler -> notification-send: run (every 60 s)
Job -> settings: notification.reminderTimes (Canberra); has a step time passed today and no raise yet today?
Job -> commitment-reminder-reader (listed read): dueRemindersOn(today)
Reader --> Job: reminders {commitmentId, kind|null, recipients, sensitivity, scope}
Job -> CON-08 (delivery use): create rows (eventKey reminder:<id>:<day>, teamsAllowed from sensitivity and scope)
Failure paths:
Schedule unreadable -> no reminders, one support alert (F-021 R-1)
Store down during creates -> run ends partial; rows not created are created by the next run (same ids, no repeat)
Catalogue does not list the delivery use -> the job is refused at registration (OI-F032-SVC-OUTBOX); nothing runs
```

**S3 — Send with the single decision point**

```text
Job -> CON-08: list pending rows (RS-48 columns only)
Job -> RecipientGuard: hub user? (no -> claim pending->not-sent, notSentReason not-a-hub-user)
Job -> CON-08: recipient's choice for the kind (RS-51); muted and kind not risk-escalated -> not-sent (muted)
Job -> CON-08: claim pending->sending with If-Match version (RS-49; accepted only if teamsAllowed yes)
CON-08 --> Job: claimed
Job -> CON-04: sendNotification({recipient, kind}, requestId)
CON-04 -> Teams mock / Teams: POST /users/{id}/teamwork/sendActivityNotification (kind words + list link)
Teams --> CON-04: 204
Job -> CON-08: sending->sent, teamsSentOn; run history: event time, ready time
Failure paths:
Claim refused, teamsAllowed no -> pending->not-sent (teams-not-allowed); no call
Claim refused, version changed -> conflict; the row is left for the next run; no call
429 Retry-After n -> wait >= n, retry (<= 2); still 429 -> sending->held-aside (throttled); support alert
Slow (10 s) -> attempt limit 8,000 ms -> timeout after the request was sent -> sending->outcome-unknown; no resend
Down -> retries, breaker opens 30,000 ms -> held-aside (unavailable)
Malformed reply -> bad_data -> held-aside; never sent
Process stops while a row is sending -> start-up recovery marks it outcome-unknown
```

**S4 — Scope change while a send is pending (Story 5 scenarios 12, 13)**

```text
User -> BFF: changeScopeAndSensitivity(record, target) (F-006; route from F-049)
BFF -> CON-08 (as the user): bound scope-change action
CON-08: change the record and its children; RS-50 sets teamsAllowed no on open rows of that record; one transaction
Job -> CON-08: claim -> refused (teamsAllowed no) -> not-sent; no call; the in-hub row stays, shown only to a viewer who may open the record
Failure / window path:
The job claimed the row before the change -> the one call goes (content-free); the row ends sent with teamsAllowed no;
  the window is at most one call (<= 30,000 ms) (ADR-F032-03, T-RACE-01)
Scope-change action fails -> nothing changes, including teamsAllowed
```

**S5 — Held-aside send-back**

```text
Hub administrator -> job control: POST /v1/held-aside-items/{itemRef}/send-back (audit first, F-012)
Job: checks again: hub user; for a reminder, the step 1 facts (status, sensitivity, scope) and the recipient's access;
     claim held-aside->sending (accepted only if teamsAllowed yes) -> send
Failure paths:
Commitment Done or Cancelled, or access removed -> held-aside->discarded (stale), reason source-record-withdrawn, logged
teamsAllowed no -> discarded (teams-not-allowed); the in-hub row stays
Risk escalation held aside -> the in-hub row is in the contact's list throughout (FS-NOT-04)
```

**S6 — List and count**

```text
User -> BFF: listMyNotifications / countMyUnreadNotifications
BFF -> CON-08 (as the user): own rows within notification.listRetentionDays, newest first (party-only)
BFF -> F-006 read sequence: each row's record as the user; hidden -> dropped
BFF -> F-018 countNewItems (as the user): capture summary when > 0
BFF -> item-words: wording from placeholders; title only for a general commitment reminder
BFF --> User: page (no name, no hidden or opinion field)
Failure paths:
recipient query names another user -> 403; security-log entry, no content
Store down -> 503; no partial page
A record became hidden since the notification -> not listed, not counted
```

**S7 — Save Teams choices**

```text
User -> BFF: saveMyNotificationChoices(choices)
BFF: refuse risk-escalated (400 risk_escalation_fixed)
BFF -> CON-08 (as the user): own rows (RS-51); access log entry
Failure paths: store down -> 503 nothing saved; another user's row -> refused by the store
```

**S8 — Scenario-engine meeting intake**

```text
Scenario engine -> Teams mock intake: teams.meeting {host side, transcript at or below general}
Teams mock: holds the meeting and transcript in run state; no connector route reads it
Failure paths: content above general -> refused by the intake (TM-07); unknown event type -> F-043 receipt "not taken"
```

### 36.5 Processing locations added by F-032

Every new part runs where its host runs (workstation, CI, or UST Azure Australian region when hosted by F-011). SYS-003
in sandbox: residency not recorded (OI-03); CON-04 refuses to be enabled outside simulated mode until it is
`Australia`. The Teams mock runs on loopback with synthetic data only.

### 36.6 Rollback (F-032)

Revert the feature's merge commit: removes the connector, mock, job, doors, screens, rule package, the two tables and
RS-47 to RS-51 in the simulated store, and the nine CR changes; puts back the generic `mock-SYS-003` part; restores pack
2.31.0 (`npm run generate`). F-014, F-022 and F-023 return to writing no notification row. In a real store a person
drops the two tables; nothing refers to them.

### 36.7 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/032-notifications/plan.md` | plan stage | see G3 pack |
| `specs/032-notifications/contracts/notifications-bff.openapi.yaml` | 1.0.0 | see G3 pack |
| `specs/032-notifications/contracts/teams-activity-graph.openapi.yaml` | 1.0.0 | see G3 pack |

### 36.8 Differences found when this section was read against the code (T116)

Components, the five trust boundaries (B1 to B5) and the eight sequences with their failure paths stand as written. Three
points are worded differently in the code:

1. **Where position rows are raised.** S1 names `api/position-write-doors.ts`; the rows for submit, approve and return are built by
   `notifications/position-events.ts` and written from `api/position-version-doors.ts` (the door that changes a version's state).
   `api/register-owner-doors.ts` (owner change) and `api/risk-escalation-doors.ts` (escalation) are as written.
2. **The reminder step is its own file.** S2's raise runs from `jobs/notification-reminders.ts`, called by `jobs/notification-send.ts`
   on each of its 60-second runs; the step reads the clock the start-up gives it (a test sets one).
3. **"Canberra" in S2 and 34.3 item 2 means the hub's configured time zone.** The hub has one zone today, F-021's
   (`packages/commitment-rules/canberra-date.ts`); no separate time-zone setting exists, so `notification.reminderTimes` is read in
   that zone. Spec A-02 and `data-model.md` now say "the hub's configured time zone".

## 37. F-045 policy and consultation watch (built in simulated mode; awaiting G5)

**Source:** F-045 spec (G2 approved 2026-12-18, `1daa23bb656d`) and plan (`specs/045-policy-and-consultation-watch/plan.md`), ADR-F045-01 to ADR-F045-05, CR-F045-01 to CR-F045-12. **Status:** built in simulated mode, with the open items in `specs/045-policy-and-consultation-watch/implementation-notes.md`. Labels as in the plan. The no-user watch read is listed in the Catalogue (OI-F045-SVC closed); the background service registers the job only while the Catalogue lists it (fail closed), and `tests/integration/policy-watch/start-registration.test.ts` proves both cases. Section 32.7 lists where the build differs from the plan.

### 37.1 Context (delta)

```text
 S&E Lead, Data Steward (act) | Engager, Executive, Approver (read only) | Hub Administrator (settings)
                              |
     browser: apps/web/src/features/policy-watch (W1..W5)  -- user token (MSAL), X-Request-Id
                              |
                              v
     services/bff: 7 policy-watch doors, as the signed-in user ----> CON-08 -> records store (SYS-006)
       suggestion rule (per viewer, never stored)                       srih_watchitem, srih_watchitemissue,
       receipt reader (sight decided first)                             srih_watchdecision, srih_watchreceipt,
                              |                                         srih_watchreadposition, srih_link
                              | receipt id only, CON-16 service identity
                              v
     CON-16 -> portal mock (SYS-023, 127.0.0.1:3450)   never from the job, never with no user

 services/background job `policy-watch-read` (no user; F-012 schedule, or `tick` from the scenario engine)
   -- CON-15 (feeds service identity) --> feeds mock (SYS-013, 127.0.0.1:3452): policy items, open consultations
   -- CON-08 as MOCK-RECORDS-POLICY-WATCH-PERSONA --> only srih_watchitem and srih_watchreadposition (RS-W1)

 Scenario engine (F-043): policy.publish -> feeds mock ; tick policy-watch-read -> job, with the run's grants in process
 Seeded hub user (by hand, outside the hub): POST /gov/submissions at the portal mock
```

Nothing is lodged at a portal (FR-011). No direct call from the browser (NFR-INT-06). No AI.

### 37.2 Containers (delta)

| Container | Change |
|---|---|
| Web app | New feature folder `policy-watch` (W1 to W5); navigation item `policy-watch` (CR-F045-09); slot section on the issue page (CR-F045-04) and the person page (existing F-014 slot) |
| BFF | Seven operations of `policy-watch-bff.openapi.yaml`, served and listed in `served-contracts.ts` (CR-F045-12); five F-034 setting definitions |
| Background service | Job `policy-watch-read` (ADR-F045-01); runner trigger carries engine grants (CR-F045-08) |
| CON-08 and records mock | Five tables, RS-W1 to RS-W6, `PolicyWatchStorePort`, `createPolicyWatchCallContext`, persona in the request log (CR-F045-02, -07) |
| CON-15, CON-16, feeds and portal mocks | Unchanged (F-037) |
| Scenario engine, probe | Grants passed with `tick` (CR-F045-06); three probe doors (CR-F045-11) |

### 37.3 Trust boundaries and data flows

| Boundary | What crosses | Control |
|---|---|---|
| B1 browser → BFF | filters, decisions, link targets, receipt id | token checks (F-004); F-006 decision per request; undeclared properties refused; 4,000-character body |
| B2 BFF → CON-08 as the user | reads and writes of watch tables, people, organisations, issues, links | store access rules as the user; `pair-stricter` and `link-stricter` rows |
| B3 BFF → CON-08 access-log identity | audit entries (no content, no receipt id) | F-006 create-only writer |
| B4 job → CON-08 as the watch persona | watch items (public fields), read position, with the change history the store keeps for those writes | RS-W1: two tables only; anything else refused by the mock and logged there with the persona. The job writes no access-log entry |
| B5 job → CON-15 → feeds mock | `since`, `limit`, `status` | F-037 approved list, mode, location, class filter |
| B6 BFF → CON-16 → portal mock | receipt id | only after `DecidedSight` for the caller; never logged (DEC-F037-16) |

Flows: S1 watch read; S2 open the watch list; S3 open a watch item; S4 decide a suggestion; S5 record a receipt; S6 link by hand and remove; S7 change the approved source list. One request id travels browser → BFF → connector → mock.

### 37.4 Text sequences (each with its failure path)

**S1 — watch read (no user)**

```text
Scheduler, or tick(policy-watch-read, simulatedTime, grants) -> JobRunner.start (one-run lock)
Job -> F-034 settings: approvedSources, itemScope, itemSensitivity, itemResponsiblePerson
Job -> CON-08 (watch persona): readWatchState(sourceId) -> position (first run: now - 365 days)
Job -> CON-15 (credential from FeedsRunSelector): readPolicyItems(position) ... until hasMore = false
Job -> CON-15: readOpenConsultations()
Job -> Job: merge by itemId ; leave out report.rejected items (one support alert each)
Job -> CON-08 (watch persona): upsertWatchItem(...) for each item (unique sourceId + sourceItemId)
Job -> CON-08 (watch persona): saveReadPosition(nextPosition, lastSuccessAt = now), only after every upsert succeeded

Failure paths:
Catalogue lacks "the policy watch read" -> job not registered at start ; nothing runs
Source not on policyWatch.approvedSources or the CON-15 list -> not_allowed, no request ; logged only in the job's
  operational log (CF-11: target, operation, outcome, reason sourceNotApproved ; no payload) ; no access-log entry, no hub row
CON-15 throttled / timeout / unavailable / bad_data no_progress -> nothing stored, position unchanged, lastOutcome failed ;
  F-012 holds the item aside and raises a support alert ; the next run re-reads from the old position
An upsert fails -> position unchanged ; failed ; a re-run upserts each item once (unique key)
Second start during a run -> skipped-overlap
Any call by the watch persona to another table -> 403 from the records mock, logged with the persona
```

**S2 — open the watch list (user)**

```text
User -> BFF: GET /api/v1/policy-watch/items?filters (token)
BFF -> F-006: decide view ; read sequence as the user
BFF -> CON-08 (user): watch items page ; read position (source health)
BFF -> CON-08 (user): organisations by name, people, person links, Open issues, decisions, watch links, stored receipts (batched per page)
BFF -> BFF: suggestion counts per row (data-model §3)
BFF -> CON-16: readSubmissionReceipt, at most 10 calls in all for the request, whatever the rows or receipts (sight already decided)
BFF --> User: WatchListPage {items, sourceHealth, organisations}   # this door never stores a status and writes nothing

Failure paths:
Not signed in -> 401 ; no role for the area -> 403, logged
Store unavailable -> 503, error state with Try again ; store throttled -> 429
A receipt read fails -> that receipt keeps its stored status, receiptCheck failed ; page still 200
Receipts past the 10-call cap -> not read ; receiptCheck not_checked ; stored status and stored time shown
A fresh status differs from the stored one -> shown, statusStored false ; nothing stored (only S3 stores)
```

**S3 — open a watch item (user)**

```text
User -> BFF: GET /api/v1/policy-watch/items/{id}
BFF -> CON-08 (user): item (404 if hidden) ; suggestion inputs ; links ; receipts
BFF -> CON-16: readSubmissionReceipt(receiptId) for each receipt, one credential in the started system
                (showcase runs only: then each active engine run's SYS-023 grant, counted apart)
BFF -> access log: receiptStatusStored, written first (F-006 change sequence), only for a Q4 viewer and only when the status
                differs from the stored one or the stored time is 5 minutes old
BFF -> CON-08 (user): store status and lastCheckedAt (one change set for the request)
BFF --> User: WatchItemView {suggestions, links, receipts, actions}

Failure paths:
Hidden or missing item -> 404 (same body)
Portal throttled / slow / down / bad reply -> stored status and lastCheckedAt, receiptCheck failed with failureKind
Access-log write fails, or status store fails -> nothing stored ; page still 200 ; fresh status shown with
  statusStored false and a plain-English statusNote (UI-F045-12) ; nothing else changes
Read-only viewer, or an unchanged status seen within 5 minutes (replay, prefetch) -> shown, statusStored false, no write
```

S3 is the only door that stores on a GET, and only for a Q4 viewer, so a replayed or prefetched GET cannot make more than
one write and one log entry per status change or per 5 minutes (threat T5, tests T-RCP-09 to T-RCP-11).

**S4 — decide a suggestion (Q4 user)**

```text
User -> BFF: POST /items/{id}/decisions {targetKind, targetId, outcome, role?} (Idempotency-Key)
BFF -> F-006: sight of the item (404) ; Q4 right (403, logged)
BFF -> CON-08 (user): run the rule again for this target (409 not_suggested)
accept person: one Stakeholder-side role (400 field role ; 409 role_side_mismatch) ; accept issue: edit on the issue (403)
BFF -> access log: allowed entry (fails closed: log_unavailable)
BFF -> CON-08 (user): on accept, create the link first (srih_link or srih_watchitemissue; an active link for the pair is kept, not doubled)
BFF -> CON-08 (user): create srih_watchdecision (unique per pair)
BFF --> User: WatchItemView

Failure paths:
Decision row already exists (another user first) -> store 412 -> 409 already_decided {decidedByRole, decidedOutcome} ;
  if this request made the link and the other decision is a rejection, the link is archived again, so no active link
  stays against a rejection ; otherwise nothing is left changed
Decision write fails after the link -> 503 ; a link and no decision row ; shown under links ; the next accept of the pair
  (same key, new key, any Q4 user) writes only the decision row (DEC-F045-23)
Link create fails -> 503 ; nothing written
Repeat with the same key -> sight and right decided again ; the kept reply only if still allowed
```

**S5 — record a receipt (Q4 user)**

```text
User -> BFF: POST /items/{id}/receipts {receiptId} (Idempotency-Key)
BFF -> F-006: sight (404) ; Q4 right (403)
BFF -> BFF: receiptId matches ^RCPT-[A-Z0-9]{8}$ ? (no call before this) ; item kind consultation ?
BFF -> CON-16: readSubmissionReceipt(receiptId)
BFF -> BFF: receipt's consultationItemId equals the item's sourceItemId ?
BFF -> CON-08 (user): create srih_watchreceipt (unique item + receipt) ; access log receiptRecorded
BFF --> User: WatchItemView

Failure paths:
Wrong form -> 400 field receiptId, fixed text, input not repeated, no call, nothing stored
Not a consultation -> 409 not_a_consultation ; unknown at the portal -> 409 receipt_not_found
Another consultation -> 409 receipt_other_consultation {receiptConsultationTitle}
Portal throttled / slow / down -> 503, nothing stored ; already recorded -> 200, no second row
```

**S6 — link by hand and remove (Q4 user)**

```text
User -> BFF: POST /items/{id}/links {person, role} or {issue}
BFF -> F-006: sight (404) ; Q4 right (403) ; target sight and same scope (400 link_target_not_found) ; issue edit (403)
BFF -> CON-08 (user): create the link (an active pair already -> 200, no change) ; access log watchLinkMade
User -> BFF: DELETE /items/{id}/links/{linkId} (If-Match)
BFF -> CON-08 (user): state archived (removedBy, removedOn) ; access log watchLinkRemoved

Failure paths:
Hidden or other-scope target -> 400 link_target_not_found, the same body as a missing id
Stale If-Match -> 412 ; link not visible -> 404 ; already archived -> 200, no change
Access log unavailable -> 503 log_unavailable, nothing changed
```

**S7 — approved source list (Hub Administrator)**

```text
Admin -> BFF: PUT /api/v1/admin/settings/policyWatch.approvedSources {value} (F-034 changeAdminSetting)
BFF -> F-034: definition kind list, limits.allowed [SYS-013-feeds-mock, SYS-023-portal-mock]
BFF -> CON-08 (user): store the setting ; access log with old and new value

Failure paths:
An item not in allowed -> 400 field value, UI-F045-09 words, list unchanged, access-log refused entry sourceNotApproved (CR-F045-05)
Not an administrator -> 403, logged ; stale If-Match -> 412
```

### 37.5 Processing locations added by F-045

| Component | Location | In Australia? |
|---|---|---|
| Policy-watch doors, watch read job | existing BFF and background service (workstation, CI; Azure Australia when hosted, F-011) | Yes |
| Five tables | records mock now; client Dataverse later (SYS-006) | Yes |
| Real public sources | not in scope (OI-F045-SRC); refused unless recorded Australia | Not recorded |

### 37.6 Rollback (F-045)

Revert the F-045 merge. This removes the doors, screens, job, watch persona and rules, five tables, settings definitions, navigation item, probe doors, generator extension and scenario, and the additive CR changes, and restores the previous pack version and seeds in the same revert. No tenant, store or cloud resource is changed. A partial rollback is not supported: seeds and code move together.

### 37.7 Where the build differs from the plan (T107)

| Plan said | The build | Where |
|---|---|---|
| The BFF's receipt reads need no new wiring | `BackendOptions.receiptPortal` (CON-16 ports, one for each credential) is built by `createSimulatedReceiptPortal`; only the started system's portal run is wired. The engine runs' grants (a showcase) are not yet passed to the BFF | `scripts/simulated-policy-watch.ts`, `scripts/local-system/system-definition.ts`, `services/bff/src/server.ts` |
| Navigation holds 19 rows | 20 rows: F-010's profile and answer-key schemas, the two loaders and their pinned counts move to 20 (as F-033, F-034 and F-035 did) | `specs/010-web-app-shell/contracts/*.schema.json`, `services/bff/src/config/environment-profile.ts`, `apps/web/src/shared/config/web-settings.ts` |
| F-012's residency check applies to every connector the job lists | A Catalogue residency of "n/a (public data is read; nothing is sent)" (CON-15, CON-16) names no place, so it is not refused; without this the watch read could not be registered against the repository's own Catalogue | `services/background/src/domain/job-runner.ts` |
| The operational log carries identifiers and categories | It also carries `serviceIdentity`, `at`, `target`, `operation` and `reason` (identifiers or a time, never text), for the refusal of an unlisted source (DEC-F045-21) | `services/background/src/domain/safe-log.ts` |
| A list setting limits its items by count and length | A list with `limits.allowed` refuses an item outside it (400 on `value`) and the door writes one `refused` access-log entry with `door=sourceNotApproved` | `packages/settings-catalogue/kinds.ts`, `services/bff/src/admin/source-refusal.ts` |
| The list makes at most 10 store requests | 14 for a lead (one is the read position for the list's health line); the budget cases fail and are the T058 CONFLICT, which needs a person's ruling | `implementation-notes.md` |
| One diagnostic category set for the BFF | A failed receipt check writes `{diagnostic: receipt_check_failed, requestId, failureKind}` through the doors' own sink, because the access diagnostics have a closed list of five categories | `services/bff/src/policy-watch/receipt-reader.ts` |

### 37.8 Sources

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/045-policy-and-consultation-watch/spec.md` | G2 approved | `1daa23bb656d` |
| `specs/045-policy-and-consultation-watch/plan.md` | plan stage | see G3 pack |
| `specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml` | 1.0.0 | see G3 pack |

## 38. F-029 Assistant interface for other assistants (proposal, plan stage)

**Source:** `specs/029-assistant-interface-for-other/` (spec approved at G2 `0e69d7cda069`; plan, data model, contract `assistant-interface.openapi.yaml` 1.0.0, ADR-F029-01 to ADR-F029-04, CR-F029-01 to CR-F029-08). **Status:** Proposal for G3; checked against the built code at implement (T035, 2026-12-22): the differences are in S2, S3, S4 and S5 below. Identifiers (IFC, RCL, NCK, ACM, outcomes) are those of the F-029 data model.

### 38.1 Context (delta to 12.1 and 14.1)

```text
 Hub user --prompt--> Other assistant (Microsoft 365 Copilot or approved local agent; in this build: assistant client mock)
                          |
                          |  HTTPS, Bearer = user's hub token issued to the assistant's client (azp), X-Request-Id
                          v  POST /api/v1/assistant-interface/questions ; GET /api/v1/assistant-interface/operations
              Backend-for-frontend (services/bff)
              - sign-in check on every /api and elevation route (health routes exempt, no token):
                client class (hub | power-app | approved assistant | unlisted | none), beside F-039's rule   [CR-F029-03]
              - assistant-interface module (CON-18): approved list, body, switch, name check, F-019 path, reply class
                          |
                          v  askAssistant(..., interfaceStep)        (F-019, unchanged path)
              CON-11 -> assistant mock :3447 (simulated) | SYS-009 (sandbox, a person)
 The hub never calls the other assistant (no outbound adapter; MS-37, D16).
```

### 38.2 Containers and trust boundaries (delta)

```text
+------------------------+  B7  +--------------------------------------------+   as U   +---------------------+
| Assistant client mock  | ---> | BFF: auth (IFC-01..05, every route)         | -------> | F-006 records gw    |
| mocks/assistant-client | <--- |      assistant-interface (IFC-06..12)       |  names   | -> CON-08 -> mock   |
| (no port; run record   |      |      reply-class (RCL) / name-check (NCK)   | -------> | (person.fullName,   |
|  .sim-output/)         |      |      reply-mapping, interface-messages      |          |  sources)           |
+-----------+------------+      +---------+---------------------+------------+          +---------------------+
            | test-tokens (clientId)       | askAssistant         | one AI query entry (askingAssistant)
            v                              v                      v
+------------------------+      +-------------------+   +------------------------------+
| Identity mock :3101    |      | CON-11 -> mock    |   | access log (F-006), outbox    |
| assistant-clients.json |      | assistant :3447   |   | (F-008) -> SYS-011 mock       |
+------------------------+      +-------------------+   +------------------------------+
 Environment profile 1.5.0 (reviewed, loaded at start): identity.hubClientIds, assistantInterface.approvedAssistants
 Contract assistant-interface.openapi.yaml read by the BFF route tests AND the client mock
```

**Trust boundaries**

- **B7 (new)**: other assistant → BFF interface. This is a network boundary, HTTPS with TLS 1.2 or higher. What crosses:
  - **In**: the question text and the request id.
  - **Out**: only replies whose content is wholly `general` or `sensitive` (RCL), or a fixed message.
  - The token proves the user (`oid`) and the asking assistant (`azp`).
- **Every route that takes a token** (`/api` and elevation; not the two health routes): an assistant client's token is refused outside the interface; a token with no client is refused everywhere (IFC-04).
- **BFF → records gateway (name check)**: as the user only, `person.fullName`, held for the request only.
- **The approved list**: reviewed configuration. No route writes it.

**Data flows**

1. The assistant posts `{question}` with the user's token.
2. The BFF runs IFC-01 to IFC-08: request id, rate limit, token, client class, role, approved assistant, operation, body.
3. It reads `ai.enabled` as the user. If AI is off, F-019's path answers `ai_switched_off`.
4. It reads, as the user, the full names of the people that user may open. If the question names one, the reply is `ask_in_hub`, logged, and nothing is sent.
5. Otherwise `askAssistant` runs F-019's path (CON-11, SCK-01 to SCK-07). For an `answered` reply, `interfaceStep.classifyAnswered` applies RCL to the facts just read. If the class is `general` or `sensitive`, the answer is sent; otherwise `ask_in_hub`.
6. One AI query entry is written with `askingAssistant`. `reply-mapping.ts` builds the reply. Nothing is cached or kept.

### 38.3 Processing locations

See section 3 (rows for `services/bff/src/assistant-interface`, `mocks/assistant-client` and SYS-018). SYS-018's location is not recorded. CON-18 refuses sandbox and live until it is recorded as Australia, and refuses to start if a location outside Australia is recorded.

### 38.4 Text sequences (each with its failure path)

**S1 — ask and answer (wholly general or sensitive)**

```text
Client mock -> BFF: POST /api/v1/assistant-interface/questions {question} (Bearer U@c1, X-Request-Id R)
BFF -> BFF: IFC-01 request id; IFC-02 per-address limit (before any token); IFC-03 token; IFC-04 azp=c1 -> approved assistant;
            IFC-05 hub role; IFC-06 c1 in approvedAssistants; IFC-07 operation; IFC-08 body {question} 1..2000
BFF -> CON-08 (as U): read setting ai.enabled                         => true
BFF -> F-006 records gw (as U): list person.fullName (paged)          => names U may open
BFF -> name-check(question)                                           => no match
BFF -> askAssistant(..., interfaceStep{askingAssistant=c1})           (F-019 S1: CON-11 -> mock, SCK-01..07 pass)
F-019 path -> interfaceStep.classifyAnswered(view, facts)             => RCL class "sensitive" -> send
F-019 path -> Access log: ai-query, aiOutcome=answered;askingAssistant=c1 ; Outbox: ai.query door=assistant-interface
BFF -> reply-mapping                                                  => {outcome: answered, requestId, aiGenerated, answerText, sources}
BFF --> Client mock: 200 (validated against the contract; every field recorded in the run record)

Failure paths:
Assistant down / slow / throttled / bad data -> F-019 outcomes (ai_unavailable, 504, 429, 502); one entry; never partial
Source fails SCK-02 -> 200 answer_withheld + IMSG-WITHHELD; entry denied; ai_permission_test_failure alert (F-019 S2)
Records store, access log or outbox down -> 503; no answer delivered
```

**S2 — ask in the hub (class above general or sensitive)**

```text
... as S1 up to classifyAnswered
F-019 path -> classifyAnswered: a source is an interaction (RCL-03), or restricted (RCL-01), or retail-facing (RCL-02),
              or an unlisted table (RCL-07), or a name of a person U may open is in the text or a title (RCL-08)
           => ask_in_hub
F-019 path -> Access log: ai-query, aiOutcome=ask_in_hub;askingAssistant=c1, recordIds = sources read
              (restricted or ring-fenced sources also logged as reads, F-019 §5.3)
BFF --> Client mock: 200 {outcome: ask_in_hub, requestId, message: IMSG-ASK-IN-HUB}   (nothing about which source or class)

Failure paths:
Any class, scope, sensitivity or table missing or unknown -> RCL-09 restricted -> ask_in_hub (fail closed)
A source in table `document` is classed by its own sensitivity, as organisation and commitment are (RCL-06; `document` added in the build)
Name list could not be read for the reply check, or not finished within 50 pages / 5,000 ms -> restricted -> ask_in_hub
Same question from the Ask pane -> answered as before (no interfaceStep)
```

**S3 — refusals**

```text
No bearer / expired / wrong audience / no access_as_user          -> 401 not_signed_in; refusal entry; nothing sent
Token with no azp (any /api or elevation route, the interface included) -> 401 not_signed_in (token_client_missing)
Token U@c8 (copilot-stand-in, not approved) on the interface      -> 403 not_allowed (assistant_not_approved)
Token U@c1 on POST /api/v1/assistant/questions, a register write,
  records, access or /api/me                                      -> 403 not_allowed (assistant_client_elsewhere); logged;
                                                                     nothing read, asked, created or changed
Token U@c1 on an elevation route                                  -> 401 unauthenticated, one refusal entry with the reason
                                                                     (the elevation router answers an assistant or unlisted client
                                                                     as it answers an unknown caller; built so, T015 note, F-008's
                                                                     status not changed)
Web-client or Power App token on the interface                    -> 403 not_allowed (hub_client_on_interface)
GET /health/live, GET /health/ready (no token, no client check)    -> answered as today; no record or assistant data (T-AUTH-08)
DELETE /api/v1/assistant-interface/questions, or any other path   -> 404, fixed not_found problem (operation_not_offered); logged
Body {question, page} / empty / 2001 chars / not JSON             -> 400 bad_request; no echo; refusal entry, no AI query entry
Over the per-address limit (checked before the token)              -> 429 throttled; refusal entry only (DEC-F019-13)
```

**S4 — name check (question)**

```text
BFF -> F-006 records gw (as U): list person.fullName              => [... "Name P" ...]  (only people U may open)
question contains "name p" (any case, whole words)               => match -> 200 ask_in_hub; entry, recordIds none;
                                                                     CON-11 not called
question names H (a person U may not open)                        => H not in the list -> no match -> F-019 path
question names an invented person I                                => no match -> F-019 path
  H and I questions are both unknown to the mock                   => both no_sources_found; bodies identical apart from
                                                                     requestId; entries identical in outcome and records used

Failure paths:
List read fails (records store down, or no store token)           -> 503 unavailable; one AI query entry (aiOutcome unavailable);
                                                                     nothing sent; no partial answer
F-006 refuses the list (the role has no person right)             -> an empty list, not "unavailable" (built so; NCK-01 note)
List read not finished within 50 pages or 5,000 ms (NCK-06)       -> 503 unavailable; nothing sent; no match on a partial list
AI switched off                                                   -> ai_switched_off before any name check
```

**S5 — CON-18 mode at BFF start**

```text
start -> assistant-interface settings: CON18_MODE unset             => simulated; approved list from profile 1.5.0 -> started
CON18_MODE=sandbox with every condition recorded (test-only records) => sandbox accepted (same package)

Failure paths:
CON18_MODE=sandbox and any of NFR-INT-02, NFR-AI-11, NFR-AI-12, E09, location Australia, spend cap, keeping decision missing
  -> refused, naming each missing condition; BFF start throws (the exit code 1 is not run: it needs the started system, GEN-038)
CON18_MODE=live and CON18_ENVIRONMENT_KIND=simulation                 -> refused even with every condition
CON18_MODE=live, client environment, no CON18_CERTIFICATION          -> refused
CON18_PROCESSING_LOCATION recorded outside Australia (any mode)      -> refused; no interface call can be answered
Profile approved clientId also in hubClientIds, or repeated          -> profile refused at load; start exits 1
Profile 1.5.0 with no hubClientIds, or one without webClientId      -> profile refused at load; start exits 1 (no default list)
```

**S6 — assistant client mock start and run**

```text
start-system -> part assistant-client: load seed sys-018; assertSeedPackVersion  => ready (within 300 s)
npm run assistant-client -- --run R
client -> identity mock: POST /runs/R/test-tokens {userPrincipalName, clientId: c1} => token U@c1 (azp=c1)
client -> BFF: 20 asks as each item's askedBy user; FAULT-SYS-018-MALFORMED; FAULT-SYS-018-DUPLICATE (twice)
client -> run record: sent, received, contractValid, receivedFieldClasses (deleted at the next run)

Failure paths:
Seed of another pack version                       -> refused; part fails; all parts stopped; exit 1
Identity mock refuses an unknown clientId         -> 400; the client reports and stops
A reply does not validate against the contract    -> contractValid false; T-CTR-01 fails
```

### 38.5 Rollback (F-029)

Revert the F-029 merge commit, then run `npm run generate` to rebuild pack 2.34.0 (or the base version at that time) and its seeds. All eight CRs revert with it, profile 1.5.0 support included; the simulated profile fixture reverts in the same commit. No data migration, cloud resource or tenant change.

### 38.6 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/plan.md` | G3 draft | see the G3 pack |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
