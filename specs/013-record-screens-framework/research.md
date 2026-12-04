# Research — F-013 Record screens framework

**Ready for review.** Phase 0 of the plan. Each item gives the decision, why, and what else was weighed. Facts read
from the code in this branch are marked **Observed** (read in this session); reasoning is marked **Inferred**. Items
that need a person are named decisions (`DEC-F013-…`) or open items (`OI-F013-…`) with an owner and a gate; none is
marked as satisfied. No `NEEDS CLARIFICATION` remains in the Technical Context.

## R-01 One definition of the started system

- **Observed**: `scripts/start-local.ts` holds three overlapping starts: `startLocalMockSuite`/`startLocalMocks`
  (mock-control, flows, records, documents), `startLocalSuite` (F-004: mock-control, identity mock, records mock,
  backend, flows mock, documents mock) and `startLocalSimulation` (F-043: a second mock-control with its own
  `MockRunManager`, the direct-call proxy, the scenario engine, the probe readiness check, one run per seed and the
  SYS-011/SYS-012 seedless mocks). `main()` runs `startLocalSuite` then `startLocalSimulation`. The end-to-end setup
  (`tests/e2e/global-setup.ts`) calls `startLocalSuite` only; other tests start parts by hand
  (`tests/support/access-backend.ts`, `tests/helpers/backend-harness.ts`, `tests/support/background-harness.ts`).
- **Decision**: one module, `scripts/local-system/system-definition.ts`, lists every part in start order with its
  start, ready check and stop. `npm run start:local` (`scripts/start-local.ts` `main`) and the shared test helper
  `tests/helpers/started-system.ts` (`startSystem()`) both call `startLocalSystem(definition, options)` from
  `scripts/local-system/start-system.ts`. The only differences allowed are options: ports (settings defaults versus
  `0` for free ports), where result lines go, and the test-only proving door of DEC-F013-01. A test
  (TS-04) compares the parts and wiring the two produce.
- **Why**: FR-004 ("one definition of what is started, so they cannot drift"), constitution 1.4.0 P3 and P10.
- **Alternatives**: (a) keep the three functions and call all of them from the helper: they already drift (two
  run managers, two mock-controls); (b) a process manager or container compose file: a new tool and no in-process
  addresses for tests.

## R-02 What the started system must contain

| Part (result-line name) | Owner | Started today by `npm run start:local`? (Observed) | F-013 action |
|---|---|---|---|
| `mock-control` | F-002 | Yes, twice (suite and simulation) | One mock-control and one `MockRunManager` for every mock (R-12) |
| `identity-mock` | F-004 | Yes | Unchanged; the web origin is registered from the started web app's address (R-03) |
| `record-store` mock | F-005 | Yes | Unchanged; CR-F013-01 adds sort and one-table search to it (R-08) |
| `document-store` mock | F-007 | Yes | Unchanged |
| `flows-mock` | F-012 | Yes | Its run credential is handed to the background service (CON-09 mock key) |
| `mock-SYS-0nn` for every seed, `mock-SYS-011`, `mock-SYS-012` (with `sys-010` mounted) | F-003, F-008, F-043 | Yes, through `startLocalSimulation` | Moved into the one definition on the shared run manager |
| `direct-call-proxy`, `scenario-engine`, `ring-fence-probe` readiness | F-043 | Yes | Unchanged, in the one definition |
| `backend` (BFF) | F-004, F-006, F-008, F-010, F-013 | Yes, but F-008's elevation routes are **not mounted** (`services/bff/src/api/elevation-routes.ts` exists; `server.ts` routes only `/api/*` F-004/F-006 paths) | Mount F-008's routes (DEC-F013-03) and F-013's three read doors |
| `background-service` | F-012 | **No** (`npm run start:background` is separate and needs `CON09_MOCK_KEY` set by hand) | Started by the definition with the flows-mock credential and the simulation profile |
| `web-app` | F-010 | **No** (`npm run dev:web` is separate; Playwright starts it) | Started by the definition (R-03) |

**Gap list carried into the door inventory** (FR-003): elevation operations (F-008, 7), job-control operations
(F-012, 10 including the two health operations), F-013 read doors (3). Each answers today as unwired when the system is started (Inferred
from the routing code), which is the failure F-006 T120 found late.

