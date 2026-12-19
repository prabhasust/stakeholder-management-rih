# Research (Phase 0): Dynamics 365, Power Apps and Power Pages connectors (F-039)

**Ready for review.** Written 2026-12-18 at the plan stage. Every unknown in the plan's Technical Context is settled here as a **Decision** (a person's, with owner and date), a **Proposal** (this plan's, confirmed by approving G3 unless marked otherwise) or an open item with an owner. **Observed** means checked in this checkout on 2026-12-18 (base `bb75d09e`). **[Confirm]** marks a vendor fact a person checks against Microsoft's documentation before the first sandbox run (DEC-F039-12). No [NEEDS CLARIFICATION] is left.

## R-01 May the plan start while OI-01 is open?

- **Observed**: the catalogue (`governance/semantics/integration-catalogue.yaml`, version 2.7.0, file hash `14193be7f1d5`) still holds `data_classes: []` for SYS-015, SYS-024 and SYS-019, and `residency: "<must be Australia>"` for SYS-015 and SYS-019 (lines 307 to 354). SYS-024 records `"Australia geography"`. The file hash differs from the spec's `1b2e5801a998` because other features' rows changed (for example SYS-006, commit `9654448d`). These three entries are unchanged.
- **Decision (DEC-F039-F042-FAIL-CLOSED, product owner, also architect and compliance owner under WVR-001, 2026-12-18; `governance/decisions/DECISIONS.md` line 31)**: lifts the G2 condition "the coordinator does not start the plan while [OI-01] is open". F-039 runs now and builds fail-closed. While OI-01 is open:
  - each connector refuses every call that would carry data;
  - its mock receives no such call;
  - the tests assert the refusal.

  The data-flowing scenarios are the expected results once OI-01 is recorded. OI-01 stays open with the architect, compliance owner and catalogue owner, due before any sandbox use. The coordinator's G10 note (`review/coordinator-g10-decision.md`) adds two things: mark each data-flowing scenario "deferred until OI-01: fail-closed result tested now", and name, for each system, the test that switches from refusal to data flow.
- **Consequence for the plan**: the G2 note "Widen the fallback" stands. If OI-01 closes with no class or no Australian location for one of the systems, the spec returns to G2 for that connector (plan "OI-01 switch-over").

## R-02 Where the connector learns what the catalogue approves (FR-013)

- **Observed**: two patterns are merged.
  - CON-22 holds a constant (`SYS020_APPROVED_DATA_CLASSES = []`, `connectors/azure-integration/settings.ts:10`). A test compares it with the catalogue.
  - CON-23 reads the catalogue at run time (`connectors/saas-product/settings.ts:7`, `catalogueDataClasses()`, `catalogueResidency()`) and re-reads the classes on every check.
- **Decision (Proposal, DEC-F039-01)**: follow CON-23. Recording OI-01 is then a change by a person to one human-owned file, and the three connectors switch from refusal to data flow with no code change. That is the switch-over the coordinator asked to name.
  - To keep one definition (constitution P3), the reader moves to a new shared module, `connectors/shared/catalogue-entry.ts`, as `readCatalogueEntry(systemId, cataloguePath?)`. CON-23's two functions become one-line wrappers over it, with their behaviour unchanged (CR-F039-01).
  - CON-19, CON-20 and CON-21 call the reader. They do not hold their own copy.
- **Alternative considered**: constants as in CON-22. These need a code change and a catalogue change in the same reviewed change when OI-01 is recorded. That is a second place to forget, so it was rejected.

## R-03 Processing location while the catalogue holds a placeholder (FR-013, Story 5 sc. 4)

- **Source**: FR-013 requires the connector to refuse enabling for a target whose location is outside Australia, not recorded, or a placeholder, and never to read a placeholder as Australia. Impact note (`review/impact.md`): "While OI-01 is open, CON-19 and CON-21 are expected to be refused at enable **in every mode**".
- **Observed**: CON-22 and CON-23 use "Australia" in simulated mode and check the location only in sandbox. F-002's `filterDataClasses` refuses any location other than exactly `"Australia"` (`connectors/shared/data-class-filter.ts:17-39`).
- **Decision (Proposal, DEC-F039-02)**: for CON-19, CON-20 and CON-21, the location is the catalogue's `residency` in **every** mode, simulated included. This differs from CON-22 and CON-23, and the spec requires it.
  - One function in the new shared module, `recordedLocationIsAustralia(residency)`, accepts exactly these values:
    - `Australia`
    - `Australia geography`
    - `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2` (the four Azure regions, architecture §3)
  - It refuses everything else: no value, an empty value, any text with `<` or `>` (a placeholder), or any other place.
  - When the location is accepted, the connector passes `"Australia"` to `filterDataClasses`.
- **Consequence (Observed today)**: CON-19 and CON-21 are **disabled** in every mode. CON-20 is enabled (SYS-024 records "Australia geography") but has no approved class, so its replies hold no record content.

## R-04 How tests exercise the data-flowing paths while OI-01 is open

- **Problem**: the faults, mapping, paging, exactly-once and filter tests need data to flow. SC-002 and SC-006 cannot be met if every call is refused before the mock.
- **Decision (Proposal, DEC-F039-03, security lead)**: each factory takes an optional `testOnlyCatalogueEntry: { dataClasses, residency }`, the CON-23 pattern (`connectors/saas-product/index.ts:26-43`). The guards are as follows:
  - the factory throws unless the mode is `simulated` **and** `process.env.NODE_ENV === "test"`;
  - it is never read from the environment or a settings file;
  - `startSystem()` and `npm run start:local` never pass it (T-TOV-01).

  Every test that uses it is labelled "test-only catalogue view" in its name. Its expected results come from the answer key's `withTestOnlyCatalogueView` block (R-11).
- **Not a breach of DEC-F039-F042-FAIL-CLOSED**: the product configuration (the started system, every mode) sends no data-carrying call while OI-01 is open. The view exists only inside a test process, on synthetic data, as F-040 (`testOnlyApprovedClasses`) and F-041 (`testOnlyApprovedDataClasses`) already do.
- **Test-only values**: the view uses P-01's classes (`public`, `general`, `general-personal`; for SYS-024 the offered actions' classes minus `restricted` and `opinion`) and `Australia`. Using them in a test decides nothing for OI-01.

