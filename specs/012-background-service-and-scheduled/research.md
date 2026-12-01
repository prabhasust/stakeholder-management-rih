# Research: Background Service and Scheduled Work (F-012)

**Branch**: `sdd/F-012` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Each item gives the decision, why, and what else was considered. Labels follow A4 rule 7: **Source** (with ID), **Assumption**, **Proposal**. Items a person must still decide are named decisions (`DEC-…`) with an owner and a gate; none of them is treated as satisfied.

## R-01 Service language and runtime

- **Decision (Proposal, ADR-001)**: TypeScript in strict mode on Node.js `24.18.0`, npm `11.16.0`, TypeScript `5.9.3`, Vitest `4.0.15`, tsx `4.20.6`. These are the versions already pinned in `package.json` by F-001 to F-003. The HTTP surface uses `node:http`, as the F-002 mock-control server does. No new package.
- **Rationale**: The radar backend row says "choose by ADR: TypeScript on Node.js or C# on .NET" and notes one language keeps the pair productive (**Source**: `technology-radar.yaml` v2.7.0, backend). The connector framework (`connectors/shared/`) and mock framework (`mocks/shared/`) the background service must reuse are TypeScript (F-002).
- **Alternatives**: C# on .NET (a second language, and the F-002 framework would have to be re-written); an HTTP framework such as Fastify or Express (a new dependency, not on the radar; `node:http` already serves the F-002 mock-control API).

## R-02 A custom background service, not Power Automate, for new scheduled work

- **Decision (Source, ADR-002)**: New scheduled work is a job in `services/background/`. Power Automate is used only where a flow already exists or the client prefers one, and is reached through CON-09 (**Source**: D18 @ FS v1.5; FR-009, US4 scenario 10).
- **Rationale**: BE-01 asks the plan to say which platform feature was considered. Power Automate was considered: it cannot run unchanged against the mocks with no tenant (SIM-PRN-04, NFR-INT-09), and a flow calling a mock needs the custom-connector route, which needs a tenant (spec, SIM-MCK-03 row). D18 already decides this.
- **Alternatives**: Every job as a flow (rejected by D18; untestable with no tenant); Azure Functions timer triggers (hosting is F-011; the job code stays host-neutral so either host can run it, ADR-001).

## R-03 Scheduling and missed times

- **Decision (Proposal, ADR-004)**: An in-process scheduler with an injected clock. A schedule is `{ anchor: ISO 8601 date-time with zone, everyMinutes: integer 1..10080 }`, held as a setting per job (**Assumption** A-04; BE-06). On start-up and on each wake, the scheduler works out the due times between the job's last scheduled time and now. The last scheduled time is the `startTime` of the newest `startedBy: schedule` run history entry, read through `RunHistoryStore.latestScheduled(jobId)` (the anchor if none); a real restart depends on the durable store (DEC-F012-02). If one or more are due it starts the job once; if more than one was due, or the first due time is older than one period, the run is marked late with `firstMissedTime` and `missedCount` (**Source**: decision D-Q4).
- **Rationale**: D-Q4 needs the count of missed times, which an interval rule gives exactly. A cron library would be a new dependency. An injected clock lets tests move time without waiting.
- **Limitation, recorded**: an interval anchored in UTC drifts by one hour of local time across a daylight-saving change in `Australia/Sydney`. F-012's synthetic test job does not care. A later job that must run at a fixed local time (for example the weekly digest, F-031) asks for a calendar rule through a change to this plan.
- **Alternatives**: cron expressions with a library (new dependency); a timer per job with no catch-up (breaks D-Q4).

## R-04 One active run per job, and idempotent items

