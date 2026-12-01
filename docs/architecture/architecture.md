# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. F-003 adds a build-time synthetic pack generator and mock seeds. **Proposal (F-048, G3):** F-048 grows the pack to the SDS §9.1 Local size, adds name screening against an office-holder list, and adds a reconciliation against one table of required values. **Proposal (F-012, plan gate):** F-012 adds the background service, its job-control interface, the flow connector CON-09 and the flows mock, run locally in simulated mode only (section "F-012 background service"). None of these creates a product business record, external integration, cloud resource or shared mock host.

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
| `mocks/identity` | Developer workstation or CI runner, loopback HTTPS | F-004: identity mock, test only (built; F-048 seed merged) |
| Entra ID tenants Evo-Sim, Gov-Sim (SYS-001) | Microsoft; location to record (catalogue placeholder, O-02) | Sandbox only, run by a person |
| `services/background` | Developer workstation or CI runner, loopback (F-012); hosted Australian region decided at F-011 | F-012 background service, in-memory stores |
| `connectors` | N/A | Placeholder, not running |
| `connectors/power-automate` | Inside the background service | F-012 CON-09; simulated mode only in this build |
| `mocks/flows` | Loopback on developer workstation or CI runner | F-012 flows mock (SYS-007); test-only |
| `connectors/shared` | Developer workstation or CI runner | F-002 framework; no vendor SDK or mock import |
| `mocks/shared` | Developer workstation or CI runner | F-002 test-only processes and isolated in-memory runs |
| `mock-control` | Loopback on developer workstation or CI runner | Local test trust boundary; synthetic metadata only |
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `data/synthetic` generator with a supplied office-holder list (F-048, proposed) | The data designer's own machine only; list in memory only | Never in the pipeline or a shared or hosted environment; location rule is decision DEC-05, option A (an Australian machine only, review-only), 2026-12-01 |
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

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process. Reverting F-048 restores the F-003 1.0.0 pack, its seeds and the screening stub. A supplied-list build leaves nothing in the repository.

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
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3 draft, after plan feedback 1 | `b6d74cde11a7` |
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `specs/012-background-service-and-scheduled/plan.md` | G3 draft | see G3 pack |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.