## R-05 The real interface CON-19 copies (FR-001, FR-024)

- **Decision (Proposal [Confirm], ADR-F039-01)**: the Dataverse Web API, OData v4.0, `/api/data/v9.2`, the documented interface of Dynamics 365 Customer Engagement apps. Four GET operations only:
  - `GET /api/data/v9.2/accounts`
  - `GET /api/data/v9.2/accounts({accountid})`
  - `GET /api/data/v9.2/contacts`
  - `GET /api/data/v9.2/contacts({contactid})`

  Each uses `$select` of the mapped columns only (MS-10). Paging is server-driven, with `Prefer: odata.maxpagesize=n` and `@odata.nextLink` (IA-13). Errors use the OData body `{"error":{"code","message"}}`. Throttling is 429 with `Retry-After` in seconds (MS-09).
  - **Columns** [Confirm]. Account: `accountid`, `name`, `websiteurl`, `address1_city`. Contact: `contactid`, `fullname`, `jobtitle`, `emailaddress1`, `telephone1`, `_parentcustomerid_value`.
  - `address1_city` is the organisation's work location (`general`, FR-003 "organisation work details"). A person's address is never selected.
  - `mobilephone`, `telephone2`, `address1_*` on contacts, `birthdate`, `governmentid` and every other column are not in `$select` and not in the mapping (FR-003).
- **Reuse (Observed)**:
  - CON-08 already speaks this API (`connectors/record-store/web-api-client.ts`, `DATA_API_PATH = "/api/data/v9.2"`), and the records mock has the OData helpers (`mocks/record-store/odata-query.ts`: `parseSelect`, `parsePrefer`, `paginate`; `mocks/record-store/reply.ts`: the error body).
  - The two new mocks **import** the records mock's helpers. Mocks may import mocks; no dependency rule forbids it.
  - Connectors are independent (`connectors-are-independent`), so CON-19 cannot import CON-08's client. CON-19 and CON-21 share a new read-only client instead: `connectors/shared/dataverse-read-client.ts` (R-06).
- **Alternatives considered**: the Dynamics 365 organisation service (SOAP) was rejected (legacy; MS-01). A vendor SDK was rejected (no radar entry; P15).

## R-06 A shared read-only Dataverse client