- **Decision (Proposal)**: A job has at most one active run. A scheduled start while a run is active is recorded as a run history entry with outcome `skipped-overlap` and a reference to the active run; a manual start while a run is active is answered `409` with the active run's identifier, and is recorded the same way. Each work item has an `itemKey`; the result of an item is recorded once under the idempotency key `<jobId>:<itemKey>`, and a second delivery of the same key returns the recorded result (**Source**: IA-08, BE-13, NFR-INT-03; US2 scenario 4).
- **Rationale**: Two guards: overlapping runs are prevented, and even if work is presented twice (duplicate reply, retry, restart) the item result exists once.
- **Alternatives**: Queue the second start (adds a queue with no requirement); allow parallel runs with item locks only (harder to read, more states).

## R-05 Failure handling: connector retries, waiting items, held-aside items

- **Decision (Proposal)**:
  1. Each connector call uses `retryConnectorCall` from `connectors/shared/retry.ts` with the connector's time limit, retry limit and back-off, honouring a retry time (**Source**: FR-010, CF-10, IA-09).
  2. If the connector's circuit breaker is open, the item stays `pending` and the run ends `partial`; the job starts a `recovery` run once the open period has passed. No item is dropped (**Source**: edge case "circuit breaker is open"; SIM-CON-05).
  3. An item that still fails after the connector's retry limit, or that the backend returns malformed (`bad_data`, not retried), becomes `held-aside` with its scope, sensitivity and failure category, and raises exactly one support alert (**Source**: FR-005, FR-006, SC-002).
  4. A held-aside item leaves that state only by `send-back` (back to `pending`, processed by a `send-back` run) or `discard` (with a reason). It is never deleted on its own (**Source**: D-Q5).
- **Rationale**: One rule for every item that cannot finish keeps the code and the tests simple: nothing ends anywhere except `done`, `held-aside` or `discarded`.
- **Alternatives**: A separate "rejected" state for malformed items (more states, the same handling); job-level retry loops on top of connector retries (double retry, harder to bound).

## R-06 Where job state lives (run history, item progress, held-aside items)

- **Decision (Proposal, ADR-003)**: The domain reaches job state only through ports: `RunHistoryStore`, `WorkItemStore` (item progress, idempotency results, held-aside items), `AuditLog`, `SupportAlertSink`. F-012 builds an in-memory adapter for each, used in simulated mode and in tests. The durable adapters for sandbox and client environments are **named decision DEC-F012-02** (below).
- **Rationale**: The radar puts "Operational store for custom services" on **hold** (NFR-ARC-01). Dataverse (SYS-006 / CON-08) acts only as the signed-in user, so a job cannot write to it with a service identity (FR-003). A durable home needs a decision this feature cannot make alone.
- **Restart proof in F-012 (Inferred, not durable evidence)**: the restart test stops the service object while a run is in progress and starts a new service object on the same store objects. That proves the service logic recovers unfinished items. It does not prove that a real store survives a process or host restart; that evidence comes with DEC-F012-02 in sandbox mode.
- **Alternatives**: A local JSON file store (a store on hold, and it would not be the client-environment store); Dataverse through CON-08 (refused for a service identity).

## R-07 How a person or the scenario engine reaches a job: the job-control interface

- **Decision (Proposal)**: The background service exposes a small HTTP interface, `contracts/job-control.openapi.yaml` (OpenAPI 3.1, problem-details errors, cursor paging, `Idempotency-Key` on writes) (**Source**: API-01 to API-09, BE-08 to BE-15). Operations: list jobs, start a job now (manual trigger), read run history, list held-aside items, send back, discard, read held-aside content (elevation required), liveness and readiness. In simulation it listens on loopback only. In a client environment it is reachable only from the backend-for-frontend on the private network; F-012 adds no web-app screen and no BFF route (spec governance flag "web app direct call": No).
- **Caller check**: a `CallerVerifier` port turns the bearer token into `{ callerKind, userId? }`. The **mock-token verifier is not in the deployable service**: it lives in `tests/stand-ins/mock-token-caller-verifier.ts` with the other stand-ins, and `main.ts` takes the verifier as a **required argument** (no default). The simulated start script (`scripts/start-background-simulated.ts`, not part of the service package) passes the mock-token verifier in; a client deployment must pass the production verifier (Entra ID token validation, BE-08, from F-004; hub administrator role check from F-006). In the client-environment test configuration (SC-008) the **test role check** stand-in is used (D-Q7). `main.ts` refuses to start when the environment profile is a client environment and the verifier is the mock-token one or the trigger rule is `simulation` (R-08, T-21, TS-39).
- **Alternatives**: a command-line trigger only (the scenario engine needs an interface; SIM-RT-04 "tick"); triggering through the mock-control API (that API is test-only and the job is product code).

