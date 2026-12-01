# Tasks: Sign-in with Entra ID

**Input**: Design documents from `specs/004-sign-in-with-entra/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, test-strategy.md, threat-model.md, connector-specification-con-01.md, mock-specification-identity.md

**Tests**: Included. Repository governance requires a failing test before any code that changes behaviour (AGENTS.md; constitution P10). Every test task says what a caller observes (a status, a problem `type`, a body, a log line, a rendered message). Test names start with the trace ID (test-strategy.md).

**Line format**: `- [ ] T### [P?] [US?] Description — files (requirement IDs; test: the task that proves it)`. Task numbers are the ones used in "Dependencies" and "Parallel execution" below.

**Labels**: Source = a requirement ID from `spec.md`. Proposal = a choice the plan makes. Nothing here is an Assumption unless marked `ASSUMPTION:`.

## Human prerequisites (not tasks)

A person must do each of these; no task writes these files (`governance/**`, `environments/**` are human-owned, AGENTS.md). Each has an owner and the first task it blocks.

| # | What | Owner | Blocks | Source |
|---|---|---|---|---|
| H1 | **Done on the base branch** (decided at tasks feedback #1): the permission register lists `access_as_user` as approved and `Directory.Read.All` as approved for the UST internal environment only. The base branch is merged into this feature branch before implement, so T009 passes | Security lead | T009 (gate); no task may write either scope name before it passes | O-01, DG-02, FR-012 |
| H2 | UST profile in `environments/`, placed by a person before the pilot (shape: `contracts/environment-profile.schema.json`; values: quickstart.md prerequisite 3). **Until then `npm run start:local` uses the fixture profile** (T055, T056) | Tech lead | The pilot start against the real profile; not a build blocker | DG-08 |
| H3 | **Confirmed** (tasks feedback #1, DG-06): the six storyline accounts, the no-hub-group account and the 12 groups, as proposed in P-05 and P-08 | Product owner | Nothing; T104 notes it | DG-06 |
| H4 | The invented names come from the name lists that **F-048** adds. T140 and T141 derive `data/synthetic/config/invented-names.json` from them by script, valid against `contracts/invented-names.schema.json`. No person writes a separate list. F-048 must be merged, and this branch must have taken the base branch, before T104 | F-048 (merged), then the implementer by script | T104 and every task after it | DG-07, O-03 |
| H5 | Review record `governance/approvals/004-sign-in-with-entra/directory-review-<generationId>.yaml` for the generated seed, recorded by the named reviewer after the seed is generated; the tasks stop at T125 | Named reviewer | T125 (the mock reports ready only after it) | DG-17, FR-033 |
| H6 | SYS-001 residency recorded in the catalogue; then the location check compares the profile value with it | Architect | Not a blocker; the known limit stands (decided, DG-10) until then (T125 records which) | DG-10, O-02 |
| H7 | Install the CI additions written by T130 | Tech lead | G5 | AGENTS.md (CI is under `.github/`) |
| H8 | Sandbox run (IT-01, parity, SC-002 and SC-009 sandbox halves, `acct` claim, group claim) using T131 | Person with UST tenant access | G6 and F-036; not a build blocker | NFR-SEC-A02, DG-15 |

If a task needs a package, file or decision that the plan does not list, stop and raise a G3 change request; do not install or invent it (AGENTS.md "New dependencies").

**G3 changes raised by these tasks** (listed in plan.md "Changes to the G3-approved plan"; the product owner approved them at tasks feedback #1): three type and test packages (`@types/react`, `@types/react-dom`, `@testing-library/dom`), and two `start:local` options, `--profile` and `--identity-seed`.

**Setting with no approved source** (decided, DG-05): no approved source gives the CON-01 rate limit and none is invented. It is a profile setting. Tests use a test-only value in the fixture profile (T007), marked as a placeholder; the real value is set before sandbox mode (T131).

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Packages, commands, test configuration and fixtures that every later task uses. T009 is the first task: it runs before any task that writes a scope name (T007 writes `access_as_user` into the fixture profiles).

- [X] T009 Gate check before any code names a scope: run `python3 governance/scripts/check_graph_scopes.py` and confirm the register lists `Directory.Read.All` (approved for the UST internal environment only) and `api://<bff-app-id>/access_as_user` with status approved; H1 is done on the base branch, merged into this branch before implement; if the check still fails, stop with a G01 stop note — no file changes (FR-012, NFR-SEC-A07, NFR-SEC-A11; MS-06)
- [X] T001 Install the eighteen packages named in plan.md "New packages and licences" with `npm install --save-exact`, each pinned exactly at install: the fifteen (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `@azure/msal-browser`, `@azure/msal-react`, `jose`, `ajv`, `ajv-formats`, `yaml`, `openapi-typescript`, `@testing-library/react`, `jsdom`, `@playwright/test`, `@axe-core/playwright`) and the three approved for types and tests only (`@types/react`, `@types/react-dom`, `@testing-library/dom`); record each installed version and the licence the registry reports in `specs/004-sign-in-with-entra/implementation-notes.md` for the G5 lock-file review; do not use a package with no licence or one off the allow list — `package.json`, `package-lock.json` (FR-002, NFR-ARC-11, NFR-INT-09; DG-01)
- [X] T002 Add the scripts `dev:web`, `test:e2e` and `generate:api-types` exactly as plan.md "Commands" gives them, and leave `build`, `test`, `lint`, `type-check`, `generate`, `validate` and `start:local` names unchanged — `package.json` (FR-002, FR-023)
- [X] T003 [P] Write a failing test that `npm test` runs no Playwright spec (a file under `tests/e2e/` is not collected by Vitest) and that `npm run type-check` fails on a deliberate type error in `apps/web/src/` — `tests/integration/root-quality-commands.test.ts` (NFR-001, FR-002; test: itself)
- [X] T004 Make T003 pass: add a Vitest configuration that excludes `tests/e2e/**` and allows `*.test.tsx` with the `jsdom` environment set per file, add `apps/web/tsconfig.json` (bundler resolution, `jsx`, strict), and extend the type-check command to include it — `vitest.config.ts`, `apps/web/tsconfig.json`, `scripts/run-quality-checks.ts` (NFR-001, FR-002; test: T003)
- [X] T005 [P] Write a failing test that `.gitignore` holds `.local/` and that `git check-ignore .local/tls/key.pem` reports it ignored — `tests/security/local-tls-ignored.test.ts` (NFR-002, FR-032; threat T-25; test: itself)
- [X] T006 Add `.local/` to `.gitignore` so T005 passes — `.gitignore` (NFR-002; test: T005)
- [X] T007 [P] Add two synthetic fixture profiles that conform to `contracts/environment-profile.schema.json`: a simulated one (loopback issuer, `mode: simulated`, `environment: developer`, `session.timeoutValueStatus: placeholder`, `directoryConnector.rateLimit` set to a test-only value marked as a placeholder, DG-05) and a sandbox one (non-loopback issuer on a reserved example domain, `mode: sandbox`); invalid variants are built by mutation inside the tests, not stored — `tests/fixtures/environment-profiles/simulated.json`, `tests/fixtures/environment-profiles/sandbox.json` (FR-005, FR-007, FR-009, FR-034, NFR-ARC-10; DG-05)
- [X] T008 [P] Add a test helper that writes a small in-memory-built synthetic identity seed (both tenants; the pack version is read from `data/synthetic/config/pack.json` each time the helper runs and is never written as a literal, so the fixture seed follows the pack to 1.1.0 when T120 moves it; one account of each kind: `hub_user_active`, `no_hub_group`, `disabled_leaver`, `gov_sim_mailbox`; placeholder names such as "Test User 01", simulation domains only, no prose) to a temporary folder and returns its path; it is used only by tests that run before the real seed exists, and the file lives outside `data/synthetic/seeds/` so the review check never applies to it — `tests/helpers/mini-identity-seed.ts` (FR-004, FR-032, NFR-003; test: used by T019 onward)

**Checkpoint**: Commands, fixtures and the scope gate are ready.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The environment profile, shared modules, the identity mock and local TLS that every user story uses. No story work starts until these pass.

**Contracts and profile**

- [X] T010 [P] Write failing contract tests for the six files in `contracts/`: each JSON Schema compiles under `ajv` strict mode; each OpenAPI file parses; a valid sample is accepted and the same sample with one undeclared property is refused; every `/api/*` operation in `bff-auth.openapi.yaml` declares its 401, 403 and 429 and `X-Request-Id`, and the `/health/*` operations declare `security: []`; every identity-mock operation declares an error body — `tests/contract/f004-contracts.test.ts` (FR-005, FR-020, FR-021, FR-024, FR-031, FR-033, SIM-MCK-01, SIM-MCK-13, SIM-CON-03; test: itself)
- [X] T011 [P] Write failing profile-loader tests: the simulated fixture loads; a sandbox or live profile with `localhost`, `127.0.0.2`, `[::1]` or `0.0.0.0` in `trustedIssuer`, `metadataUrl`, `tokenUrl` or `graphBaseUrl` is refused with a plain message; `mode: simulated` with `environment: client` is refused; `timeLimitSeconds` not greater than `slowNoticeSeconds` is refused; `live` in a simulation environment is refused through `selectConnectorMode`; `processingLocation` other than `Australia` is refused; an empty `hubGroupIds` is refused — `tests/unit/environment-profile.test.ts` (FR-005, FR-007, FR-009, FR-015, FR-016, FR-034, NFR-ARC-10, NFR-ARC-13, NFR-INT-05; threat T-05, T-20; test: itself)
- [X] T012 Implement the profile loader (schema check with `ajv`, then the start-up guards T011 lists) — `services/bff/src/config/environment-profile.ts` (FR-005, FR-007, FR-009, FR-015, FR-034, NFR-ARC-10; test: T011)
- [X] T013 [P] Write failing secret-store tests: a credential is read by name from the local stand-in and the value is returned; an unknown name raises a plain error that never contains a value; no source file in the test run holds a credential literal — `tests/unit/secret-store.test.ts` (FR-013, NFR-SEC-A06; threat T-18; test: itself)
- [X] T014 Implement the `SecretStore` port and `LocalVaultStandIn` — `connectors/shared/secret-store.ts` (FR-013, NFR-SEC-A06; test: T013)
- [X] T015 [P] Write failing mock-token-verifier tests: a token signed with this run's key and issuer is accepted; a token signed by an unrelated key with a real-looking issuer is refused with 401; a token with a real-looking `tid` is refused; the verifier holds no key on disk — `tests/unit/mock-token-verifier.test.ts` (FR-007, FR-022, SIM-M365-04, SIM-MCK-18, NFR-INT-10; threat T-22; test: itself)
- [X] T016 Implement the shared mock-token verifier — `mocks/shared/mock-token-verifier.ts` (FR-007, FR-022, SIM-M365-04, SIM-MCK-18; test: T015)
- [X] T017 [P] Write failing run-manager tests: a fixed `default` run exists at start; the reset listener returns a run's state to its seed and a token issued before the reset fails after it — `tests/unit/run-manager-default-run.test.ts` (FR-022, SIM-MCK-06, SIM-MCK-15; test: itself)
- [X] T018 Extend the run manager with the fixed `default` run and the reset listener — `mocks/shared/run-manager.ts` (FR-022, SIM-MCK-06, SIM-MCK-15; test: T017)

**Identity mock (built before CON-01; separate folder from the connector)**

- [X] T019 [P] Write failing contract tests: every identity-mock operation's reply validates against `identity-mock.openapi.yaml` (paging with `@odata.nextLink`, `$select`, `$top`, error body, throttled reply with `Retry-After`); a request with no key or token gets 401; a directory listing with a user token gets 403; the status page states the mock version, the interface version it copies, and what it leaves out including the joiner, mover and leaver operation — `tests/contract/identity-mock-contract.test.ts` (FR-020, FR-021, FR-022, SIM-MCK-01, SIM-MCK-04, SIM-MCK-07, SIM-MCK-13, SIM-MCK-16, SIM-MCK-17, SIM-M365-01, SIM-M365-02, SIM-M365-05; test: itself)
- [X] T020 [P] Write failing mock-pattern tests: UPN and mail use only the two simulation domains; group names start with `SIM `; key identifiers start with `MOCK-KEY-`; group members are users only; tenant identifiers are synthetic and match no real-tenant shape; every token carries `simulated: true` — `tests/unit/identity-mock-patterns.test.ts` (FR-007, FR-032, SIM-DAT-02, SIM-DAT-03, SIM-PRN-01; test: itself)
- [X] T021 [P] Write failing sign-in-journey tests against the mock: authorize with a PKCE challenge, `submitSignIn` as an account, `redeemToken` with the code and verifier, and the token carries that account's `oid`, `groups`, `acct: 0` and a lifetime equal to `session.timeoutMinutes`; a wrong verifier gives 400 `invalid_grant`; a disabled account, an account of another tenant and an unknown account each get no code (50057, 50020, 50034); Cancel gives no code; `refresh_token` is refused; an application token carries the role `Directory.Read.All`; after `signOut` the next authorize asks for an account again — `tests/integration/identity-mock-signin.test.ts` (FR-004, FR-009, FR-036, SIM-M365-01; threat T-12; test: itself)
- [X] T022 [P] Write failing reset tests: after sign-ins and changes, a reset returns users, groups and memberships to the seed and tokens issued before it fail — `tests/integration/identity-mock-reset.test.ts` (FR-022, SIM-MCK-06, SIM-MCK-15; test: itself)
- [X] T023 [P] Write failing test-token tests: `issueTestToken` honours `lifetimeSeconds`, `audience`, `tenantKey`, `omitScope`, `omitGroupsClaim` and `guestAccount`; a call without the mock-control credential gets 401 and a call with another run's credential gets 403 — `tests/integration/identity-mock-test-token.test.ts` (FR-020, FR-037, SIM-MCK-04; threat T-24; test: itself)
- [X] T024 [P] Write failing TLS tests for mock-control and the identity mock: a TLS 1.1 handshake is refused, TLS 1.2 is accepted, plain HTTP is refused — `tests/integration/tls.test.ts` (NFR-002, NFR-SEC-D01; test: itself; the backend and the web dev server cases are T044)
- [X] T025 [P] Write failing local-certificate tests: the script creates a certificate and key under `.local/tls/` on first run, reuses them on the second run, and writes nothing outside `.local/` — `tests/integration/local-certificate.test.ts` (NFR-002, FR-032; threat T-25; test: itself)
- [X] T026 Implement the local certificate script using `openssl` — `scripts/create-local-certificate.ts` (NFR-002; test: T025; ADR-002)
- [X] T027 Implement the identity seed reader: schema check against `contracts/identity-seed.schema.json`, refuse a seed that fails it with a plain message (the pack-version check is T119) — `mocks/identity/identity-seed.ts` (FR-024, FR-026, SIM-MCK-16; test: T019, T020)
- [X] T028 [P] Implement in-memory RS256 signing keys per tenant per run, key identifiers `MOCK-KEY-<tenantKey>-<n>`, new keys on reset — `mocks/identity/signing-keys.ts` (FR-007, FR-022; test: T015, T022)
- [X] T029 Implement run state: users, groups, memberships, authorization codes, mock sessions; reset rebuilds from the seed — `mocks/identity/identity-run-state.ts` (FR-022, FR-036; test: T022)
- [X] T030 [P] Implement the OpenID Connect routes (`getOpenIdConfiguration`, `getSigningKeys`, `redeemToken`, `signOut`) with the Entra error codes — `mocks/identity/oidc-routes.ts` (FR-004, FR-009, FR-020, SIM-M365-01; test: T019, T021)
- [X] T031 [P] Implement the sign-in page (account name only, Cancel, `SIMULATED DATA` marker, no password) and `submitSignIn` — `mocks/identity/sign-in-page.ts` (FR-004, FR-032, NFR-001; test: T021)
- [X] T032 [P] Implement the Graph routes (`listUsers`, `listGroups`, `listGroupMembers`) returning listings only to a token with the `Directory.Read.All` role — `mocks/identity/graph-routes.ts` (FR-020, FR-022, SIM-M365-01, SIM-M365-02; test: T019)
- [X] T033 [P] Implement `issueTestToken` with its overrides, behind the F-002 mock-control credential — `mocks/identity/test-token-routes.ts` (FR-020, FR-037; test: T023)
- [X] T034 [P] Implement the status page and the request log record for each operation (outcome, error code, request identifier; never the account name typed into the sign-in page) — `mocks/identity/status-route.ts` (FR-011, FR-021, SIM-MCK-07, SIM-MCK-12, SIM-MCK-17, SIM-M365-05; test: T019, T041)
- [X] T035 Implement the identity mock server on `node:https` with routes under `/runs/{runId}/`, started with the shared run manager and mock-control — `mocks/identity/identity-mock-server.ts` (FR-020, FR-021, FR-022, NFR-002; test: T019 to T024)

**Checkpoint**: The identity mock serves sign-in, tokens and listings over TLS from a fixture seed; the user stories can begin.

## Phase 3: User Story 2 - The backend accepts only that user's valid token (Priority: P1) 🎯 MVP

**Goal**: `GET /api/me` returns the caller's own identity and groups only for a valid token from the one trusted issuer, for a non-guest account that holds a hub group; every other request gets a refusal and no hub data.

**Independent Test**: Send the backend one valid token for a hub user and each refused kind (FR-005, FR-034, FR-037); only the active hub user's token returns their own identity.

### Tests for User Story 2

- [X] T036 [P] [US2] Write failing unit tests for `decideAuthOutcome`: each refusal reason (`token_missing`, `token_malformed`, `token_signature_invalid`, `token_expired`, `token_wrong_audience`, `token_wrong_issuer`, `mock_token_refused`, `guest_account`, `no_hub_group`, `group_claim_missing`) is returned for its input; a table test fixes the order; a mock token at a sandbox profile and at a `live` profile is `mock_token_refused` before any key fetch (the fetch spy is never called, and the result is the same with the key endpoint down); a wrong-signature mock token is `mock_token_refused`, not `token_signature_invalid`; a guest in a hub group is `guest_account`, not judged by groups — `tests/unit/auth-decision.test.ts` (FR-005, FR-007, FR-034, FR-037, NFR-SEC-A12, NFR-INT-10, SIM-CON-04; threat T-01 to T-06, T-29; test: itself)
- [X] T037 [P] [US2] Write failing pipeline tests: a valid `X-Request-Id` is reused; an absent one is replaced with a UUID v4; an invalid one gets 400 `bad_request`; every reply, 400 and 429 included, carries `X-Request-Id`; request number limit+1 in a minute gets 429 with `Retry-After`; an `Authorization` header over 8192 characters gets 400; `/health/live` and `/health/ready` are not rate limited — `tests/unit/bff-request-pipeline.test.ts` (FR-005, FR-011, FR-017; threat T-09; test: itself)
- [X] T038 [P] [US2] Write failing refusal tests against the running backend and the identity mock: missing, malformed, altered, expired (`lifetimeSeconds: -120`), wrong-audience, no-scope (`omitScope`) and Gov-Sim-issued (for an Evo-Sim account) tokens each give 401 `not_signed_in` and no `SignedInUser`; a `no_hub_group` account gives 403 `not_allowed`; `omitGroupsClaim` gives 403 with log reason `group_claim_missing`; `guestAccount` gives 403 `not_allowed` with log reason `guest_account` while the same account without it gives 200; a valid token gives 200 with exactly that account's own groups, and a token that carries no multi-factor claim is accepted with no extra step (FR-010); a second request with the same token is verified a second time (spy counts two); every error body validates against `Problem` with no extra properties — `tests/integration/bff-refusals.test.ts` (FR-003, FR-005, FR-010, FR-034, FR-037, NFR-SEC-A12, SIM-TEN-02; SC-002, SC-008, SC-012; threat T-02, T-03, T-04, T-06, T-07, T-29; test: itself)
- [X] T039 [P] [US2] Write failing mock-token-mode tests: the backend with the sandbox fixture profile refuses a mock token with 401 `mock_token_refused` when the issuer's keys are unreachable and when they are reachable; the identity mock refuses a token signed by a foreign key with 401; mock tokens are signed only by in-memory keys and carry a loopback issuer and a `MOCK-KEY-` key identifier — `tests/integration/mock-token-modes.test.ts` (FR-007, NFR-INT-10, SIM-M365-04, SIM-MCK-18; threat T-05, T-22; test: itself)
- [X] T040 [P] [US2] Write failing key-refetch test: 50 tokens signed with an unknown key and distinct random `kid` values inside the cool-down cause at most one key refetch in the mock's request log and every token gets 401 `token_signature_invalid` — `tests/integration/key-refetch.test.ts` (FR-005, NFR-SEC-A12; threat T-28; test: itself)
- [X] T041 [P] [US2] Write failing log tests: each request that reaches the backend writes exactly one log line holding `eventType`, `outcome`, `reason` (refusals), `requestId`, `objectId` (only when a validated token supplied it) and `mode`; no log line holds `eyJ`, an `@` character, a display name or a UPN; a sign-in the identity service refuses (cancelled, disabled leaver, Gov-Sim account at the Evo-Sim authority) is one entry in the identity mock's request log with outcome, error code and request identifier and the account name typed into the page is nowhere in it — `tests/security/auth-log.test.ts` (FR-011, NFR-SEC-L01; SC-011; threat T-08, PV-01; test: itself)
- [X] T042 [P] [US2] Write failing response-contract tests: `/api/me`, `/health/live`, `/health/ready` and every error reply validate against `bff-auth.openapi.yaml` with undeclared properties refused; `/api/me` carries `Cache-Control: no-store`; `/api/me` for user A holds no `objectId` of user B — `tests/contract/bff-auth-contract.test.ts` (FR-005, FR-006, NFR-SEC-A11; threat T-07, PV-03; test: itself)
- [X] T043 [P] [US2] Write failing request-identifier test, segment 1 of FR-017: the `X-Request-Id` a caller sends to the backend appears in the backend log line for that request and is returned in the reply header (the web client that sends it is T059 and T072; segment 2 is T094; the full chain is F-005's) — `tests/integration/request-id.test.ts` (FR-017, SIM-MCK-12; test: itself)
- [X] T044 [P] [US2] Write failing TLS tests for the backend, and for the Vite dev server with its `/api` proxy leg to the backend: TLS 1.1 refused, TLS 1.2 accepted, plain HTTP refused on each (the dev server case starts Vite with the web config and is made to pass by T070) — `tests/integration/tls-bff.test.ts`, `tests/integration/tls-web-dev-server.test.ts` (NFR-002, NFR-SEC-D01; test: itself)

### Implementation for User Story 2

- [X] T045 [US2] Implement the hub-group check (profile `hubGroupIds` against the token's `groups`; a missing `groups` claim is never treated as holding a group) — `services/bff/src/auth/hub-groups.ts` (FR-034, FS-ACC-01, NFR-ARC-10; test: T036)
- [X] T046 [US2] Implement the pure `decideAuthOutcome(header, unverifiedClaims, verifiedClaims, profile)` in the plan's fixed order (mock-token guard on the unverified header and claim → signature, issuer, audience, expiry → `scp` holds `access_as_user` → guest `acct: 1` → hub group); the mock guard only ever refuses — `services/bff/src/auth/auth-decision.ts` (FR-005, FR-007, FR-034, FR-037, NFR-SEC-A12, NFR-INT-10; test: T036)
- [X] T047 [P] [US2] Define the `TokenVerifier` port — `services/bff/src/auth/token-verifier.ts` (FR-005; test: T036)
- [X] T048 [US2] Implement the `jose` adapter: signature, `iss`, `tid`, `aud`, `exp`/`nbf` with `clockSkewSeconds`, signing keys cached 10 minutes and refetched on an unknown `kid` at most once per `keyRefetchCooldownSeconds`; it is the only file that imports `jose` — `services/bff/src/auth/jose-token-verifier.ts` (FR-005, NFR-SEC-A12; test: T038, T040)
- [X] T049 [P] [US2] Implement the auth log port and the standard-output adapter built from an allow-list of fields — `services/bff/src/logging/auth-log.ts`, `services/bff/src/logging/stdout-auth-log.ts` (FR-011, NFR-SEC-L01; test: T041)
- [X] T050 [P] [US2] Implement request-identifier handling and problem replies with fixed titles and the five problem types — `services/bff/src/api/request-id.ts`, `services/bff/src/api/problem.ts` (FR-005, FR-011, FR-017; test: T037, T042)
- [X] T051 [P] [US2] Implement the per-client-address rate limit on `/api/*` from `backend.rateLimit` using the F-002 `TargetRateLimiter`, replying 429 with `Retry-After` — `services/bff/src/api/rate-limit.ts` (FR-005; test: T037)
- [X] T052 [US2] Implement `GET /api/me` (built from the validated token's claims only) and the two health routes — `services/bff/src/api/me-route.ts`, `services/bff/src/api/health-routes.ts` (FR-005, FR-006, NFR-SEC-A11, NFR-SEC-A12; test: T038, T042)
- [X] T053 [US2] Implement the backend server on `node:https` with TLS 1.2 or higher, load the profile at start, and replace the F-001 placeholder; update the placeholder test so it asserts the real entry point instead of deleting it — `services/bff/src/server.ts`, `services/bff/index.ts`, `tests/integration/placeholder.test.ts` (FR-005, FR-006, NFR-002; test: T038, T044)

**Checkpoint**: User Story 2 is testable alone against the fixture seed: `npm test` passes for T036 to T044.

## Phase 4: User Story 6 - A developer starts the identity mock with no tenant (Priority: P3)

**Goal**: One command starts every mock, the identity mock and the backend, with no tenant and no internet, ready within five minutes.

**Independent Test**: Start everything on a machine with no network, time the start, and sign in as a seeded hub user.

**Ordering note**: This P3 story is built before the P1 web app (Phase 5) because the web app's end-to-end tests need the one-command start. It only wires what Phases 2 and 3 built.

- [X] T054 [P] [US6] Write failing start tests: one `start:local` run reports `ready` for mock-control, the identity mock and the backend; the elapsed time is under five minutes and is written next to the operating system, processor count and memory of the machine; any connection to a non-loopback address fails the test; the identity mock refuses to report ready when its seed is invalid and prints a plain message; `--identity-seed` given by any caller that is not a test harness is refused with a plain message and nothing starts, and the test fails if that refusal is removed — `tests/integration/local-start.test.ts` (FR-023, FR-033, NFR-004, SIM-MCK-14, SIM-PRN-12; SC-006; test: itself)
- [X] T055 [US6] Extend the local start to create the certificate on first run and start the identity mock and the backend with the other mocks. Add two options, both listed in plan.md "Commands" and in quickstart.md as G3 changes: `--profile <path>` (default: the profile in `environments/` once H2 places it; until then the fixture profile; tests pass the fixture) and `--identity-seed <path>` (default: `data/synthetic/seeds/sys-001.json`). `--identity-seed` is accepted only when a test harness sets it (an environment variable that only files under `tests/` set); any other caller gets a plain refusal and nothing starts. The option never skips the loader checks that apply to files under `data/synthetic/seeds/` — `scripts/start-local.ts` (FR-023, FR-033, NFR-004, SIM-MCK-14, SIM-PRN-12; threat T-30; test: T054) `ASSUMPTION:` the seed-path option is needed so the web tests can run on the fixture seed before the real seed exists.
- [X] T056 [US6] Run `npm run start:local` with the simulated fixture profile and confirm all three report ready and a fixture hub user can be issued a token; record the observed time in `specs/004-sign-in-with-entra/implementation-notes.md` (FR-023, SC-006; test: T054)

**Checkpoint**: One command starts the identity mock and backend.

## Phase 5: User Story 1 - A hub user signs in with their organisation account (Priority: P1)

**Goal**: A hub user signs in to the web app with their organisation account (in simulated mode, a seeded user with no tenant), and nothing of the hub shows before sign-in completes.

**Independent Test**: With the mocks running and no tenant, sign in as one seeded hub user from the web app and confirm the identity and groups the app shows.

### Tests for User Story 1

- [X] T057 [P] [US1] Write failing message tests: each situation maps to the exact text in plan.md "Draft messages" (cancelled or refused; `not_signed_in`; `not_allowed` and `guest_account` share one text; down and `identity_unavailable`; throttled with `{seconds}` filled from `Retry-After`; bad data and duplicate; slow notice and time limit; session time-out) — `tests/unit/sign-in-messages.test.ts` (FR-008, FR-009, NFR-001, NFR-UX-09; test: itself)
- [X] T058 [P] [US1] Write failing time-out tests: a user action (click, key press, call to the backend) resets the timer; a user who acts just before the time-out is not signed out; with no action for `session.timeoutMinutes` the user is signed out and sees the session time-out message — `tests/unit/use-session-timeout.test.tsx` (FR-009, NFR-SEC-A09; SC-010; test: itself)
- [X] T059 [P] [US1] Write failing client tests: every call to the backend carries `Authorization: Bearer <token>` and an `X-Request-Id` that is a UUID v4; a 401 or 403 clears the sign-in cache and surfaces `not_signed_in` or `not_allowed`; a 429 surfaces the busy message with the `Retry-After` seconds — `tests/unit/bff-client.test.ts` (FR-003, FR-005, FR-017; test: itself)
- [X] T060 [P] [US1] Write failing sign-in-client tests: the login request asks for exactly `openid`, `profile` and `api://<bff-app-id>/access_as_user` and never `User.Read`; the cache location is `sessionStorage`; `protocolMode: "OIDC"` is set only in simulated mode; `knownAuthorities` holds only the profile's authority — `tests/unit/msal-client.test.ts` (FR-001, FR-002, FR-012, NFR-SEC-A01, BI-09; threat T-11; test: itself)
- [X] T061 [P] [US1] Write failing component tests with React Testing Library: the sign-in page offers one control, "Sign in with your organisation account", and no password field; before `GET /api/me` returns 200 only the sign-in page renders and no hub content element exists; a 401 shows the `not_signed_in` message; a 403 shows the `not_allowed` message; the `SIMULATED DATA` marker shows when `simulated` is true — `tests/unit/sign-in-components.test.tsx` (FR-001, FR-003, FR-004, NFR-SEC-A01, NFR-SEC-A12; threat T-15, PV-06; test: itself)
- [X] T062 [P] [US1] Write failing bundle-scan test: the built web app holds no secret pattern, no `client_secret`, no application-only permission, and requests no `User.Read` or other Graph scope — `tests/security/web-bundle-secrets.test.ts` (FR-002, FR-012, NFR-ARC-11, SIM-DIR-05; SC-007; threat T-14, T-17; test: itself)
- [X] T063 [P] [US1] Write failing storage test: the built output uses no `localStorage` token key and no `cacheLocation` other than `sessionStorage` — `tests/security/web-token-storage.test.ts` (FR-002, NFR-SEC-A12; threat T-11; test: itself)
- [X] T064 [P] [US1] Write failing boundary test: running `dependency-cruiser` with the existing `.dependency-cruiser.cjs` over `apps/web` reports that only files under `apps/web/src/shared/direct/` import `@azure/msal-*` and that no component calls the API directly; if the existing rules cannot express this, record it in implementation-notes.md for a person to change the config (it is human-owned) — `tests/security/web-direct-call-boundary.test.ts` (FR-002, NFR-INT-06, SIM-DIR-01; threat T-16; test: itself)
- [X] T065 [US1] Add the Playwright configuration: start `npm run start:local` and `npm run dev:web`, run `tests/e2e/`, record every request the browser makes — `tests/e2e/playwright.config.ts` (FR-002, NFR-001; test: T066 to T069)
- [X] T066 [P] [US1] Write failing end-to-end sign-in test: a seeded hub user signs in through the mock's sign-in page and sees their own name and groups; the page offers no other route in; every request the browser made went to the web app's own origin (`/api`) or the trusted issuer's authority and nowhere else; the page has no bypass control and no route other than organisation sign-in — `tests/e2e/sign-in.spec.ts` (FR-001, FR-002, FR-004, FR-010, NFR-SEC-A01, NFR-SEC-A02, NFR-SEC-A11, NFR-INT-06, SIM-DIR-01; SC-001; threat T-27; test: itself)
- [X] T067 [P] [US1] Write failing route-guard test: every route opened before sign-in shows only the sign-in page and no hub content element; cancelling at the mock's sign-in page returns to the app with the "You could not be signed in" message and no session — `tests/e2e/route-guard.spec.ts` (FR-003, NFR-SEC-A12, NFR-UX-09; test: itself)
- [X] T068 [P] [US1] Write failing sign-out test: user A signs out; the mock asks for an account again; user B signs in and sees only B's identity; the page, `sessionStorage` and `localStorage` hold nothing of A; after the idle time-out with no action the user sees the sign-in page and the time-out message — `tests/e2e/sign-out.spec.ts` (FR-009, NFR-SEC-A09; SC-010; threat T-13; test: itself)
- [X] T069 [P] [US1] Write failing accessibility test: axe reports no WCAG 2.1 AA violation on every sign-in state (signed out, signing in, each message, signed in) and on the identity mock's sign-in page — `tests/e2e/accessibility.spec.ts` (NFR-001, NFR-UX-01; test: itself)

### Implementation for User Story 1

- [X] T070 [US1] Scaffold the web app: HTML entry, Vite config that serves HTTPS with the local certificate (TLS 1.2 or higher, proved by T044), reads only allow-listed public profile fields and proxies `/api` to the backend over HTTPS, `main.tsx`, starter design tokens; remove the F-001 placeholder `apps/web/index.ts` and update the placeholder test to assert the real entry — `apps/web/index.html`, `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/shared/design-tokens.css`, `tests/integration/placeholder.test.ts` (FR-002, NFR-002, NFR-ARC-11; test: T004, T044, T062)
- [X] T071 [P] [US1] Implement the request-identifier generator and the public web settings reader — `apps/web/src/shared/request-id.ts`, `apps/web/src/shared/config/web-settings.ts` (FR-017, FR-009; test: T059)
- [X] T072 [US1] Generate the typed API client types with `npm run generate:api-types` from `contracts/bff-auth.openapi.yaml` and implement the typed client that adds the bearer token and `X-Request-Id` — `apps/web/src/shared/api/bff-types.ts`, `apps/web/src/shared/api/bff-client.ts` (FR-003, FR-005, FR-017; test: T059)
- [X] T073 [US1] Implement the one sign-in client (authorization code flow with PKCE, redirect, `sessionStorage`, scopes per T060, logout redirect) — `apps/web/src/shared/direct/msal-client.ts` (FR-001, FR-002, FR-009, FR-012, BI-09; test: T060)
- [X] T074 [P] [US1] Implement the plain-English message table from plan.md — `apps/web/src/features/sign-in/sign-in-messages.ts` (FR-008, NFR-001, NFR-UX-09; test: T057)
- [X] T075 [P] [US1] Implement the `SIMULATED DATA` marker — `apps/web/src/shared/SimulatedDataMarker.tsx` (FR-032, SIM-DAT-09; test: T061)
- [X] T076 [US1] Implement `useSignIn`, `useSignedInUser` and the call to `GET /api/me`; the state is `signed_in` only after a 200 — `apps/web/src/features/sign-in/hooks/useSignIn.ts`, `apps/web/src/features/sign-in/hooks/useSignedInUser.ts`, `apps/web/src/features/sign-in/api/get-signed-in-user.ts` (FR-001, FR-003, FR-004, FR-005; test: T061, T066)
- [X] T077 [US1] Implement the idle time-out hook — `apps/web/src/features/sign-in/hooks/useSessionTimeout.ts` (FR-009, NFR-SEC-A09; test: T058)
- [X] T078 [US1] Implement the render-only components `SignInPage`, `SignedInHome`, `SignInMessage` — `apps/web/src/features/sign-in/components/` (FR-001, FR-003, NFR-001; test: T061, T069)
- [X] T079 [US1] Implement the route guard so nothing renders before sign-in completes, and sign-out that clears the app's own state — `apps/web/src/app/App.tsx` (FR-003, FR-009, NFR-SEC-A12; test: T061, T067, T068)
- [X] T080 [US1] Run `npm run test:e2e` and `npm test` on the fixture seed and confirm T057 to T069 pass; fix by changing the code, not the tests — no file changes (FR-001 to FR-004, FR-009, NFR-001; test: T057 to T069)

**Checkpoint**: User Stories 1 and 2 work together on the fixture seed (MVP).

## Phase 6: User Story 3 - Sign-in fails safely when the identity service has a problem (Priority: P2)

**Goal**: When the identity service is down, slow, throttled or sends bad or duplicate data, the user is told plainly and gets no partial access.

**Independent Test**: Switch the identity mock into each fault mode in turn and try to sign in.

### Tests for User Story 3

- [ ] T081 [P] [US3] Write failing fault tests for the mock itself: `down` gives 503 with the copied error body on every operation except status; `slow` replies after a 10-second delay; `throttled` gives 429 with `Retry-After: 30`; `bad_data` gives 502 with a body that fails the 200 schema; `duplicate` lists each item twice and doubles single-object replies into an array that fails their schema — `tests/integration/identity-mock-faults.test.ts` (FR-008, FR-021, SIM-MCK-05, SIM-M365-02; test: itself)
- [ ] T082 [P] [US3] Write failing backend-under-fault tests: with the mock `down` and an empty key cache every request gets 503 `identity_unavailable` and no data; with keys cached a valid token is still checked and accepted until it expires; once no key can check it, 503; `bad_data` keys are rejected with 503; `throttled` is treated as unfetchable; the key fetch ends at `keyFetchTimeLimitSeconds` — `tests/integration/bff-identity-down.test.ts` (FR-005, FR-008, NFR-INT-03; threat T-10; test: itself)
- [ ] T083 [P] [US3] Write failing end-to-end fault tests: for each of the five fault modes the page shows the exact message in plan.md for that situation and no hub content element; `slow` shows "Signing in is taking longer than usual." at 3 seconds and "We could not sign you in in time. Please try again." at 8 seconds and acts on no later reply; `throttled` shows the busy message with 30 seconds — `tests/e2e/sign-in-faults.spec.ts` (FR-008, NFR-UX-09; SC-003; threat T-15; test: itself)

### Implementation for User Story 3

- [ ] T084 [US3] Apply the F-002 fault modes in every identity-mock route (not only status) with the behaviours T081 states — `mocks/identity/identity-mock-server.ts`, `mocks/identity/oidc-routes.ts`, `mocks/identity/graph-routes.ts` (FR-008, FR-021, SIM-MCK-05; test: T081)
- [ ] T085 [US3] Add the key-fetch time limit, cached-key use and the 503 `identity_unavailable` path to the verifier adapter — `services/bff/src/auth/jose-token-verifier.ts` (FR-005, FR-008, NFR-INT-03; test: T082)
- [ ] T086 [US3] Add the slow notice and time-limit timers, ignore any reply after the limit, and map down, throttled, bad data and duplicate to their messages — `apps/web/src/features/sign-in/hooks/useSignIn.ts` (FR-008, NFR-UX-09; test: T083)
- [ ] T087 [US3] Run `npm run test:e2e` and the T081 and T082 suites; confirm all five fault modes end with a message and no partial access — no file changes (FR-008; test: T081 to T083)

**Checkpoint**: Sign-in fails safely in every fault mode; the CON-01 side of Story 3 (scenarios 3 to 6) is proved by T093.

## Phase 7: User Story 4 - The hub reads users and groups through a connector (Priority: P2)

**Goal**: CON-01 reads users, groups and memberships read-only as the service, on the F-002 framework, against the identity mock built in Phase 2.

**Independent Test**: Run CON-01's contract tests in simulated mode against the identity mock.

### Tests for User Story 4

- [ ] T088 [P] [US4] Write failing contract tests: `listUsers`, `listGroups` and `listGroupMembers` return the seeded items, read-only, across pages; the query sent holds exactly the eight user fields in `$select` and no other; a member page holding a user, a group and a service principal gives the user only, with the other two counted in diagnostics and no `bad_data`; the field mapping gives the same canonical value as the Graph form — `tests/contract/con-01-contract.test.ts` (FR-006, FR-014, FR-018, FR-019, SIM-CON-03, SIM-CON-07; PV-04; test: itself)
- [ ] T089 [P] [US4] Write failing identity test: every CON-01 call carries `identity.kind: "service"`, and no file under `services/bff/` imports `connectors/entra-directory/` — `tests/unit/con-01-identity.test.ts` (FR-006, NFR-SEC-A11, SIM-CON-06; test: itself)
- [ ] T090 [P] [US4] Write failing mode tests: the same code runs with `mode` set to simulated and to sandbox; `live` in a `simulation` environment throws; a target recorded outside Australia cannot be enabled — `tests/unit/con-01-modes.test.ts` (FR-015, FR-016, NFR-INT-05, NFR-ARC-13, NFR-INT-08, SIM-MCK-03, SIM-MCK-08, SIM-MCK-09, SIM-MCK-11; threat T-20; test: itself)
- [ ] T091 [P] [US4] Write failing data-class test: a field of a class the target is not approved for is dropped and the omission logged; the request identifier and `$select` field names are sent; nothing else is — `tests/unit/con-01-data-class.test.ts` (FR-016, FR-019, NFR-INT-08, NFR-INT-13, SIM-CON-08, SIM-MCK-10; threat T-21; test: itself)
- [ ] T092 [P] [US4] Write failing service-token test: CON-01 obtains its token by client credentials with the secret read by `credentialName` through `SecretStore`; no diagnostic, log line or thrown message holds the credential value — `tests/unit/con-01-service-token.test.ts` (FR-006, FR-013, NFR-SEC-A06; threat T-18; test: itself)
- [ ] T093 [P] [US4] Write failing fault tests for CON-01 under each of the five fault modes: `down` and `slow` end as `unavailable` or `timeout` after retries and open the circuit; `throttled` waits the `Retry-After` time and never loops; `bad_data` returns `bad_data` and no partial list; `duplicate` keeps one item per `id`; while the circuit is open for `failurePeriodSeconds` CON-01 makes no call (the mock's request log shows none) and returns `unavailable`, and after the period it calls again; a retried listing returns every seeded item once — `tests/integration/con-01-faults.test.ts` (FR-008, FR-014, FR-019, NFR-INT-03, SIM-CON-01, SIM-CON-04, SIM-CON-05, SIM-MCK-05; SC-003; threat T-19; test: itself)
- [ ] T094 [P] [US4] Write failing request-identifier test, segment 2 of FR-017: the request identifier in the context given to CON-01 appears in CON-01's diagnostics and, as `client-request-id`, in the identity mock's request log — `tests/integration/con-01-request-id.test.ts` (FR-017, FR-019, SIM-MCK-12; test: itself)
- [ ] T095 [P] [US4] Write failing direct-call test: a request to the mock's Graph paths with no token gets 401 and with a user's token gets 403 (the web app cannot list the directory directly) — `tests/integration/direct-graph-refused.test.ts` (FR-002, NFR-INT-06, SIM-DIR-01, SIM-DIR-03; threat T-16; test: itself)
- [ ] T096 [P] [US4] Write failing delivery test: `connectors/entra-directory/README.md` links `connector-specification-con-01.md`; the contract file `identity-mock.openapi.yaml`, the mapping file and the tests exist; CON-01 and the identity mock are in separate folders and neither imports the other; `connectors/README.md` lists CON-01's service identity, its read-only permission and the reason no user is present — `tests/unit/con-01-delivery.test.ts` (FR-006, FR-018, FR-019, SIM-CON-02, SIM-CON-06, SIM-CON-07, SIM-CON-10; test: itself)
- [ ] T097 [P] [US4] Write a guard test that runs `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_residency.py` and asserts both exit 0, and that no code names a scope the register does not mark approved (it passes while H1 holds and fails if a later task adds an unregistered scope) — `tests/security/graph-scopes.test.ts` (FR-012, NFR-SEC-A07; threat T-17; test: itself)

### Implementation for User Story 4

- [ ] T098 [US4] Define the `DirectoryConnector` port (`listUsers`, `listGroups`, `listGroupMembers`, each returning the F-002 `ConnectorResult` of canonical items) — `connectors/entra-directory/index.ts` (FR-006, FR-014, FR-018; test: T088)
- [ ] T099 [P] [US4] Implement the Graph-to-canonical mapping in one place — `connectors/entra-directory/graph-mapping.ts` (FR-018, SIM-CON-07; test: T088)
- [ ] T100 [P] [US4] Implement the service token by client credentials through `SecretStore` — `connectors/entra-directory/service-token.ts` (FR-006, FR-013; test: T092)
- [ ] T101 [US4] Implement the connector: profile limits through `validateTargetLimits`, mode through `selectConnectorMode`, outbound fields through `data-class-filter`, paging by `@odata.nextLink`, duplicates dropped by `id`, direct members only, F-002 retry, time limit and circuit breaker, location check, `client-request-id` header — `connectors/entra-directory/directory-connector.ts` (FR-006, FR-008, FR-014, FR-015, FR-016, FR-017, FR-019; test: T088 to T094)
- [ ] T102 [US4] Add the connector README linking its specification and add the CON-01 row (service identity, read-only permission, reason no user is present) to the connector inventory — `connectors/entra-directory/README.md`, `connectors/README.md` (FR-018, SIM-CON-02, SIM-CON-06; test: T096)
- [ ] T103 [US4] Run `npm test` for T088 to T097 and record in implementation-notes.md that FR-017 is proved in two segments here and the full chain from the web app to a mock is F-005's (DG-04) — `specs/004-sign-in-with-entra/implementation-notes.md` (FR-017, SIM-MCK-12; test: T043, T094)

**Checkpoint**: CON-01 passes its contract, mode, filter, fault and identifier tests against the mock. Nothing in F-004 calls CON-01 on a user's request (FR-006).

## Phase 8: User Story 5 - The identity mock is seeded from the pack, with access metadata and expected results (Priority: P1)

**Goal**: The identity seed (45 Evo-Sim accounts, 25 Gov-Sim mailbox accounts, groups, memberships), its fault fixtures and its answer key are generated by script from the pack and a person-supplied invented name list; the mock refuses a seed that is the wrong version or has no approved review.

**Independent Test**: Rebuild the seed twice and compare the builds; compare its item list and counts with the pack and the answer key.

**Ordering note (decided, CHK044 option C)**: These tasks are last because they wait for F-048's name lists and no other story needs them. Do not start T104 until F-048 is merged and this branch has taken the base branch.

- [ ] T104 [US5] Gate check: confirm F-048 is merged and this branch has taken the base branch (the F-048 name lists exist), and note H3 as confirmed (DG-06, tasks feedback #1); if either is missing, stop with a G01 stop note. T140 and T141 then derive `data/synthetic/config/invented-names.json`; this task changes no file (FR-033, FR-025; DG-06, DG-07)

**Name list (H4, decided at tasks feedback #1)**: the names come from the name lists F-048 adds. T140 and T141 derive the file by script; no person writes a separate list. They are numbered out of sequence so no other task number moves. Run them straight after T104 and before the other Phase 8 tests.

- [ ] T140 [P] [US5] Write failing derivation tests: running the derivation twice gives byte-identical output; the output validates against `contracts/invented-names.schema.json` (at least 70 given and 70 family names, each of the allowed shape and unique); every name in it is in an F-048 name list and no other name is; a source list with fewer than 70 of either kind makes the script stop with a plain message and write no file; the script writes nothing under `governance/` — `tests/unit/derive-invented-names.test.ts` (FR-033, FR-024; test: itself)
- [ ] T141 [US5] Implement the derivation script that reads the F-048 name lists and writes `data/synthetic/config/invented-names.json` with `suppliedByRole: "synthetic-data-maintainer"`, and add it to `npm run generate` before the directory step — `data/synthetic/directory/derive-invented-names.ts`, `data/synthetic/config/invented-names.json`, `package.json` (FR-033, FR-024; DG-07; test: T140)

### Tests for User Story 5

- [ ] T105 [P] [US5] Write failing label tests: each group display name equals `SIM ` plus the verbatim SIM 6.2 "Persona" cell (or the SYN 5.3 "Character" cell "Others" for the non-hub group); each job title equals a verbatim SIM 6.2 or SYN 5.3 cell; the log records the two baseline file hashes; with the baseline tables unreadable the generator stops with no output — `tests/unit/directory-labels.test.ts` (FR-033, SIM-DAT-01, SYN-SEED-01; test: itself)
- [ ] T106 [P] [US5] Write failing generator tests: two builds from the same pack and configuration are byte-identical; there are exactly 45 users in `evo-sim` and 25 in `gov-sim`; at least one `no_hub_group` and exactly one `disabled_leaver`; every SIM 6.2 persona has a `hub_user_active` account; the six storyline accounts are the SYN 5.3 characters that are not personas; the new starter is active and holds a hub group; offsets are −45 and −30 days; every item has scope, sensitivity, responsible person and permitted viewers and an item missing one fails; no item is outside the pack except the two fault fixtures; `realInterfaceForm` equals `mockSeedForm`; every UPN and mail is unique across both tenants and every name pair is used once — `tests/unit/generate-directory.test.ts` (FR-024, FR-025, FR-026, FR-029, FR-030, FR-034, FR-036, SIM-DAT-04, SIM-DAT-11, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-CHK-15, SYN-CHK-16, SYN-CHK-19, SYN-PRN-07; SC-004, SC-005; test: itself)
- [ ] T107 [P] [US5] Write failing safety tests: addresses use only the two simulation domains; no government, financial or health identifier shape appears; every item and token is marked simulated; no real tenant identifier appears; `nameScreening.status` is recorded and is `not_screened` — `tests/unit/directory-safety.test.ts` (FR-032, NFR-003, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09, SIM-PRN-01, SYN-SAF-01, SYN-SAF-02, SYN-SAF-09, SYN-SAF-10; threat T-26, PV-05; test: itself)
- [ ] T108 [P] [US5] Write failing re-basing test: the seed holds offsets and the mock re-bases them to the simulation time at start — `tests/unit/identity-seed-rebasing.test.ts` (FR-027, SYN-SEED-03, SYN-TIM-01; test: itself)
- [ ] T109 [P] [US5] Write failing generation-log tests: each generation and each regeneration adds an entry; an entry holds the review record's path and hash and no name; its review outcome is `pending` with a null hash until the record exists; a check that fails stops generation and nothing is edited by hand — `tests/unit/generation-log.test.ts` (FR-033, SYN-GEN-06; test: itself)
- [ ] T110 [P] [US5] Write failing answer-key tests: every connector test identifier in data-model.md has an entry per seeded item it uses, naming the backend (`SYS-001`) and the expected result; every account has its kind and expected outcome; the answer key is never imported by `apps/`, `services/`, `connectors/` or `mocks/`; extend `tests/unit/answer-key-isolation.test.ts` to this file — `tests/unit/identity-answer-key.test.ts`, `tests/unit/answer-key-isolation.test.ts` (FR-031, FR-035, SYN-KEY-04, SYN-KEY-06; SC-005; test: itself)
- [ ] T111 [P] [US5] Write failing version tests: the mock refuses a seed built from another pack version and does not report ready; every seed under `data/synthetic/seeds/` carries pack version 1.1.0 — `tests/integration/identity-seed-version.test.ts`, `tests/unit/all-seeds-pack-version.test.ts` (FR-028, SYN-SEED-04; test: itself)
- [ ] T112 [P] [US5] Write failing review-record tests: a seed under `data/synthetic/seeds/` with no review record, a `pending` or `rejected` record, a changed record hash or a `seedSha256` that differs from the seed is refused and the mock is not ready with a plain message; a seed with an approved record and matching hashes loads; a test fails if any caller other than the generator's own tests turns the check off — `tests/integration/identity-seed-review.test.ts` (FR-033, FR-026; threat T-30; test: itself)
- [ ] T113 [P] [US5] Write failing acceptance tests on the real seed: every `hub_user_active` account (the count is read from the answer key, not written in the test) signs in through authorize, `submitSignIn` and `redeemToken` (not `issueTestToken`) and gets 200 from `/api/me` with exactly its seeded groups; the major projects lead gets no token; the new starter is signed in — `tests/integration/all-hub-users-sign-in.test.ts` (FR-004, FR-025, FR-036, NFR-SEC-A11, SIM-TEN-01; IT-102; SC-001; test: itself)
- [ ] T114 [P] [US5] Write failing Gov-Sim test: each of the 25 Gov-Sim accounts signs in at the Gov-Sim tenant and its valid token gets 401 from the backend with 0 hub records; a Gov-Sim account at the Evo-Sim authority gets no code — `tests/integration/gov-sim-refused.test.ts` (FR-005, FR-024, SIM-TEN-01, SIM-TEN-02; SC-002; threat T-02; test: itself)
- [ ] T115 [P] [US5] Write failing account-kind test over all 70 accounts: the outcome observed equals the answer key's expected outcome for the kind (`signed_in`, `not_allowed`, `not_signed_in`); an account counts as `not_signed_in` when no token is issued or the backend returns 401 — `tests/integration/account-kinds.test.ts` (FR-034, FR-035, FR-036, SIM-DAT-10, SYN-KEY-06; SC-008, SC-009; test: itself)

### Implementation for User Story 5

- [ ] T116 [US5] Add the directory configuration: persona keys and counts, the six storyline roles, which groups each account holds, the no-hub-group account, offsets −45 and −30; it holds no display text — `data/synthetic/config/directory.json` (FR-025, FR-027, FR-034, FR-036, SYN-CHK-15; test: T106)
- [ ] T117 [P] [US5] Implement label reading from the baseline tables — `data/synthetic/directory/directory-labels.ts` (FR-033; test: T105)
- [ ] T118 [P] [US5] Implement the directory checks listed in plan.md step 3; a failure stops generation — `data/synthetic/directory/directory-checks.ts` (FR-025, FR-029, FR-030, FR-032, SYN-CHK-15, SYN-CHK-16; test: T106, T107)
- [ ] T119 [US5] Implement the directory generator: build the users, groups and memberships with deterministic identifiers and the F-003 access metadata, write the seed with its `generationId`, `faults/sys-001/faults.yaml`, `answer-key/identity-answer-key.json`, append the generation-log entry reading the review record only for its path, hash and outcome, and record `nameScreening.status: "not_screened"` — `data/synthetic/directory/generate-directory.ts` (FR-024, FR-026, FR-027, FR-029, FR-031, FR-032, FR-033, FR-035, FR-036, SYN-SEED-01, SYN-SEED-02, SYN-KEY-06; test: T105 to T110)
- [ ] T120 [US5] Call the directory step from the pack generator and move the pack version from 1.0.0 to 1.1.0 — `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json` (FR-024, FR-028, SYN-PRN-07; test: T106, T111)
- [ ] T121 [P] [US5] Implement the review-record check: refuse unless the log entry names a record that exists, whose hash equals the logged hash, whose outcome is `approved` and whose `seedSha256` equals the seed's hash — `mocks/shared/seed-review-check.ts` (FR-033; threat T-30; test: T112)
- [ ] T122 [US5] Extend the shared seed loader with the pack-version check and the review check for files under `data/synthetic/seeds/`; only the generator's own tests may turn the review check off — `mocks/shared/seed-loader.ts` (FR-028, FR-033, SYN-SEED-04; test: T111, T112)
- [ ] T123 [US5] Make the identity mock refuse a seed with another pack version, and re-base seed offsets from T at start — `mocks/identity/identity-seed.ts`, `mocks/identity/identity-run-state.ts` (FR-027, FR-028, SYN-SEED-03, SYN-SEED-04, SYN-TIM-01; test: T108, T111)
- [ ] T124 [US5] Run `npm run generate` twice and confirm `git diff --stat data/synthetic` shows no change after the second run; every seed under `data/synthetic/seeds/` is regenerated at 1.1.0; run `npm run validate`; the new log entry holds `review.outcome: "pending"` and `recordSha256: null` — `data/synthetic/seeds/*.json`, `data/synthetic/answer-key/identity-answer-key.json`, `data/synthetic/directory/generation-log.json` (FR-024, FR-028, FR-033, SYN-SEED-01; SC-004; test: T106, T109, T111)
- [ ] T125 [US5] Stop for human prerequisite H5: list in implementation-notes.md the `generationId`, the seed hash and the review-record path a person must write; after the record exists run `npm run generate` once more, confirm the log shows `approved` and the seed is unchanged, then run T112 to T115, `npm test` and `npm run test:e2e` against the real seed (`npm run start:local` with no `--identity-seed`); also record whether H6 is decided, so the location check's known limit (CHK042) is stated truthfully — `specs/004-sign-in-with-entra/implementation-notes.md` (FR-033, FR-035, FR-016; SC-001, SC-002, SC-008, SC-009; test: T112 to T115)

**Checkpoint**: The real seed loads only with an approved review record; account-kind outcomes equal the answer key.

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Guards, security and residency checks, documents, hand-offs and the closing tasks the preset requires.

- [ ] T126 [P] Write a guard test that nothing outside `mocks/` and `tests/` imports `mocks/identity/` or the identity answer key, and that no build output (the web bundle, the backend entry) contains `mocks/identity` code; it passes at creation and fails if a later change breaks the boundary — `tests/security/mock-boundary.test.ts` (FR-007, FR-023, SIM-MCK-18, NFR-INT-10; threat T-23; test: itself)
- [ ] T127 [P] Extend the repository secret scan to the new folders (`apps/web`, `services/bff`, `connectors/entra-directory`, `mocks/identity`, `tests/`) and assert no secret, key or credential value appears in code, configuration or tests, and no `.local/` file is tracked — `tests/security/foundation-scan.test.ts` (FR-013, NFR-SEC-A06, NFR-ARC-11; threat T-18, T-25; test: itself)
- [ ] T128 Residency check: run `python3 governance/scripts/check_residency.py`; confirm no new component runs outside Australia and every F-004 component is simulated on a loopback address; record the profile-value-only limit for `processingLocation` until H6 (FR-016, NFR-INT-08, SIM-MCK-11; plan "Processing locations")
- [ ] T129 Security scan and threat-model check per D04: build a table of threats T-01 to T-30 and PV-01 to PV-07 against the passing test that proves each, with its pass and fail criterion, and write it in implementation-notes.md; list any threat with no passing test as open, never as passed (NFR-SEC-A12, NFR-SEC-L01, NFR-SEC-A11, FR-005, FR-007, FR-011, FR-037)
- [ ] T130 Write the CI additions (run `npm run test:e2e`, `python3 governance/scripts/check_graph_scopes.py`, `python3 governance/scripts/check_residency.py`) and a hand-off note listing them for a person to install (H7); existing `tests/integration/pipeline-*.test.ts` must still pass — `pipeline/proposed/ci-f004-additions.yml`, `pipeline/proposed/F-004-handoff.md` (FR-002, FR-012, NFR-ARC-11)
- [ ] T131 Write the sandbox run sheet for a person (H8): IT-01 sign-in with multi-factor, IT-115 parity against Evo-Sim, SC-002 and SC-009 sandbox halves, the `acct` guest claim and the group claim on the hub app registration (DG-15), Graph refusing a mock token, throttling and token lifetime behaviour, the real DG-05 CON-01 rate limit set before sandbox mode; each with its expected result and where to record it for F-036 — `specs/004-sign-in-with-entra/sandbox-run-sheet.md` (FR-010, FR-015, FR-035, NFR-SEC-A02, NFR-SEC-A09, SIM-DAT-10, NFR-INT-11)
- [ ] T132 Performance evidence: confirm the five-minute start (T054) and the 3-second notice and 8-second time limit (T083) ran on the CI runner reference or record that they ran on a developer machine only; there is no hosted page to measure in F-004 — `specs/004-sign-in-with-entra/implementation-notes.md` (FR-023, FR-008, SIM-MCK-14; SC-006)
- [ ] T133 Update the architecture document so the F-004 section matches what was built: components, trust boundaries TB1 to TB6, and a text sequence diagram for sign-in, the refusals, the identity-service-down path and the CON-01 read with its failure path — `docs/architecture/architecture.md` (FR-002, FR-005, FR-008, FR-014; constitution P17)
- [ ] T134 Write the run book, monitoring and rollback steps (start, stop, the faults, what each log line means, the rollback in plan.md "Rollback": revert the merge commit and regenerate the pack at 1.0.0) — `docs/runbook-f004.md` (FR-011, FR-023, NFR-004)
- [ ] T135 Write the release-notes draft — `docs/release-notes/f-004.md` (FR-001, FR-005, FR-024)
- [ ] T136 NFR verification per D05: confirm each row of `nfr-verification-plan.md` has its evidence (axe output, TLS test, seed safety test, offline start, token checks) and list the rows only a person can close (NFR-SEC-A02, NFR-SEC-A09) — `specs/004-sign-in-with-entra/implementation-notes.md` (NFR-001, NFR-002, NFR-003, NFR-004, NFR-SEC-A02, NFR-SEC-A09, NFR-SEC-A12, NFR-INT-03)
- [ ] T137 Record what this feature carries to other features or to a person, so no requirement is silently dropped: role and scope checks (NFR-SEC-A03, FS-ACC-03, FS-ACC-04: F-006); joiner, mover and leaver and access removal timing (NFR-SEC-A04, FS-ACC-09: F-009); privileged access and UST support elevation (NFR-SEC-A05, FS-ACC-10: F-008); recertification (NFR-SEC-A08: client process, F-036); owning team per scope (NFR-SEC-A10: F-006, F-007); certification before live (NFR-INT-12, SIM-CON-09: F-036); the shared mock host (SIM-MCK-02: F-011); the AI-writer rules (SYN-GEN-01, SYN-GEN-05, SYN-GEN-07: not used, Q2); the assistant mock seed (SYN-SEED-06: F-019); licences and cost (NFR-SEC-A13, NFR-LIC-02: cost-model.md); glossary terms (P-04 before G5); client approval of `Directory.Read.All`, and putting the narrower pair (`User.Read.All` and `GroupMember.Read.All`) to the security lead before any client deployment (FR-012, ADR-003, DG-02: F-036); not showing an unscreened seed (`nameScreening.status: not_screened`) to a client until real screening is recorded (FR-032, F-036, F-048) — `specs/004-sign-in-with-entra/implementation-notes.md` (NFR-SEC-A03, NFR-SEC-A04, NFR-SEC-A05, NFR-SEC-A08, NFR-SEC-A10, NFR-SEC-A13, NFR-INT-12, NFR-LIC-02, FR-012, FR-032, FS-ACC-03, FS-ACC-04, FS-ACC-09, FS-ACC-10, SIM-CON-09, SIM-MCK-02, SYN-GEN-01, SYN-GEN-05, SYN-GEN-07, SYN-SEED-06)
- [ ] T138 Write the "How to read this change" note for the pull request: order to read the files, what each test proves, which plan documents were updated, the pending human prerequisites, and the list of every user-facing message as built (the plan's "Draft messages") for the named reviewer's reading-level check at G5 (NFR-001, DG-24); the notes file holds no change to `tasks.md` other than ticks — `specs/004-sign-in-with-entra/implementation-notes.md` (FR-001 to FR-037; readability standard RD-29)
- [ ] T139 Run the five commands and the two governance checks and record the results: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_residency.py`; then `npm run test:e2e`; then `python3 governance/scripts/check_traceability.py --feature 004 --stage implement`; a check that did not run is written `not run` — `specs/004-sign-in-with-entra/implementation-notes.md` (FR-001 to FR-037, NFR-001 to NFR-004)

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001, BI-09 | T060, T061, T066, T073, T076, T078 | T060, T061, T066 |
| FR-002 | T062 to T066, T070, T073, T095 | T062, T063, T064, T066, T095 |
| FR-003 | T038, T059, T061, T067, T072, T076, T079 | T061, T067 |
| FR-004 | T021, T030, T031, T061, T066, T113 | T021, T061, T066, T113 |
| FR-005 | T036, T038, T040, T046, T048, T052, T114 | T036, T038, T040, T114 |
| FR-006 | T042, T052, T089, T092, T096, T100, T101 | T042, T089, T092, T096 |
| FR-007 | T015, T036, T039, T046, T126 | T015, T036, T039 |
| FR-008 | T057, T081 to T087, T093 | T057, T081, T082, T083, T093 |
| FR-009 | T058, T068, T073, T077, T079 | T058, T068 |
| FR-010 | T038, T066, T131 | T038, T066; person-run (IT-01) |
| FR-011 | T034, T041, T049 | T041 |
| FR-012 | T009, T060, T062, T097 | T060, T062, T097 |
| FR-013 | T013, T014, T092, T100, T127 | T013, T092, T127 |
| FR-014 | T088, T093, T101 | T088, T093 |
| FR-015 | T011, T090, T101 | T011, T090 |
| FR-016 | T090, T091, T101, T128 | T090, T091 |
| FR-017 | T043, T059, T094, T101, T103 | T043, T094 |
| FR-018 | T088, T096, T099, T102 | T088, T096 |
| FR-019 | T088, T091, T093, T094, T096 | T088, T091, T093, T094, T096 |
| FR-020 | T010, T019, T023, T032, T033 | T010, T019, T023 |
| FR-021 | T019, T034, T081, T084 | T019, T081 |
| FR-022 | T017, T018, T019, T022, T029 | T017, T019, T022 |
| FR-023 | T054, T055, T056, T126, T132 | T054, T126 |
| FR-024 | T106, T119, T120, T124, T140, T141 | T106, T140 |
| FR-025 | T106, T113, T116 | T106, T113 |
| FR-026 | T106, T112, T119 | T106, T112 |
| FR-027 | T108, T116, T123 | T108 |
| FR-028 | T111, T120, T122, T123 | T111 |
| FR-029 | T106, T118, T119 | T106 |
| FR-030 | T106, T118 | T106 |
| FR-031 | T110, T119 | T110 |
| FR-032 | T107, T118, T127 | T107, T127 |
| FR-033 | T055, T105, T109, T112, T117, T119, T121, T122, T125, T140, T141 | T054, T105, T109, T112, T140 |
| FR-034 | T038, T045, T115 | T038, T115 |
| FR-035 | T110, T115, T119, T131 | T110, T115 |
| FR-036 | T106, T113, T115, T119 | T106, T113, T115 |
| FR-037 | T023, T036, T038, T046 | T023, T036, T038 |
| NFR-001 | T003, T057, T069, T136 | T057, T069 |
| NFR-002, NFR-SEC-D01 | T005, T024, T025, T044, T053, T070 | T024, T025, T044 |
| NFR-003, NFR-SEC-D07 | T107, T136 | T107 |
| NFR-004 | T054, T134, T136 | T054 |

## Required task types (preset addendum)

| Type | Tasks or reason it is not applicable |
|---|---|
| Contract files and contract tests before code | T010, T019, T042, T088 |
| Unit tests, then the code | Every behaviour task is preceded by its test task (see "Dependencies") |
| Access tests: grant and refusal | Grant: T038 (valid hub user), T113; refusals: T038, T114, T115, T095. F-004 adds no scope or sensitivity rule, so no new surface is added to the ring-fencing test pack; ring-fencing-residency.md records why (F-006 owns scope and sensitivity access) |
| Mock service and seed before its connector | Mock T019 to T035 (Phase 2), connector T088 to T102 (Phase 7), seed T104, T140, T141 and T105 to T125 (Phase 8, ordered last by decision CHK044; the connector tests use the fixture seed from T008) |
| Connector in simulated mode: specification, mapping, contract, five fault modes, data class filter | Specification exists (D11); T099 (mapping), T088 (contract), T093 (faults), T091 (filter) |
| Note of what a person runs in sandbox | T131 |
| Accessibility for each new screen | T069 |
| Observability: correlation ID, logs | T037, T041, T043, T094; metrics and alerts are not applicable: delivery to monitoring is F-008 |
| Security: threat-model controls, scans | T062, T063, T064, T097, T126, T127, T129 |
| Residency check | T128 |
| Performance for each budget the plan names | T054 (five-minute start), T083 (3 s notice, 8 s limit); no hosted page budget in F-004 (T132) |
| Infrastructure code | Not applicable: F-004 creates no Azure resource; hosting is F-011 |
| Documents and diagrams | T102, T133, T134, T135 |

## Dependencies and execution order

- **Phase 1** has no dependencies. T009 is the first task and must pass before any task that writes a scope name: T007 (the fixture profiles hold `access_as_user`) and T012 onward (`access_as_user` and `Directory.Read.All`). Run T009, then T001 to T008.
- **Phase 2** depends on Phase 1. Inside it: T010 to T025 (tests) come before T012, T014, T016, T018 and T026 to T035 (code). T029 depends on T027 and T028; T030 to T034 depend on T029; T035 depends on T030 to T034.
- **Phase 3 (US2)** depends on Phase 2. T036 to T044 before T045 to T053. T046 depends on T045; T048 on T047; T053 on T046, T048, T049, T050, T051, T052.
- **Phase 4 (US6)** depends on Phases 2 and 3.
- **Phase 5 (US1)** depends on Phases 2, 3 and 4. T057 to T069 before T070 to T080; T065 before T066 to T069 run; T073 depends on T071; T076 on T072 and T073; T079 on T076, T077, T078.
- **Phase 6 (US3)** depends on Phase 5 and Phase 2 (the mock). T081 to T083 before T084 to T086.
- **Phase 7 (US4)** depends on Phase 2 and on Phase 6 (T084 gives the mock its fault modes that T093 uses). T088 to T097 before T098 to T102; T101 depends on T098, T099, T100 and on T014 (`SecretStore`).
- **Phase 8 (US5)** depends on Phases 2 and 3 and on F-048 being merged with this branch up to date with the base branch (T104; H3 is confirmed, H4 is T140 and T141) and, for T125, on H5. T104, then T140 and T141, then T105 to T115 before T116 to T123. T119 depends on T116, T117, T118; T122 on T121; T124 on T119 and T120.
- **Phase 9** depends on the phases it records on; T139 runs last.
- **Priority note**: the spec ranks Stories 1, 2 and 5 as P1, Stories 3 and 4 as P2 and Story 6 as P3. The phase order above follows build dependencies and decision CHK044 instead; each story is still independently testable as its "Independent Test" says.
- **Stale approvals**: if the gate check reports G3 as stale only for plan documents these tasks told the implementer to update (`docs/architecture/architecture.md`), or G4 stale because `tasks.md` boxes were ticked, note the files in the status block and carry on (AGENTS.md).

## Parallel execution examples

- **Phase 2 tests**: T010, T011, T013, T015, T017, T019, T020, T021, T022, T023, T024, T025 touch different files and can be written together.
- **Phase 2 mock routes**: T030, T031, T032, T033, T034 after T029.
- **US2 tests**: T036 to T044 together; then T047, T049, T050, T051 together.
- **US1 tests**: T057 to T064 together, then T066 to T069 together after T065.
- **US1 code**: T071, T074, T075 together.
- **US3 tests**: T081, T082, T083 together.
- **US4 tests**: T088 to T097 together; code T099 and T100 together.
- **US5 tests**: T140 first, then T105 to T115 together; code T117, T118 and T121 together.
- **Polish**: T126, T127 together; T133, T134, T135 together.

## Implementation strategy

### MVP first (User Story 2, then User Story 1)

1. Complete Phase 1 (T009 first, and it must pass) and Phase 2.
2. Complete Phase 3 (US2) and stop: the backend refuses every bad token and returns only the caller's own identity. Validate with T036 to T044.
3. Complete Phase 4 and Phase 5 (US1): a fixture hub user signs in from the web app (T080). This is the MVP.

### Incremental delivery

1. Add Phase 6 (US3) and validate all five fault modes.
2. Add Phase 7 (US4) and validate CON-01 against the mock.
3. When F-048 is merged and this branch has taken the base branch, add Phase 8 (US5): generate the real seed, then stop for the review record (H5) and re-run everything on the real seed.
4. Finish Phase 9 and run all checks before the human code gate (G5).

### Stop points (G01)

Stop and write a stop note if: T009 fails (H1), T104 fails (F-048 not merged, or this branch has not taken the base branch), a task needs a package or file the plan does not list, a human-owned file would have to change, the same test fails three times, or a check cannot run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1 | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | G3, with the changes listed in "Changes to the G3-approved plan" (tasks feedback #1) | `89c29797fd77` |
| `specs/004-sign-in-with-entra/data-model.md` | G3 | `98b979e98d49` |
| `specs/004-sign-in-with-entra/test-strategy.md` | G3 | `46dfd893b5ad` |
| `specs/004-sign-in-with-entra/threat-model.md` | G3 | `bfc4ec6dd53b` |
| `specs/004-sign-in-with-entra/connector-specification-con-01.md` | G3 | `741308140701` |
| `specs/004-sign-in-with-entra/mock-specification-identity.md` | G3 | `67eda0b535e1` |
| `specs/004-sign-in-with-entra/nfr-verification-plan.md` | G3 | `7709e6de2907` |
| `specs/004-sign-in-with-entra/quickstart.md` | G3, with the `start:local` options (tasks feedback #1) | `028e1777030c` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd v2.7.0 | not calculated |
| `prompts/author-self-check.md` | Tasks and analyze list | not calculated |