- **Decision (Proposal, DEC-F039-04)**: one new shared module, `connectors/shared/dataverse-read-client.ts`. It handles:
  - `GET` only, on `node:https`, with TLS 1.2 or higher;
  - `Authorization: Bearer` (the token handed in by the caller);
  - `x-ms-client-request-id` (IA-15, FR-014), `OData-Version: 4.0` and `Prefer: odata.maxpagesize`;
  - following `@odata.nextLink` only when it has the same origin as the base address (a reply cannot send the connector elsewhere);
  - a 4 MiB reply cap, which CON-08 also uses;
  - parsing the OData error body into `{ status, code }`.

  It does not map fields or decide what a status means. Each connector does that. CON-08's client is not changed. Moving CON-08 onto the shared client is a later choice for F-005's owner and is not needed for any requirement here.

## R-07 How CON-19 acts as the signed-in user (FR-001, NFR-SEC-A11, MS-18)

- **Source**: SIM 5.13 "as the signed-in user"; catalogue SYS-015 `acts_as: "signed-in user"`; P6.
- **Decision**: see R-12 (from the code survey) for the token path. The connector's port takes the user's delegated token for the Dynamics 365 audience. CON-19 has no client secret and no service identity of its own. A call without a user token is refused `unauthorised` before any request. An expired token (401 from the target) is `unauthorised` and is **not** retried with any other identity (edge case "token expires mid-read").

## R-08 The real interface CON-21 copies (FR-007)

- **Source**: SIM 5.17 portal site "List and read submissions"; catalogue SYS-019 `acts_as: "service"`; FS 1.5 (no portals built).
- **Decision (Proposal [Confirm], ADR-F039-02)**:
  - **Interface**: a Power Pages site keeps its data in Dataverse tables of its environment. The service identity reads that table through the Dataverse Web API as an **application user** (client credentials), not through the site's own `/_api` (which serves portal users).
  - **Table**: the site's submission table is a setting, `CON21_SUBMISSION_ENTITY_SET`. Simulated default: `srih_consultationsubmissions`.
  - **Columns**: `srih_consultationsubmissionid`, `srih_submittername`, `srih_submissiontext`, `srih_consultationreference`, `createdon`.
  - **Operations**, two GET only:
    - list: `GET /api/data/v9.2/{set}?$select=…&$filter=createdon ge {since}&$orderby=createdon asc,{id} asc` with server paging;
    - read: `GET /api/data/v9.2/{set}({id})?$select=…`.
  - Writing, replying and any message to a submitter are not in the port, the client or the contract (FR-007, FR-009).
- **Least permission (FR-007, SIM-CON-06)**:
  - **Proposal**: an application user with a custom security role that grants **Read** at Organisation level on the one submission table only, and nothing else. It is recorded in the connector specification §4 with its reason ("scheduled reads with no user present", SIM 3.2).
  - The catalogue owner lists it in the connector inventory (D19).
  - The identity mock issues CON-21's app token in simulated mode (R-13).
- **Alternative considered**: the Power Pages Web API (`/_api/...`). It acts as a portal user with table permissions and suits a portal page, not a back-end service. Rejected.

## R-09 Exactly once for submissions (FR-008, IT-117)

- **Decision (Proposal, DEC-F039-05)**: "handed on" means returned in the result of `readNewSubmissions`.
  - **Store**: a `HandedOnSubmissions` port with one operation pair: `has(id)` and `addAll(ids)`. Its in-memory adapter lives in the background service process (DEC-F039-07). It is the only thing the hub keeps (FR-018).
  - **The read**:
    1. List pages from the earliest `createdon` with no cursor kept (the store is the memory).
    2. Skip every id already in the store or already seen in this read. That covers a duplicate delivery.
    3. Validate each item against the contract. An invalid item is `bad_data`: reported in `rejected` by id and **not** added to the store, so it is never handed on as good data.
    4. Return the good items, and add their ids in the same step, before the result leaves the connector.
  - **A failure part way** (after retries) returns what was read so far, together with `interruptedBy`. Those ids are recorded. The next read hands on the rest, and none twice.
  - **Why no `createdon` cursor**: a cursor would miss a late item with an earlier `createdon` (clock skew in a real site). The id set has no such gap. At 30 items (Local) and 30 (Pilot), reading the whole list costs nothing.

## R-10 How the Power App reaches the hub (FR-004 to FR-006, IT-116)