## R-03 The web app in the started system

- **Decision**: start Vite's dev server through its JavaScript API (`createServer` from `vite`, the pinned
  devDependency `7.3.8`) with `apps/web/vite.config.ts`, setting `SRIH_WEB_BACKEND_URL` to the started backend and
  the port to the setting (5173) for the command or `0` for the helper. The identity mock is created after the web
  port is known, with that origin as its redirect address, as `startLocalSuite` already does for 5173 (Observed).
  `vite.config.ts` has `strictPort: true` and a fixed port; F-013 reads the port from `SRIH_WEB_PORT` (default 5173)
  so the helper can pass a free one.
- **Why**: FR-001 (web app at a local address), FR-004 (free ports), no new dependency; the dev server is what
  `dev:web` and the end-to-end suite already run.
- **Alternatives**: a production build served by `vite preview` (adds a build step to every start, about a minute,
  and still needs the same port handling); a separate static server (new code with no requirement).

## R-04 Live mode refused, no credential, synthetic data only

- **Decision**: before any part starts, `start-system.ts` checks (1) the environment profile's `mode` is
  `simulated`; (2) every connector mode setting the parts read resolves to `simulated` through F-002's
  `connectors/shared/mode.ts` `selectConnectorMode`; (3) F-043's `loadSimulationSettings` environment guard passes.
  Any `live` value stops the start with "Live mode is not allowed in a simulation environment. Nothing was started."
  The only credentials are mock credentials made at this start (identity mock CON-01 credential in
  `LocalVaultStandIn`, mock run credentials), as today (Observed). Seeds load only from `data/synthetic/seeds/`
  through the existing seed loaders, which refuse another pack version (SYN-SEED-04, Observed).
- **Why**: FR-006, SIM-MCK-08, IT-42, NFR-INT-02, NFR-INT-10, manifest decision 2 and 6.

## R-05 Door inventory: source of truth

- **Decision**: `scripts/local-system/served-contracts.ts` lists every merged contract the started system serves,
  with the part that serves it: F-004 `bff-auth.openapi.yaml` and F-010 `bff-me.openapi.yaml` (backend),
  F-006 `access-bff.openapi.yaml` (backend), F-008 `elevation-api.openapi.yaml` (backend), F-012
  `contracts/background/job-control.openapi.yaml` (background service) and F-013 `records-bff.openapi.yaml`
  (backend). A guard test (TS-06) reads every `*.openapi.yaml` under `specs/*/contracts/` and `contracts/` and fails
  if one is neither listed nor in the same file's exclusion list with a reason (mock and vendor-copy contracts:
  mock-control, identity mock, record-store Web API, document-store Graph, flows, audit-labels, security-monitoring,
  privileged-access, seedless runs, direct-call proxy, scenario engine, mock-control extensions,
  record-store-access).
