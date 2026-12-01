# Research: Sign-in with Entra ID (F-004)

**Branch**: `sdd/F-004` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Each item is a decision the plan needed. Labels: **Source** (with ID), **Assumption**, **Proposal**. Every
decision here is a **Proposal** until the architect approves G3, except where marked **Decided** (G3
feedback #1, 2026-12-01). No `NEEDS CLARIFICATION` remains in the plan; anything a person must still
decide is a named decision in the plan's "Decisions for G3" table.

## R-01 — Backend language and runtime

- **Decision (Proposal)**: TypeScript on Node.js 24.18.0, the runtime already pinned in `package.json`
  `engines`. The backend-for-frontend (`services/bff/`) uses Node's built-in `node:https` server, the same
  approach as the F-002 mock-control server (`mocks/shared/mock-control-server.ts`). ADR-001.
- **Rationale**: The technology radar asks for one language chosen by ADR ("TypeScript on Node.js or C# on
  .NET"; "TypeScript matches the frontend"). The repository is already TypeScript strict mode with
  Node 24.18.0, TypeScript 5.9.3 and Vitest 4.0.15. F-004 needs three endpoints; a web framework adds a
  dependency for no requirement (P3).
- **Alternatives**: C# on .NET (second language for the pair; rejected). An HTTP framework such as Fastify
  or Express (not on the radar; adds a dependency for three routes; rejected for F-004, can be proposed by a
  later feature that needs routing at scale).

## R-02 — Token validation in the backend

- **Decision (Proposal)**: Validate the bearer token with the `jose` library: signature against the
  issuer's published keys (JWKS, cached with a maximum age), issuer equal to the one trusted issuer in the
  environment profile, audience equal to the backend's own audience, expiry and not-before with a 60-second
  clock-skew allowance. ADR-001.
- **Rationale**: BE-08 needs issuer, audience, expiry and signature checks; SC-04 forbids custom token
  handling or cryptography. `jose` has no runtime dependencies and supports remote JWKS with caching.
- **Alternatives**: Hand-written JWT checks with `node:crypto` (custom token handling, against SC-04;
  rejected). `passport-azure-ad` (archived by Microsoft; rejected). Delegating validation to Azure API
  Management (no hosting in F-004, F-011 decides hosting; rejected for now).
- **Order (Decided, review fix 1)**: the mock-token guard runs before the signature check. It reads only the
  unverified header key identifier and the unverified `simulated` claim (`decodeProtectedHeader`,
  `decodeJwt`; neither verifies anything) and only ever refuses, so an attacker gains nothing by forging
  those two values. Run after verification, the guard would never be reached in sandbox or in simulated
  tests with no internet: key fetch fails (503), or the signature fails, before `mock_token_refused` can
  occur.
- **Key refetch cool-down (Proposal, advisory)**: an unknown `kid` makes `jose` refetch the key set;
  forged tokens with random `kid` values could force a fetch on every request. `jose`'s remote key set takes
  a `cooldownDuration`; the profile setting `identity.keyRefetchCooldownSeconds` (default 30) is passed to
  it, with a test (T-28). **Assumption**: 30 seconds is a common default; no baseline value exists.
- **Clock skew (Proposal)**: 60 seconds. **Assumption**: no baseline value exists; this is a common
  identity-library default. Setting `identity.clockSkewSeconds` in the environment profile.

## R-03 — How a "hub user" is decided (FR-034)

- **Decision (Proposal)**: The backend reads the `groups` claim of the validated token and treats the
  account as a hub user when at least one group object identifier is in the profile's
  `identity.hubGroupIds`. It makes no directory call for this check.
- **Rationale**: FR-006 and NFR-SEC-A11 require acting as the signed-in user where a user is present; CON-01
  acts as the service (no user present), so the backend must not use CON-01 on a user's request. The token
  already carries the groups (IT-102).
- **Group overage (Proposal, sandbox check by a person)**: Entra ID replaces the `groups` claim with an
  overage marker when a user holds more groups than fit in the token. The hub's app registration is set to
  emit only groups assigned to the application (`groupMembershipClaims: ApplicationGroup`), so only hub
  groups appear and overage does not arise in practice. A token carrying the overage marker and no `groups`
  claim is refused as `not_allowed` with reason `group_claim_missing`, never accepted. A person confirms the
  app-registration setting in sandbox mode (Evo-Sim).
- **Guest accounts (Decided, CHK013 option A; FR-037)**: a guest invited into the trusted tenant carries the
  trusted `tid`, so the issuer check alone would let a guest in a hub group sign in, which would undo the
  two-tenant refusal of Gov-Sim accounts. The backend refuses a token whose `acct` claim is `1` as
  `not_allowed` with reason `guest_account`, before the hub-group check. Entra ID emits `acct` only as an
  optional claim configured on the app registration; a token without it is treated as a member. The
  optional claim is therefore part of the sandbox check by a person (DG-15), and until it passes a guest is
  not detected (residual risk, threat-model.md). The mock always emits `acct: 0` and can issue `acct: 1`
  on request (R-09).
- **Alternatives**: Call CON-01 to read the user's memberships (service identity while a user is present;
  against FR-006; rejected). Call Graph on behalf of the user (`GroupMember.Read.All` delegated; a new scope
  not in the register; rejected for F-004).

## R-04 — Web app sign-in stack

- **Decision (Proposal)**: React with Vite, MSAL for browser and React (`@azure/msal-browser`,
  `@azure/msal-react`), authorization code flow with PKCE, redirect (not popup), `cacheLocation:
  "sessionStorage"`. No component library and no server-state library in F-004. ADR-004.
- **Rationale**: FE-06, FE-07, NFR-SEC-A01, NFR-SEC-A11. Redirect avoids popup blockers and keeps focus
  handling simple for WCAG 2.1 AA (NFR-001). F-004 has one data call (`GET /api/me`); a server-state library
  and a component library add packages with no requirement (P3). The first feature with lists or records
  adds them by ADR.
- **Alternatives**: Popup flow (blocked by browsers; poorer keyboard and screen-reader flow; rejected).
  Hand-written OAuth client (against FE-06; rejected). Fluent UI React now (no screen needs it yet;
  deferred to the first feature with record screens, named in the plan).

## R-05 — MSAL against the identity mock (FR-004, Story 1 scenario 10)

- **Decision (Proposal)**: In simulated mode the web app's authority is the identity mock's simulated
  Evo-Sim tenant, configured with `knownAuthorities` and `protocolMode: "OIDC"`. The mock serves the same
  OpenID Connect paths that Entra ID serves (`/{tenant}/v2.0/.well-known/openid-configuration`,
  `/{tenant}/oauth2/v2.0/authorize`, `/{tenant}/oauth2/v2.0/token`, `/{tenant}/oauth2/v2.0/logout`,
  `/{tenant}/discovery/v2.0/keys`). Only settings change between modes; the web app code does not.
- **Rationale**: FR-004 and IT-102 require the same journey in every mode; NFR-ARC-13 requires addresses to
  be settings.
- **Constraint found (Source: MSAL behaviour)**: MSAL for browser refuses an authority that is not HTTPS.
  The identity mock therefore serves HTTPS on loopback (R-06).
- **Alternatives**: A test-only sign-in shortcut in the web app (two code paths; against FR-004; rejected).

## R-06 — Local TLS (NFR-002, R-05)

- **Decision (Proposal)**: `npm run start:local` creates, on first run, a loopback-only certificate
  (subject `localhost`, `127.0.0.1`) with the system `openssl` command into `.local/tls/`, which is
  git-ignored. The identity mock, the backend and the Vite dev server serve HTTPS with `minVersion:
  "TLSv1.2"`. Node processes trust it through `NODE_EXTRA_CA_CERTS`; Playwright trusts it for loopback only.
  The private key never enters the repository and is not a hub secret (it protects only loopback test
  traffic). ADR-002.
- **Rationale**: MSAL needs an HTTPS authority; NFR-SEC-D01 needs TLS 1.2 or higher in transit; the same
  set-up then proves NFR-002 locally.
- **Alternatives**: `mkcert` (a new tool for every developer; rejected for now). A certificate library such
  as `selfsigned` (new dependency; rejected because `openssl` is present on macOS, Linux and GitHub runners).
  **Assumption**: `openssl` is on the developer machine and CI runner; the start command fails with a plain
  message if it is not.

## R-07 — Mock tokens (FR-007, SIM-M365-04)

- **Decision (Proposal)**: The identity mock signs tokens with an RS256 key pair it generates in memory at
  start (one pair per simulated tenant); the keys are never written to disk. Every mock token carries a key
  identifier starting `MOCK-KEY-`, the claim `"simulated": true`, synthetic tenant and object identifiers,
  and the issuer of its simulated tenant. ADR-002.
- **Backend rule**: The backend accepts a token only from the one trusted issuer in the profile. A profile
  whose mode is `sandbox` or `live` and that has a loopback address in any address field is refused at
  start-up, and in those modes any token with `"simulated": true` or a `MOCK-KEY-` key identifier is refused
  as `not_signed_in` (reason `mock_token_refused`), whatever its issuer, **before** its signature is
  checked (R-02).
- **Mock rule**: A mock accepts only a token whose signature verifies against its own in-memory keys and
  whose issuer is one of its simulated tenants. A real Entra token fails both checks and is refused with 401.
  A new shared module, `mocks/shared/mock-token-verifier.ts`, does this check so later mocks (mail,
  calendar, F-017) reuse it.
- **Relation to F-002 (Source: F-002 plan CHK035, CHK036)**: F-002's opaque `MOCK-TOKEN-` credential stays
  the mock-control credential for test runners. User tokens from the identity mock are signed JWTs because
  the backend validates them as it validates Entra tokens. The reserved-prefix rule is met by the
  `MOCK-KEY-` key identifier and the `simulated` claim.
- **Alternatives**: Opaque tokens checked by calling the mock (the backend would need a mock-only path;
  rejected). A fixed signing key in the repository (a key in code; against SC-13; rejected).

## R-08 — Mock runs and addressing (SIM-MCK-06, SIM-MCK-15)

- **Decision (Proposal)**: Every identity-mock route sits under `/runs/{runId}/`. At start the mock creates
  one run named `default` from the identity seed, used by the browser journey. Tests create their own runs
  through the F-002 mock-control API and point a connector or the web app at a run by its base-address
  setting. Fault mode and reset are per run (F-002 behaviour).
- **Rationale**: Run isolation without a mock-only header in connector or web code; the address is already a
  setting (SIM-MCK-03, NFR-ARC-13).
- **Alternatives**: A run header (`x-mock-run-id`) added by connector code (a mock-only code path; rejected).

## R-09 — Test tokens for the backend tests

- **Decision (Proposal)**: A test-only operation `POST /runs/{runId}/test-tokens`, protected by the F-002
  mock-control credential, issues a token for a seeded account with optional overrides: lifetime (to make an
  expired token), audience (a token for a different service), tenant (Gov-Sim, including a Gov-Sim-issued
  token for an Evo-Sim account, so wrong-issuer tests need no third tenant), `omitScope` (a token with no
  `scp` claim, for the "token for a different service" refusal in step 6), `omitGroupsClaim` (a token with no
  `groups` claim, simulating group overage, for `group_claim_missing`) and `guestAccount` (a token with
  `acct: 1`, for `guest_account`). An altered token is made by the test changing one character of the
  signature. The operation refuses a disabled account, as the sign-in page does. Without these overrides two
  refusal rules and the guest rule would have no refusal test, because tests may not sign their own tokens
  (next line).
- **Rationale**: SC-002 needs every invalid token kind; driving a browser for each is slow and brittle.
- **Alternatives**: Tests sign their own tokens (they would need the mock's keys; rejected).

## R-10 — CON-01 permission (FR-012, O-01)

- **Decision (Decided, CHK001 option C, 2026-12-01)**: One read-only application permission,
  `Directory.Read.All`, as FR-012 and Q5 say. ADR-003, the connector specification and the identity mock
  follow it; the mock's read role is named `Directory.Read.All`. The narrower pair, `User.Read.All` and
  `GroupMember.Read.All`, is recorded as a change to make before any client deployment. The register entry
  is added by the security lead (human-owned file, O-01).
- **Rationale**: `Directory.Read.All` also reads devices, directory roles, administrative units,
  applications and other directory objects that CON-01 does not need; the pair reads exactly users
  (including `accountEnabled`) and groups with their memberships and is the less privileged choice. The
  product owner chose one permission for the UST pilot environment, with the pair as a change before a
  client sees it. **Source**: Microsoft Graph permissions reference (to be dated in ADR-003 by the security
  lead; not fetched in this session).
- **Alternatives**: The narrower pair now (changes FR-012; not chosen). Delegated reads on behalf of a user
  (no user present on the schedule; rejected by FR-006).
- **Sign-in scopes (Decided, CHK012 option A)**: the web app requests `openid profile` and
  `api://<bff-app-id>/access_as_user`, and no `User.Read`; the token and `GET /api/me` give the identity.

## R-11 — CON-01 limits and defaults (FR-014; the plan sets the defaults)

| Setting | Default (Proposal) | Why |
|---|---|---|
| `callTimeLimitSeconds` | 5 | Shorter than the mock's 10-second slow fault, so the slow fault exercises the time-out path |
| `retryLimit` | 3 | Bounded attempts (IA-09); with doubling waits from 1 second, the longest back-off sequence is 2 + 4 + 8 seconds before the circuit opens |
| `backOffSeconds` | 1 | Base wait for `calculateRetryDelay` in `connectors/shared/retry.ts`; jitter added (IA-09) |
| `failurePeriodSeconds` | 60 | Circuit breaker open period (`connectors/shared/circuit-breaker.ts`): the circuit opens after one call has failed all its retries and stays open for this period; CON-01 returns `unavailable` without calling while open. This is the meaning FR-014 and Story 3 scenario 6 now state (Decided, CHK003 option A); it is not a window over how long the target has been failing |
| `pageSize` | 100 | Graph `$top`; follows `@odata.nextLink` (IA-13) |
| `rateLimit` | 10 requests per second | **Proposal pending documentation check**: the tech lead confirms against the Microsoft Graph throttling guidance for identity and access, dated, by G4 (decision DG-05). F-002's `validateTargetLimits` refuses a profile without a rate limit |

**Assumption**: none of these values appears in the baseline (the spec says so in FR-014).

## R-12 — Sign-in limits and session (FR-008, FR-009, Story 3 scenario 2)

| Setting | Default (Proposal) | Why |
|---|---|---|
| `signIn.slowNoticeSeconds` | 3 | Matches the 3-second standard page target (NFR-PERF-02, FE-31) |
| `signIn.timeLimitSeconds` | 8 | Shorter than the 10-second slow fault, so the slow fault ends in the time-limit message |
| `session.timeoutMinutes` | 60, marked `"timeoutValueStatus": "placeholder"` | Q3: a placeholder, not the client's value. Measured from the user's last action, an idle time-out (**Decided**, CHK015 option A; FR-009) |
| Mock access-token lifetime | Equal to `session.timeoutMinutes` | **Decided** (CHK017 option A). The mock supports no refresh token, so an active user signs in again at expiry and no token outlives the idle time-out. Silent renewal is proved by a person in sandbox mode |
| `backend.rateLimit` | 120 requests per minute per client address | **Decided** (CHK025 option B): a plan-only control, a setting in the profile, mapped in the web app to the "busy" message; not a spec requirement. **Assumption**: no baseline value exists |

**Residual risk (Decided, CHK016 option A)**: only the web app ends a session. A token copied out of the
browser is accepted by the backend until it expires; the token lifetime above bounds that time. Revisit when
the app is hosted (F-011).

## R-13 — Directory records and the name list (FR-024, FR-033, Q10)

- **Decision (Proposal)**: The F-003 generator gains a directory step
  (`data/synthetic/directory/generate-directory.ts`) that builds users, groups and memberships from: the
  SIM 6.2 persona table and the SYN 5.3 storyline roles held in the seed configuration
  (`data/synthetic/config/directory.json`), and the invented name list
  (`data/synthetic/config/invented-names.json`) supplied by a person (Q10 option A). Names are combined
  deterministically from the fixed seed (no random source). The pack version moves to 2.1.0 (the next minor above the 2.0.0 the pack held; first written as 1.1.0) and
  every seed is regenerated, because FR-028 refuses a seed from another pack version.
- **Display text (Decided, review fix 4)**: group display names and job titles are not written by the
  coding agent. `directory-labels.ts` reads them at generation time from the baseline tables: `SIM ` plus
  the verbatim SIM 6.2 "Persona" cell for a persona group, `SIM ` plus the verbatim SYN 5.3 "Character"
  cell "Others" for the one non-hub group, and the verbatim persona or character cell as a job title.
- **Review record (Decided, CHK005 option A)**: the review is an approval record under
  `governance/approvals/004-sign-in-with-entra/`; the generation log holds its path and hash, never a name;
  `mocks/shared/seed-review-check.ts` makes the seed loader refuse a seed whose record is missing or
  pending.
- **Blocking input**: the name list does not exist (A-03). Owner: product owner, before G4 (O-03, Q10); the
  tasks for FR-024 to FR-033 are ordered last (Decided, CHK044 option C).
- **Alternatives**: The coding agent writes the name list (WVR-002 not extended; rejected by Q2).

## R-14 — Directory object identifiers

- **Decision (Proposal)**: Users, groups and tenants get UUID-shaped identifiers derived deterministically
  from the fixed seed and the item identifier (a name-based hash formatted as a UUID, version nibble 5), so two
  builds are identical (SC-004) and no identifier comes from a real tenant (SIM-PRN-01). The tenant
  identifiers are fixed strings `evo-sim` and `gov-sim` in paths, with UUID-shaped `tid` claims.

## R-15 — Logging (FR-011, P-06)

- **Decision (Proposal)**: The backend writes structured JSON log lines to standard output with: event type
  (`sign_in.succeeded`, `request.refused`), outcome, reason category, request identifier, time, and the
  directory object identifier (`oid`) when a validated token supplied one. No name, email address, UPN or
  token. Delivery to monitoring is F-008. A sign-in the identity service refuses never reaches the backend; the
  identity service's sign-in log (the identity mock's request log in simulated mode, which holds operation,
  outcome, error code and request identifier and never the account name) is its record (Decided, CHK020
  option A; FR-011).
- **P-06 check against the Data Classification and Privacy Standard v2.4.0**: The standard says
  `general-personal` values are "Never" in logs and `public`/`general` values are "Record ID only". The
  directory object identifier is a record identifier, not a name, email or phone. The log entry is class
  `security` ("who saw what" records). **Proposal**: treat `oid` as a record identifier, which satisfies
  SC-27 ("who") without a personal value. Security lead confirms at G3 (decision DG-03).

## R-16 — End-to-end request identifier (FR-017, Story 4 scenario 4, IT-47)

- **Finding**: In F-004 no request started at the web app reaches CON-01. The backend must not call CON-01
  for a signed-in user (R-03, FR-006), and A-05 says no business endpoint exists before F-006.
- **Decision (Decided, CHK002 option A, 2026-12-01; DG-04)**: Prove the identifier in two segments:
  web app → backend (`X-Request-Id` on `GET /api/me`, seen in the backend log), and the request context
  given to CON-01 → identity mock (`client-request-id`, seen in CON-01's diagnostics and the mock request
  log), using the F-002 request context. FR-017 and Story 4 scenario 4 are reworded to say so. The full
  single-request chain is proved by the first feature whose user request reaches a connector (F-005).
  Alternative not chosen: add a test-only backend route that calls CON-01 (a route with no requirement).

## R-17 — Test tooling

- **Decision (Proposal)**: Vitest (already pinned) for unit, contract and integration tests;
  React Testing Library with `jsdom` for component tests; Playwright for end-to-end; `@axe-core/playwright`
  for accessibility; `ajv` for JSON Schema and OpenAPI response validation; `yaml` to read the OpenAPI files;
  `openapi-typescript` to generate API types for the web app (FE-04). ADR-004.
- **Version pins (Decided, DG-01)**: pinned at install with `npm install --save-exact`; the lock file is
  reviewed at G5. The registry was not reachable from this session, so no version number is guessed here.
  The fifteen packages and their licences (an **Assumption** from package metadata, checked against the
  allow list at G5, SC-22) are in the plan's "New packages and licences".

## R-18 — CON-01 credential type (Decided, CHK022 option A; FR-013)

- **Decision**: Simulated mode, the identity mock's stand-in secret, read by name through `SecretStore`.
  Sandbox mode, a certificate held by the person running it. Hosted, a managed identity or federated
  credential through a Key Vault adapter (F-011). No long-lived secret outside simulated mode.
- **Alternatives**: A client secret in every mode, from the vault (a long-lived secret to rotate); a
  certificate in every mode (more set-up for simulated mode).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `specs/002-connector-framework-and-mock/plan.md` | G3-approved | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | G3-approved | `6b43422e2c4f` |