- **Observed (finding)**: the BFF checks a token's issuer, audience, tenant, times, `scp access_as_user`, account, hub group and hub role (`services/bff/src/auth/jose-token-verifier.ts:57-64`, `auth-decision.ts`). It never reads `azp` or `appid`: `readClaims` keeps only `oid, tid, name, preferred_username, scp, acct, groups, iat` (`jose-token-verifier.ts:133-146`). The identity mock always stamps `azp` with the web app's client id (`mocks/identity/token-claims.ts:54`).
  - **Consequence**: a Power App's user token for the hub's API would be accepted on **every** web route and could not be told apart from the web app.
  - That would let a Power App read `restricted` and `opinion` content through the ordinary web routes and so bypass FR-006 (Q8). This is threat S-03 in `threat-model.md`.
- **Decision (Proposal, ADR-F039-03, security lead; CR-F039-02, CR-F039-03)**:
  1. `VerifiedClaims` gains `azp`, the client application [Confirm: the v2.0 access token claim for the client]. `services/bff/src/auth/caller-application.ts` gives the caller application from it:
     - `web-app` when `azp` is the profile's web client id;
     - `power-app` when `azp` is listed in `CON20_POWER_APP_CLIENT_IDS`;
     - `unknown` otherwise.
  2. `/api/v1/app-actions/{actionId}` accepts only `power-app` callers. Any other caller is `403 not_allowed`, log reason `caller_not_allowed_on_route`.
  3. Every other `/api` route (the web routes and `/api/v1/dynamics/*`) accepts only a `web-app` caller. It refuses `power-app` and `unknown` with the same 403 and reason. The rule is one check in the BFF's token step, not one per route, so a later route cannot forget it.
  4. **Fail closed (DEC-F039-13, decided at plan feedback 1).** An `azp` that is neither the web client nor in `CON20_POWER_APP_CLIENT_IDS` is `unknown` and is refused on every route. An empty or mistyped `CON20_POWER_APP_CLIENT_IDS` therefore refuses a Power App everywhere (it is `unknown`), and a mistyped web client id refuses the web app: both fail closed, never open. This changes every existing route for a non-web client; web-app callers are unchanged (their `azp` is the web client).
  5. The identity mock can issue a user token for a second client, `srih-sim-power-app` (test-token request field `clientApp: "web-app" | "power-app"`, default `web-app`). The F-004 contract moves from 1.1.0 to 1.2.0, written before the code.
- **Why a separate route group and not the web routes with a flag**: the closed list (FR-004) is then the routing table itself, so no other web route is reachable by a Power App. The reply filter (data-model §3.3) runs on exactly one path. The web routes are unchanged apart from the caller check.
- **Offered actions (Proposal, DEC-F039-06, product owner; Q3 option A)**: four read actions that the web app already offers (data-model §5). They are F-014's `listStakeholders`, `getPersonRecord`, `getOrganisationRecord` and `listOrganisationPeople`, with each one's existing role check (`view` through F-006 `decideAction`). No create, change or delete route is offered.
- **Reply filter (Decision Q8, FR-006; rules Proposal, DEC-F039-10)**: PAR-01 to PAR-06. "Restricted" is the top sensitivity level (`restricted`, `packages/access-model/vocabulary.ts:26`) or a ring-fenced scope (`access.ringFencedScopes`, **Observed** `["retail-facing"]` in `data/synthetic/access-settings-seed.ts:31`). F-006's `isRingFenced` is private (`packages/access-model/logged-read.ts:42`). It is exported unchanged so that the rule is not written twice (CR-F039-06).
- **Rate limit (Observed)**: the BFF limits per client address (`services/bff/src/api/rate-limit.ts`, 120 per minute in the simulated profile). In sandbox and live, Power Platform calls come from shared Microsoft addresses, so one busy app could throttle another. **Open (DEC-F039-14, tech lead, before sandbox)**: add a per-user limit for `power-app` callers. Simulated mode uses one address and is unaffected.

## R-12 What the hub hands to CON-19 as the user's token

- **Observed**: the user-acting connectors (CON-02, CON-03, CON-08) take `userToken` in their call context, and the BFF passes the user's own token (`services/bff/src/records/records-gateway.ts:44`). The identity mock has no on-behalf-of grant (`mocks/identity/oidc-routes.ts:51-61`). F-017 records this as **OI-F017-03** (F-004 owner, before the first sandbox run of any Microsoft connector).
- **Decision (reuse)**: CON-19 does the same. Its `DynamicsCallContext` has the same shape as CON-02's `CallContext`, declared again because connectors are independent. In simulated mode the BFF passes the user's own token, and the Dynamics mock accepts an identity-mock user token (DYN-01). Sandbox needs the on-behalf-of exchange of OI-F017-03. No new open item is made.