## R-08 Which callers may use a manual trigger, and the record a refusal writes

- **Decision (Source: D-Q2, D-A09, D-B2; Proposal for the record shape)**: One setting, `JOB_TRIGGER_RULE`, set by the environment profile: `simulation` (also the UST pilot profile, D-A09) or `client`. **With no environment profile set, the rule is `client`** (the safe value; plan feedback 1, blocking finding part a). The `simulation` rule applies only when the profile is a simulation environment or the UST pilot profile.
  - **Start-up refusal** (part b): `main.ts` reads the environment profile and refuses to start, with an explicit error, when the profile is a client environment and either the verifier is the mock-token one or the rule is `simulation`. The pilot profile stays `simulation` (D-A09), so the check is keyed to the profile, not guessed.
  - `simulation`: callers of kind `scenario-engine`, `test-runner` and `hub-administrator` are accepted.
  - `client`: only `hub-administrator` is accepted.
  - Every accepted use in `client` writes an audit record `job.manual-trigger.used` (class `security`) with the user identifier and time; the run history entry holds `auditRecordRef` only.
  - **Every refused use, in either rule, writes one audit record `job.manual-trigger.refused`** (class `security`) holding: `auditRecordId`, `occurredAt`, `jobId`, `triggerRule`, `callerKind`, `userId` when the token was valid (403 case) or none when it was not (401 case), and `reasonCategory` (`unauthenticated`, `caller-kind-not-allowed`, `not-hub-administrator`). The run history gets one entry with outcome `refused`, the same `reasonCategory`, and `auditRecordRef` to that audit record, and no identifier of a person. This answers the G2 approval note "say which audit record a refused manual start writes".
- **Rationale**: The rule is a setting, not code (P16, BE-06). Audit records are the only place a person's identifier is kept (D-B2).

## R-09 Recipient check and "nothing leaves on its own"

- **Decision (Proposal)**: A job that notifies hands a `NotificationIntent` to the domain's `RecipientGuard`. The guard reads the hub-user list through the `HubUserDirectory` port and keeps only recipients on it. Refused recipients are dropped and counted: the run history records `refusedRecipientCount` and `refusalReasonCategory` (`not-a-hub-user`) only (**Source**: FR-007, D-B1). The list and any refused recipient never reach the run history, the request log or any log line; a test searches all of them for the refused value and finds none. Jobs have no port for sending to an outside party at all, so no job can call one (**Source**: NFR-INT-13, D20, IA-20).
- In F-012 the `HubUserDirectory` adapter is the **test hub-user list** stand-in in `tests/stand-ins/` (D-Q7); the identity mock seed `sys-001.json` adapter comes with F-004 (A-08).
- The synthetic test job's accepted notifications go to the `NotificationSink` port, whose F-012 adapter is a test double that records them; real notification delivery is F-032.

## R-10 CON-09 design

