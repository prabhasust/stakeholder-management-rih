# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. It creates no product business record, external integration, cloud resource or shared mock host.

**Proposal (F-004, plan stage):** F-004 adds the first running product components: the web app's sign-in, the backend-for-frontend's token check (`GET /api/me`), the directory connector CON-01 for SYS-001, and the identity mock with its generated seed. It still creates no business record, store or cloud resource. See "F-004 sign-in and directory boundary" below.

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
tests/
```

This layout separates future browser, backend, connector, mock, contract, infrastructure and test concerns. Source: F-001 plan, approved baseline `SIM` section 10.1 and repository standards layout.

## 3. Processing locations

| Container or area | Processing location | Status |
|---|---|---|
| `apps/web` | Developer workstation (loopback HTTPS); UST Azure, Australian region, when F-011 hosts it | F-004: sign-in (built) |
| `services/bff` | Developer workstation (loopback HTTPS); UST Azure, Australian region, when F-011 hosts it | F-004: token check, `/api/me` (built) |
| `connectors/entra-directory` (CON-01) | Developer workstation or CI runner | F-004: read-only directory connector (built) |
| `mocks/identity` | Developer workstation or CI runner, loopback HTTPS | F-004: identity mock, test only (built; its real seed waits for F-048) |
| Entra ID tenants Evo-Sim, Gov-Sim (SYS-001) | Microsoft; location to record (catalogue placeholder, O-02) | Sandbox only, run by a person |
| `services/background` | Developer workstation | Placeholder |
| `connectors` | N/A | Placeholder, not running |
| `connectors/shared` | Developer workstation or CI runner | F-002 framework; no vendor SDK or mock import |
| `mocks/shared` | Developer workstation or CI runner | F-002 test-only processes and isolated in-memory runs |
| `mock-control` | Loopback on developer workstation or CI runner | Local test trust boundary; synthetic metadata only |
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `tests` | Developer workstation or CI runner | Test code |

**Proposal:** No component is deployed and no Azure region is used.

## 4. Delivery boundaries

GitHub-hosted runners execute build, lint, type-check and test for branch pushes and pull-request updates. Required merge checks block merge on failed, cancelled, timed-out or unable-to-start results. Fork and untrusted-branch jobs are read-only and secret-free.

**Proposal:** These boundaries implement plan decisions CHK019 through CHK021.

## 5. Data and integration boundary

F-001 has no business record, external system, `SYS-*` entry or `CON-*` entry. F-002 adds no specific backend, `SYS-*` entry or `CON-*` entry. No real connector or live integration is included.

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

The shared Australian mock host is out of scope for F-002. F-011 delivers that deployment, carries `SIM-MCK-02`, `SIM-TEN-08` and `NFR-ARC-02`, and owns the Australian-region approval and release evidence. F-002 defines a deployable one-service shape but provisions no host.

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

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process.

**Proposal (F-004):** Reverting F-004's merge commit returns the web app and backend to placeholders and removes CON-01, the identity mock and the shared-module extensions; `npm run generate` then rebuilds pack 1.0.0. No tenant, Azure resource or store exists to undo. App registrations or register entries a person made in the UST sandbox tenant stay or go by that person's decision.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/plan.md` | Working draft | `d529b20de018` |
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feedback-applied draft | `5a29775fda58` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 G3 draft | `33bc95aae696` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 G3, after feedback #1 | `dba33ee824d6` |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.