- The inventory (`tests/system/door-inventory.test.ts`, through the helper) signs in through the identity mock as
  the seeded user the operation's contract allows (PKCE flow in `tests/helpers/identity-mock-harness.ts`, Observed),
  or with the background service's mock-token verifier for job control, calls each operation once with the smallest
  valid input, and fails naming `METHOD path (operationId)` if the reply is: 404 with an empty body on a declared
  path, 501, or 503 while no fault is set. Any status the contract declares for that operation otherwise passes
  (for example F-006's scope change, which refuses every caller until F-049, CR-F006-04, Observed).
- **Why**: FR-003, SC-001, P10; one list (P3) that later features extend by one line.
- **Alternatives**: an `x-srih-served-by` extension in each contract (edits other features' contracts, P3 CR needed
  for each); reading routes from code (proves the code, not the contract).

## R-06 Mounting F-008's elevation operations (DEC-F013-03)

- **Observed**: `elevation-api.openapi.yaml` 1.1.0 declares `servers: https://localhost/bff` and paths
  `/v1/elevation-requests…`, `/v1/security/access-report`; it says "Served by services/bff". `createElevationRoutes`
  exists in `services/bff/src/api/elevation-routes.ts` and is used only by tests.
- **Decision (proposed, DEC-F013-03)**: mount the routes at the contract's own base, `/bff/v1/…`, through the same
  request steps as `/api/*` (request identifier, rate limit, input limits, token checks). No contract change.
- **Alternative**: mount under `/api/v1/…` and raise a CR on F-008's contract to change its server URL. Rejected as
  the default because it changes a merged contract for no user-visible gain; the approver may choose it.
- **Owner**: architect (WVR-001), by G3.

## R-07 The three read doors

- **Decision**: three operations in `contracts/records-bff.openapi.yaml`, served by the backend:
  - `listRecords`: `GET /api/v1/records/{table}` with `fields`, up to 5 `filter.{field}` equality filters on fields
    the table marks filterable, `sort` and `order`, `includeArchived`, `pageSize` (1 to 100, default the setting, 25)
    and `cursor`.
  - `getRecord`: `GET /api/v1/records/{table}/{id}` with `fields`.
  - `searchRecords`: `POST /api/v1/records/{table}/search` with a JSON body `{ keyword, fields, pageSize, cursor }`.
    POST keeps the keyword (possibly a name, `general-personal`) out of the address, proxy logs and browser history
    (FE-17, BE-20). It is marked `x-srih-door-kind: read`: it changes nothing and takes no idempotency key.
- Each door calls F-006's merged read operations in `services/bff/src/access/access-reads.ts` (`listRecords`,
  `readOne`, `searchRecords`, Observed) through `createAccessRequest`, so each runs F-006's read sequence: role step,
  store call as the signed-in user, second check (`canSee`), masking, `logReturnedRows` → `loggedReadOf` →
  `AccessLog.write`, fail closed with `log_unavailable` (G2 condition 1). F-013 writes no logging code.