- **Decision (Proposal)**: `connectors/power-automate/` holds `index.ts` (factory: mode chosen by setting `CON09_MODE`, live refused through `selectConnectorMode`), `client.ts` (HTTP calls with `node:http`/`fetch` built into Node.js 24), `mapping.ts` (the one mapping, CF-03), `limits.ts` (reads target limits; refuses to build the connector while any value is missing, via `validateTargetLimits`), `headroom.ts` (holds back calls above 50% of the platform limit, waiting rather than dropping), `credential.ts` (reads the token through a `TokenSource`; in simulated mode a local secret store stand-in for the key vault holds the mock key, SIM-MCK-04, CF-05) and `SPEC.md` (the D11 specification, copied from `connector-specifications/CON-09.md` at implement).
- Operations: `startFlow(flowName, clientTrackingId)`, `getFlowRun(flowName, runName)`, `listFlowRuns(flowName, cursor)`, `sendTick(flowName)`, plus `health()` and `capabilities()` (**Source**: FR-009, FR-010, CF-01).
- **Duplicate starts**: `startFlow` sends a client tracking identifier equal to the job item's idempotency key. Before re-sending a start whose first reply was lost, the connector lists the flow's runs and returns the existing run with that tracking identifier instead of starting another (**Source**: IT-110, SIM-MCK-05 duplicate). **Assumption** (within DEC-F012-03): Power Automate returns the client tracking identifier on a run.
- **Paging**: the connector follows a `nextLink` only when its origin equals the origin of `CON09_BASE_URL`; any other origin is `bad_data` and the credential is not sent (T-20).
- **Malformed replies**: the connector validates each reply against the contract shape before mapping; a reply that does not match is `bad_data`, whatever its HTTP status. This matters because the F-002 `bad_data` fault answers HTTP 502, which `mapTargetStatusToErrorCategory` would otherwise map to `unavailable`.
- The port the domain uses (`FlowRunner`) is declared in `services/background/src/domain/ports/`; the connector matches it by shape and never imports `services/` (dependency rule `connectors-are-independent`, BE-03).

## R-11 Copied Power Automate interface

- **Decided 2026-12-01 (DEC-F012-03)**: the copied interface is accepted as the mock's proposed shape for simulated mode. A person confirms it against the vendor's documentation before sandbox mode (open item OI-02, carried to F-036).
- **Decision (Assumption)**: The contract copies three operations of the Power Automate management interface: run a trigger (`POST …/flows/{flowName}/triggers/{triggerName}/run`), list runs (`GET …/flows/{flowName}/runs`, `nextLink` paging) and get a run (`GET …/flows/{flowName}/runs/{runName}`), under `/providers/Microsoft.ProcessSimple/environments/{environmentName}` with `api-version=2016-11-01`, and the error body `{ "error": { "code", "message" } }`.
- **Why it is an assumption**: these addresses and field names are written from the agent's knowledge; the agent's tool policy for this stage does not allow a web look-up, and the catalogue header says limits and interfaces come from current vendor documentation. A person confirms them against current Microsoft documentation before sandbox mode (OI-02; SIM-M365-01, CF-19). Anything the mock leaves out is listed in `mock-specifications/flows-mock.md` (SIM-M365-05).
- **Change notifications (SIM-M365-03)**: none of the three copied operations sends change notifications, so the mock sends none. **Assumption**, within DEC-F012-03.

## R-12 Platform request limit and time limit (A-07)

- **Decided 2026-12-01 (DEC-F012-01, product owner as architect)**: no approved source gives the SYS-007 request limit or the CON-09 time limit, and none is invented. They are settings. Tests use the test-only limits fixture, with the time limit below the mock's 10-second slow delay. The real values stay open with the catalogue owner until sandbox mode, and SC-005 is proved in sandbox by a person.
- **Mechanism (carried from A-07)**: the CON-09 connector reads its rate limit and per-call time limit from the target-limits record; with any value missing, `validateTargetLimits` fails and the connector factory refuses to build in sandbox and live modes, so no unverified behaviour is claimed. Simulated tests use a **test-only fixture** (`tests/fixtures/con-09-test-limits.json`) that is never in a deployable package and is labelled as such.
- **Proposal for the catalogue owner** (not a decision): a per-call time limit of 5 000 ms, which is below the 10-second slow fault as A-07 requires. The platform request limit and its period must come from current Microsoft documentation for the client's licence; the agent proposes no number.
- **Status, Observed**: neither value is in `governance/semantics/integration-catalogue.yaml` on this branch or on the base branch `chore/sdd-factory-setup`.