## R-13 Service identity and mock ports

- **Observed**: CON-22 got its own identity-mock client (`messagingClient`, `mocks/identity/identity-settings.ts:32`; ADR-F040-04).
- **Decision (Proposal, ADR-F039-02)**: CON-21 gets a client `srih-sim-portal-reader` by the same mechanism, with the portal audience and no role. CON-21 never borrows CON-01's or CON-22's client (SIM-CON-06). This adds no service identity beyond the one SIM 3.2 lists for CON-21 (FR-007).
- **Ports (Observed)**: 3443 to 3454 are taken (records 3443 through Excel 3454; `scripts/local-system/system-definition.ts:839-861`). **Proposal (DEC-F039-15)**: Dynamics 365 mock **3464**, portal site mock **3465**, app client mock **3466** (first proposed as 3455 to 3457; F-042 took those on the base, so CR-F039-PORTS-01 moved them). Each has an override variable (`DYNAMICS_MOCK_PORT`, `PORTAL_MOCK_PORT`, `APP_CLIENT_MOCK_PORT`) and replaces the generic readiness part `mock-SYS-015`, `mock-SYS-019` or `mock-SYS-024` (`sys-015`, `sys-019` and `sys-024` join `SEEDS_WITH_THEIR_OWN_PART`).

## R-11 Seeds and answer key (FR-028 to FR-033)

- **Observed**: pack `2.31.0` (`data/synthetic/config/pack.json`). `sys-015.json`, `sys-019.json` and `sys-024.json` hold only the two fault fixtures each (`FAULT-SYS-0nn-DUPLICATE`, `FAULT-SYS-0nn-MALFORMED`). The started system serves them with the generic readiness parts `mock-SYS-015`, `mock-SYS-019` and `mock-SYS-024` (`scripts/local-system/system-definition.ts:593-604`).
- **Decision (Proposal, as DEC-F040-01, DEC-F039-08)**: build and test at the branch's version. The last task raises the pack to the **next free minor at merge time**, re-derives every seed, and stops until the product owner has written the seed review records.
- **Answer key (Decision A-08 at G2; mechanism Proposal, DEC-F039-09)**: each entry records `catalogueVersion` and two expected-result blocks:
  - `asCatalogued`: the result with the catalogue as it stands. Today that is fail-closed: CON-19 and CON-21 enabling refused; CON-20 allowed calls succeed with no record content, and refused calls are refused.
  - `withTestOnlyCatalogueView`: the result under R-04's view. This is the data-flowing result, and it becomes `asCatalogued` when OI-01 is recorded as P-01 and the pack is rebuilt.

  Tests take every expected result from the key (constitution P10), count the cases they ran, and fail on zero.

## R-14 Pack data the spec counts on (FR-028, FR-029)

- **Observed**:
  - `data/synthetic/organisations/organisations.json` holds 10 organisations with `isStakeholderOrganisation: true`, plus ORG-ACT and ORG-EVO.
  - `persons/cast-plan.json` holds 40 `personKind: "government"`.
  - So FR-028's 10 accounts and 40 contacts hold exactly.
  - The open consultation PACK-ITEM-730001 exists (`public-sources-plan.ts:173-189`) with 3 SYS-023 submissions. The 30 SYS-019 submissions are new items to that consultation.
  - Seeded users: SEED-USER-001 (engager, network, sensitive) to SEED-USER-006 (support_admin, no scope) (`seeded-user-aliases.ts:35-43`).
- **Decision (Proposal, DEC-F039-16, data designer)**: build rules DSB-01 to DSB-04, PCB-01 and PSB-01 to PSB-02 (`data-model.md` §8).
  - The two access plants use `network` scope at `sensitive`, not a ring-fenced scope or `restricted`, because FR-029 forbids restricted content and `retail-facing` is ring-fenced.
  - The out-of-date titles reuse another cast member's existing title, so no new text is written (Manifest decision 5).
  - Submission text comes from six fixed procedural templates written at build time under WVR-002 (SYN-SAF-03, SYN-SAF-04). Nothing is decided or stated as fact.

## Sources used

See `plan.md` "Sources used".