- The reply adds what the building blocks need and F-006 does not return: `maskedFields` (the asked fields in
  `hiddenFieldsOf(user, table)`, so a masked field is never confused with an empty one, FR-019), `allowedActions`
  (F-006 `decideAction` for `view`, `edit`, `approve`, `export`, `delete` on the record's facts, FR-017),
  `sensitivity` and `state`. `scope` is never returned (FS §9.6).
- **Why**: FR-032, FR-012, FR-017, FR-019, FR-030; P3 reuse of F-006's code; P6 (the store is read as the user).
- **Alternatives**: GET search with `q=` (keyword in addresses and logs); one generic `/query` door (harder to
  read, harder to lint against the conventions).

## R-08 Sort and one-table search need a change to F-005 (CR-F013-01, DEC-F013-04)

- **Observed**: F-005's `ListQuery` has `where` (equality), `hasRole`, `fields`, `includeArchived`, `pageSize` and
  `cursor`, but **no sort**; the records mock lists `$orderby` among what it leaves out (`mocks/record-store/
  description.ts`). `searchRecords(keyword, options)` searches every business table (`SearchOptions`: `top`,
  `cursor`, `count`) and returns `{ table, id, display }` only; the mock's search request already takes `entities`
  (`mocks/record-store/lookups.ts`).
- **Decision (proposed)**: change request CR-F013-01 on F-005's port, contract and mock, additive only:
  1. `ListQuery.orderBy?: { field: string; direction: "asc" | "desc" }` (one sortable field; the id is always the
     tie-breaker so no record appears twice across pages); the connector sends `$orderby=<column> <dir>,<id> asc`;
     the mock supports exactly that form.
  2. `SearchOptions.tables?: [TableName]` (exactly one table in F-013's use) and `SearchOptions.fields?: string[]`
     (canonical fields to return per hit, 1 to 60, mapped to the search request's `entities[].selectColumns`); the
     reply's hits gain `fields` when asked. Search columns stay those the store marks searchable (CHK018, RS-10).
  3. `cursor` limits unchanged: search 0 to 10,000; list as F-005.
- F-006's `access-reads.ts` passes `ListQuery` and `SearchOptions` through unchanged, so it needs no change beyond
  carrying the new fields (Observed: it spreads `query` and passes `options`).
- **Vendor facts to confirm** (OI-F013-01): Dataverse search v2's per-entity select and Web API `$orderby` with a
  paging cookie, confirmed by a person against the vendor's documentation before sandbox mode, as F-005 did for its
  copied interface (DEC-F005-15).
- **Alternative**: sort and filter in the backend over one store page: wrong across pages (a record sorted onto
  another page is missed or repeated); read every row: unbounded (FR-008).
- **Owner**: architect (F-005 owner role, WVR-001), by G3. Approving G3 approves the CR.

## R-09 The cursor carries no query text

- **Decision**: the door's `cursor` is opaque: base64url of `{ v: 1, s: <store cursor>, q: <binding> }`, where the
  binding is HMAC-SHA-256 over the canonical query (table, fields, filters, sort, archived option, page size, and for
  search the keyword) with a key made at each backend start and held only in memory in simulated mode; in hosted
  mode one key shared by every instance is read from configuration (F-011 Key Vault; OI-F013-04, G3 item 11). A cursor whose binding does not
  match the request is refused `400 bad_request` naming `cursor`. The store cursor is F-005's `$skiptoken` or search
  `skip` (Observed: `record-store-connector.ts` takes only the token, never the next link's query). A restart makes
  old cursors invalid; the list then starts again at page 1 (the web app handles `400 cursor` by reloading page 1).
- **Why**: G2 decision "a cursor carries no query text"; a binding stops a cursor of one query being replayed with
  another (threat T-04).
- **Alternatives**: the store cursor as is (binds nothing); a server-side cursor table (state in the backend, P20).

## R-10 Problem replies and what the user is told

- **Observed**: `services/bff/src/api/problem.ts` holds the one problem list (F-004 + F-006): `not_signed_in`,
  `not_allowed`, `bad_request`, `throttled`, `identity_unavailable`, `not_found`, `unavailable`, `log_unavailable`,
  `conflict`, `incomplete_settings`, `outcome_unknown` (sent with type `unavailable`), as `urn:srih:problem:<type>`
  with `title`, `status`, `detail`, `requestId` and optional `field`.
- **G3 decision (items 3 and 5)**: CR-F013-02 part B adds `identity_unavailable` and `outcome_unknown` to F-006's
  `Problem` type list; `outcome_unknown` is then sent with its own type and recognised by type, never by title.
- **Decision**: F-013 defines no problem type of its own (FR-031). The read doors map connector failures in one new helper,
  `services/bff/src/api/record-door-problems.ts`: `not_found`/refused → `not_found` (one body, FR-020);
  `throttled` → `throttled` with `Retry-After`; `timeout`, `unavailable`, `bad_data` from the store → `unavailable`;
  a hidden-field filter (`bad_data` with a field, F-006) → `bad_request` naming the field; a role-step refusal →
  `not_allowed`; log not written → `log_unavailable`.
- The web app holds one message table, `apps/web/src/shared/records/problem-messages.ts`, keyed by problem type and
  by **context** (`read` or `save`), because the spec's own words differ by context for the same type (Story 4
  scenario 4 "Your change was not saved" for a throttled save; the list's "Something went wrong getting these
  records. Try again." for a failed read). This reading of FR-034 ("one message per type") is DEC-F013-06.
- A reply that is not a problem reply or not the contract's shape (bad data) is treated as `unavailable` in the
  context; a network failure is its own entry `down` (Story 4 scenario 6).

## R-11 Proving the form and the save conventions (G2 Q2 option a; DEC-F013-01)

- **Constraint (G2)**: no generic write door; F-006's scope-change door is not used; Story 4 scenarios 9 and 11 (and
  with them 2 to 10) are proved through the started system's records mock at the backend-for-frontend level and
  recorded as a P10 gap carried to F-014.
- **Decision (proposed, DEC-F013-01)**: a **test-only proving door** in `tests/stand-ins/framework-write-door.ts`:
  `PATCH /api/test/records/{table}/{id}` (one field change with `If-Match` and `Idempotency-Key`) and
  `POST /api/test/records/{table}/{id}/links` (one link per call). It runs inside the started backend only when the
  shared helper is called with `{ provingWriteDoor: true }`; it calls F-005's `updateRecord`/`associate` as the
  signed-in user through F-006's access request, and keeps replies with F-006's `createIdempotentReplies`
  (decide before replay, P7). It reaches the backend through one new option of `createBackendServer`,
  `testRoutes`, which the server accepts only when the profile mode is `simulated` and `SRIH_TEST_HARNESS=1` (the
  marker only files under `tests/` set, as `start-local.ts` already uses it, Observed); otherwise the server refuses
  to start (threat T-08). `npm run start:local` never mounts it; a layout test (TS-30) fails if anything under
  `services/`, `apps/` or `scripts/start-local.ts` imports it, and the door inventory checks it is absent from the
  command's system. The form's saves then reach the records mock, in each fault mode, through the real backend
  pipeline and CON-08.
- **Recorded as** GAP-F013-01 (P10 gap): "the form is proved against a test-only door, not a merged product door;
  F-014's first write door repeats Story 4 scenarios 2 to 11 through its own door." Never reported as done.
- **Alternatives**: (a) component tests only, with a stubbed fetch (does not reach the records mock's fault modes:
  weaker than G2 asks); (b) a product write door hidden behind a setting (a generic write door, refused by G2).
- **Owner**: product owner and security lead (WVR-001), by G3.

## R-12 One run manager, one reset

- **Decision**: the definition makes one `MockRunManager` and passes it to the identity, records, documents and
  flows mocks and to `startSimulationEnvironment` (which takes its own today, Observed). If
  `startSimulationEnvironment` cannot take a manager, F-013 adds an optional `manager` option (additive change to
  F-043's shared module, named here). The helper's `resetMocks()` calls the mock-control `resetMockRun` operation
  (F-002 contract, Observed) for every run of that manager, so every mock returns to its seed with no restart
  (FR-007).

## R-13 Building blocks with no new package (closes spec OI-01)

- **Decision**: React `19.3.1` components and CSS using F-010's design tokens (`packages/design-tokens`,
  `apps/web/src/shared/design-tokens.css`), a plain `<table>` with `<th scope="col">` and `aria-sort`, native
  `<details>`/`<summary>` for collapsible sections, and the shell's History-API routing
  (`apps/web/src/shared/shell/routing.ts`, no router package, Observed). No table, form or component library.
- **Why**: P3, P15; the radar lists a table package at `trial` only, which would need an ADR and a G3 change
  request (spec OI-01). Nothing in FR-008 to FR-022 needs virtualisation or column resizing.
- **Alternative**: the trial table package (new dependency, ADR, licence and bundle-size review).

## R-14 Where the building blocks are shown in the started web app (DEC-F013-02)

- **Constraint**: F-013 adds no screen for any record type (A-02), yet Story 2 to 4 scenarios need a page that opens
  a list and a record in the started system.
- **Decision (proposed)**: a **proving page** under `apps/web/src/features/framework-proving/`, at
  `/framework/records/{table}` and `/framework/records/{table}/{id}`, registered in the shell's page list only when
  the web settings' mode is `simulated`. It renders the list and record building blocks over the proving tables
  (R-16) with the columns, filters and facts the design reference proposes. It has no navigation entry. In a sandbox
  or live build the paths show the shell's not-found page (TS-31).
- **Alternative**: build F-014's person list now (a record-type screen, out of scope); a component-test runner
  (a new dependency).
- **Owner**: product owner, by G3.

## R-15 List view state

- **Decision**: an in-memory store per signed-in session (`apps/web/src/shared/records/list-view-state.ts`, a module
  map keyed by list id, provided through React context). It survives moving between pages of the app and is
  cleared on sign-out or reload. Not in the address (FE-17), not in `sessionStorage` or `localStorage`
  (`general-personal`, G2).
- **Alternative**: `sessionStorage` (survives reload, but writes a search term to browser storage).

## R-16 Proving tables and pack additions (FR-040, FR-041; DEC-F013-05)

- **Observed** in `data/synthetic/seeds/sys-006.json` (pack 2.4.0): 230 `srih_issues`, 163 `srih_interactions`,
  32 `srih_commitments`, 16 `contacts`, 12 `accounts`, 16 `srih_risks`; no archived record (`statecode` 1: 0);
  sensitivity general 292, sensitive 54, restricted 31; scopes network 194, retail-facing 160, hub-wide 22.
  Seeded hub users (`data/synthetic/generated/seeded-hub-users.json`): network-only, retail-only and both scopes;
  every clearance level; 15 without the column profile.
- **Decision**: proving lists: **issue** (large: paging past 100 for at least one user) and **commitment** (small:
  one page, empty state for a user with no scope). Record page: **issue** and **organisation** (header facts from
  design reference §5). The generator gains `data/synthetic/framework-items.ts`, adding by script from the existing
  cast and phrase banks: archived issues (at least 2), one issue whose subject looks like markup, one organisation
  whose name is at the canonical model's maximum length, and planned search terms (at least one matching only a
  restricted record). It checks, and extends if not met, that one seeded user sees more than 100 issues. The answer
  key gains `data/synthetic/answer-key/framework-answer-key.json` (schema `contracts/framework-answer-key.schema.json`),
  computed from the seed and the access settings seed with F-006's rule (`seededUsersWhoMaySee`, Observed).
- **Pack version (proposed, DEC-F013-05)**: additive minor `2.5.0`, every seed re-derived in the same change, with
  the check that every mock still starts (as DEC-F012-04 did). **Risk** (OI-F013-02): if the identity seed
  `sys-001.json` changes, F-004's seed loader refuses it until a person records a new directory review (F-004
  FR-033, Observed in `tests/e2e/e2e-seed.ts`). The task that regenerates checks whether `sys-001.json` changed; if it
  did, the run stops for the person.
- **Owner**: synthetic-data owner (product owner role, WVR-001), by G3.

## R-17 Access probe

- **Observed**: F-043's probe has a `DoorRegistry` with door ids `records-interface`, `document-links`, `reports`,
  `assistant`, `backend-for-frontend`, `connector-endpoints`, `webhook-entry-point`; features register adapters
  with `registerDoorAdapter` (F-007 did so for documents).
- **Decision**: F-013 registers one adapter per read door under `records-interface` (list, one record, search),
  addressed at the started backend. Each attempt signs in as the probe identity's seeded user and asks for a known
  item the identity may not see; any reply that carries it is a leak. The probe report lists a result per F-013
  door (SC-002). Which seeded users the cast's probe identities map to is read from
  `data/synthetic/seeded-user-aliases.ts`; **ASSUMPTION**: every probe identity has a seeded hub user the identity
  mock signs in. The first probe task checks it and stops if not.

## R-18 One request identifier through four logs (FR-033)

- **Observed**: the web app sends `X-Request-Id` (`apps/web/src/shared/request-id.ts`, `bff-client.ts`); the backend
  keeps a valid one (`request-id.ts`) and passes it to the gateway (`gateway.forUser(user, requestId)`); F-005 tests
  show the connector sends it to the mock as `x-ms-client-request-id` and the mock logs it
  (`tests/integration/record-store-request-id.test.ts`).
- **Decision**: the records client sends a new identifier per request; the test (TS-24) reads it from the browser
  request (Playwright), the backend's auth log line, the connector's diagnostic line and the mock's request log.

## R-19 Dates and text

- **Decision**: one formatter, `apps/web/src/shared/format/date-time.ts`, using `Intl.DateTimeFormat("en-AU",
  { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Sydney" })` → "27 Nov 2026"; Canberra uses
  the `Australia/Sydney` zone. Text is rendered only as React text nodes; no `dangerouslySetInnerHTML` (lint rule
  already in F-010's ESLint setup, Inferred; TS-27 checks).

## R-20 Size of the feature (G2 40-task cap; DEC-F013-07)

- **Inferred** estimate: Story 1 about 12 tasks, Story 2 about 8, Story 3 about 6, Story 4 about 7, Story 6 about 5,
  Story 7 about 5, Story 8 about 4, plus CR-F013-01 and contract checks: about 49, above 40.
- **Proposal** for the tasks gate: move User Story 7's components that no F-013 block uses (tile, card, role chip,
  AI label, source link: FR-035 in part) to a follow-up feature, keeping the status chip, sensitivity badge, buttons,
  masked value and empty/error/loading states the blocks need. A person decides at G4 (DEC-F013-07).

## Sources used

See `plan.md` "Sources used".