## R-13 SYS-011 approved data classes (OI-01, decision D-Q6)

- **Observed**: on this feature branch, SYS-011 `data_classes` is `["security"]`. On the base branch `chore/sdd-factory-setup`, commit `bdacbb6` ("Catalogue: … general alerts to security monitoring") adds `general` to SYS-011 for operational support alerts only. The G2 approval note says the same.
- **Decision**: the plan reads the approved classes from the catalogue at build time; the support-alert route to SYS-011 is enabled only when the catalogue on the merged branch lists `general` for SYS-011. Until F-012 is rebased on the base branch, the CON-13 data-class filter refuses the alert in every mode, and the F-012 tests check the alert against the CON-13 test double only (D-Q7). OI-01 stays open in the G3 pack until the rebase shows it in this branch.

## R-14 Flows seed from content type 26

- **Decision (Proposal)**:
  - Extend `PackItem.kind` with `flow-run` and add a deterministic `createFlowRunItems()` to `data/synthetic/generate-pack.ts`: two synthetic flows (`synthetic-reminder-flow`, `synthetic-digest-flow`); two `succeeded` runs each, one retried run (`succeeded`, `attemptCount: 2`) and one `failed` run: **six** flow-run items (**Source**: content type 26 "successful runs, one retried run, one failed run"; **Assumption** A-03 for the count of successful runs).
  - Each seed is built from the items for its target: `sys-007.json` from `flow-run` items only; every other seed from the non-flow items, exactly as today. `reconcileSeedWithPack` compares a seed with the pack items for its target (a new helper `itemsForTarget`), so SYN-SEED-05 and SYN-CHK-15 still hold for every seed.
  - Two fault fixtures for SYS-007 (`FAULT-SYS-007-DUPLICATE`, a copy of a successful run with the same run name; `FAULT-SYS-007-MALFORMED`, a run with no `status`) are written in the seed's separate `faultFixtures` list, never in `records`, and listed in `data/synthetic/faults.yaml` (**Source**: section 9.6, SYN-CHK-19).
  - Access metadata: every flow-run item is visible to the new fixed persona `MOCK-BACKGROUND-SERVICE-PERSONA`; one item is marked `accessPlant: true`, and the existing `MOCK-READONLY-PERSONA` (no flows permission) is not a permitted viewer of any flow-run item (**Source**: section 9.6 "Access plants for mocks"; US5 scenario 4).
  - Dates are `startOffsetMinutes` / `endOffsetMinutes` from T and re-based by the flows mock when a mock run is created (**Source**: SYN-SEED-03, SIM-MCK-15).
  - Answer-key entries for the six items set `seededBackends: ["SYS-007"]` and `expectedConnectorResults` for IT-110 and the five fault tests (**Source**: SYN-KEY-06).
- **Pack version (DEC-F012-04, decided 2026-12-01)**: an additive minor version, `1.0.0` to `1.1.0`, so SYN-SEED-04 refuses an old `sys-007.json`. Every existing seed is **re-derived from the new pack in the same change**, and an acceptance check shows that every mock still starts (TS-37). Other features in flight also extend the generator, so the seeds are regenerated again after rebasing onto the base branch (`npm run generate`, then `npm run validate`).
- **Seed loading**: the F-002 `filterMockRecords` expects `scope` as a list and `sensitivity: "synthetic"`, which the F-003 seeds do not use. The flows mock therefore checks access with `permittedViewers` against the caller's persona, in a new small function in `mocks/flows/`, and leaves `filterMockRecords` unchanged (no other feature's behaviour moves).

## R-15 Stand-ins (decision D-Q7)

- **Decision (Source: D-Q7)**: four stand-ins in `tests/stand-ins/`: `con-13-and-audit-log-double.ts`, `test-hub-user-list.ts`, `test-role-check.ts`, `test-elevation.ts`. They implement the domain ports by shape. A layout test fails if any file outside `tests/` imports from `tests/stand-ins/`, and the existing dependency rule `product-code-never-imports-mocks` is matched by a new test that greps product folders for `stand-ins` imports (**Source**: spec "Stand-ins": "never in a deployable package").

## Named decisions raised by this plan

| ID | Decision needed | Options | Recommendation | Owner | Decide by |
|---|---|---|---|---|---|
| DEC-F012-01 | SYS-007 platform request limit (and period) and CON-09 per-call time limit (A-07) | Settings; no value invented | **Decided 2026-12-01**: settings; tests use the test-only limits fixture (time limit below the mock's 10-second slow delay); real values stay open with the catalogue owner until sandbox mode; SC-005 proved in sandbox by a person | Product owner (architect role, WVR-001) | Decided; real values open to sandbox mode |
| DEC-F012-02 | Durable home for run history, item progress and held-aside items in sandbox and client environments | a) Azure Service Bus queue and dead-letter queue for items and held-aside items, run history to the Azure Monitor workspace; b) a new operational store (radar hold; needs a baseline change); c) Dataverse through a service-identity connector (needs a catalogue change to SYS-006 `acts_as`) | a): both are on the radar (trial / adopt), Australian regions, and BE-17 names a queue and dead-letter store | Architect, with the compliance owner for retention | G3 of F-011 (hosting); F-012 marks NFR-AVL-12 durable evidence as not yet satisfied |
| DEC-F012-03 | Confirm the copied Power Automate addresses, fields, paging, error body, client tracking identifier, absence of change notifications, and the least Power Platform permission for the managed identity (CON-09 spec §4) | Accept as the mock's proposed shape, or correct | **Decided 2026-12-01**: accepted as the mock's proposed shape for simulated mode; a person confirms it against the vendor's documentation before sandbox mode (OI-02, carried to F-036) | Product owner (architect role, WVR-001) | Decided; confirmation open to F-036 |
| DEC-F012-04 | Pack version after adding content type 26 | `1.1.0` / keep `1.0.0` | **Decided 2026-12-01**: additive minor version `1.1.0`; every existing seed re-derived in the same change, with an acceptance check that every mock still starts; seeds regenerated again after rebasing, as other features in flight also extend the generator | Product owner (synthetic-data owner role) | Decided |
| DEC-F012-05 | Discard reason held in the run history | a) free text; b) fixed reason category in the run history, free text only in the audit record (`security`) | **Decided 2026-12-01**: option b. Spec changed to match (US2 scenario 8, FR-004, SC-008); G2 re-approved at this gate | Product owner (with the compliance owner role) | Decided |
| DEC-F012-06 | Caller check and trigger rule (blocking finding) | See R-07, R-08 | **Decided 2026-12-01**: all four parts: (a) no profile means `client`; (b) `main.ts` refuses a client profile with the mock-token verifier or the `simulation` rule; (c) mock-token verifier in `tests/stand-ins/`, verifier a required argument of `main.ts`; (d) T-21, TS-39 | Product owner (security lead role) | Decided |
| OI-02 | Confirm the copied Power Automate interface against vendor documentation | A person, before sandbox mode | Carried to F-036 | Product owner (architect role) | Before sandbox mode (F-036) |
| OI-01 | SYS-011 lists `general` (D-Q6) in this branch | Rebase on `chore/sdd-factory-setup` | Rebase before tasks | Product owner, architect | Before G4 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `specs/002-connector-framework-and-mock/plan.md` | merged F-002 | `03b84aa6cf4f` |
| `data/synthetic/seeds/sys-007.json` | F-003 output | `e050a9c01426` |
| Base branch commit `bdacbb6` (`chore/sdd-factory-setup`) | 2026-12-01 | commit id |
