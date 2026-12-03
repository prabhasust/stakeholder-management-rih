# Research — F-009 Joiners, movers and leavers (Phase 0)

**Feature**: `specs/009-joiners-movers-and-leavers/spec.md` (G2 approved 2026-12-04, SHA-256 `78b6708d75b2`).
**Labels**: **Source** (approved artefact, with ID), **Observed** (read or run in this checkout on 2026-12-04),
**Decision** (a person's, with date), **Proposal** (this plan's, for a person to confirm at G3), **Assumption**.

Every "NEEDS CLARIFICATION" item of the Technical Context is resolved below. Open choices that a person
must make are named decisions `DEC-F009-nn` in `plan.md` ("Decisions and waivers"); none is marked satisfied.

## What exists today (Observed)

| Fact | Where |
|---|---|
| The backend decides every request on the token alone; `iat` is never read; nothing is kept between requests | `services/bff/src/auth/jose-token-verifier.ts:133-143`; `services/bff/src/server.ts:4-5` |
| Check order: token → mock-token guard → verify → `access_as_user` → guest → `checkHubGroups` → `rolesHeldBy` | `services/bff/src/auth/auth-decision.ts:54-95` |
| Problem kinds `not_signed_in` 401, `not_allowed` 403, `bad_request` 400, `throttled` 429, `identity_unavailable` 503; the reason goes to the log only | `services/bff/src/api/problem.ts` |
| F-006 (approved through tasks, being built) decides on the token's `groups` claim, with no per-request directory call; "a removed membership takes effect when the token is next issued; the timing ... is F-009" | F-006 spec D2, FR-032 (`96fd3dc3aafd`); F-006 plan "Backend design" (`8a189013054f`) |
| Mock user tokens live `sessionTimeoutMinutes` (30 min in the simulated fixture); test tokens up to 3600 s; no refresh tokens | `mocks/identity/oidc-routes.ts:87`; `tests/fixtures/environment-profiles/simulated.json:55`; `mocks/identity/test-token-routes.ts:9,33` |
| Identity mock Graph routes: `/users`, `/groups`, `/groups/{id}/members`; `$top`, `$skiptoken`, `$select`; `@odata.nextLink`; no delta, `$filter` or `$expand` | `mocks/identity/graph-routes.ts`; `status-route.ts` LEFT_OUT |
| Identity mock fault modes `down` 503, `slow` 10 s, `throttled` 429 `Retry-After: 30`, `bad_data` 502, `duplicate`; set through mock-control | `mocks/identity/faults.ts`; `mocks/shared/fault-modes.ts` |
| Identity mock change helpers exist in memory only (`setAccountEnabled`, `removeUser`, `removeGroup`); no add-membership; no HTTP route | `mocks/identity/identity-run-state.ts:122-137` |
| CON-01 port: `listUsers`, `listGroups`, `listGroupMembers`; members carry `objectId`, `displayName` only; retry with back-off honouring `Retry-After`; time limit `callTimeLimitSeconds` (5 s in the simulated fixture) | `connectors/entra-directory/index.ts:27-36`; `directory-connector.ts:34-109`; `simulated.json:63-64` |
| Scenario engine: `identity.change` (`joiner {user}`, `mover {user, scope}`, `leaver {user}`) to SYS-001, `pam.request` to SYS-012 in the local profile; **no intake registered for either** (reply 501, reported `target-not-present`); `tick {job}` runs a registered job trigger; mock clocks follow `setClocks` | `mocks/scenario-engine/event-catalogue.ts:88-106,171-172`; `target-map.ts:30-52`; `run-controller.ts:387,428-437` |
| `scripts/start-local.ts` starts mock-control, the identity mock, the backend, the records and flows mocks, the engine and the proxy in one process | `scripts/start-local.ts:1-24` |
| F-008: ten event types, nine fields, fixed detail keys `step, rows, adminRole, permissionTest, origin, auditId, flowId, action, refusal, door, requestId`, value `[A-Za-z0-9_.:-]{1,64}`; `enqueueSecurityEvent(outbox, clock, eventKey, input)` returns `duplicate` for a repeated key | `packages/security-domain/src/events/security-event.ts:19-40`; `outbox.ts:20-29` |
| SYS-011 mock: "Flow failure" fires for every `flow.failed` event; no time-window dedup | `mocks/sys-011-security-monitoring/rules/flow-failure.ts:4-6`; `state.ts:85-126` |
| F-008 check `hasActiveElevation(store, directoryId, at)` → `{active, scopes, levels}`; no caller outside tests | `packages/security-domain/src/elevation/active-check.ts:33-45` |
| F-008 security settings hold `supportGroupId` | `packages/security-domain/src/settings.ts:37,197` |
| PAM mock adds the requester to `elevatedMembers` on approval and removes on finish; `removal_fails` keeps them; it does not tell the identity mock | `mocks/sys-012-privileged-access/state.ts:178,263-272`; its `SPEC.md:70` |
| F-012 jobs: support alert once per held-aside item after the connector's retries | `services/background/src/held-aside.ts:22-38` |
| Hosting: Container Apps, `maxReplicas: 2`, scale to zero outside working hours | `infra/profiles/ust-internal.proposed.profile.json:40,52`; `infra/modules/component.bicep:113-114` |
| F-007 (merged on the base branch `chore/sdd-factory-setup`, **not on `sdd/F-009`**): documents gateway `services/bff/src/documents/` with no HTTP route; folder permission by scope group; parent record's scope read through CON-08 | `specs/007-document-store-connector/plan.md` (`c8c160772b3f`) l.15, l.272 |

## R-01 — How access follows the directory within one hour while F-006 decides on the token

**Problem.** F-006 D2 decides roles, scopes and clearance from the token's `groups` claim. A token keeps its
groups until it expires: 30 minutes in the mock, 60 to 90 minutes for a real Entra ID access token
(**Assumption**, vendor default; a person confirms in sandbox). Expiry alone therefore cannot meet the hour
(FS-ACC-09, FR-007), and it does nothing for a gain made while a token is held.

**Decision (Proposal).** Introduce a **membership record**: the result of the last successful directory read by
the **directory pick-up**, held in the backend's memory. On each request, after F-004's token check and
before `checkHubGroups`:

1. If no successful read **started** less than `membershipMaxAgeMinutes` (at most 60) ago → refuse, no data
   (FR-010). The record's `readAt` is the run's start, taken before its first group request, because a run with
   retries and throttling can take many minutes and its first group is as old as the start (plan feedback 1,
   Blocking 1).
2. If the record shows the account disabled → refuse as "not signed in" (FR-003; A-04).
3. **Confirmed groups** = token groups ∩ the user's groups in the record. Every later check (F-004
   `checkHubGroups`, F-010 `rolesHeldBy`, F-006 `accessOf`) receives the confirmed groups instead of the raw
   claim. A loss therefore takes effect at the first read after the change, with no new token.
4. **Gain**: if the record holds a group the token does not, and the record first saw that membership after
   the token was issued (`iat`), the reply is 401 `not_signed_in` with
   `WWW-Authenticate: Bearer error="invalid_token", error_description="token_predates_change"`. The web app
   gets a new token once and retries; the new token carries the group. A token issued after the gain was seen
   is never asked to refresh again, so there is no loop.

This keeps D2 (groups still come from the token; the record only narrows them, and asks for a newer token on a
gain) and adds no per-request directory call.

**Worst case for the hour.** A change made just after a group is read is seen at the next read, `everyMinutes`
later (default 15, at most 30). If reads fail, users are refused once the start of the last successful run is
`membershipMaxAgeMinutes` (at most 60) ago or more. No membership is served 60 minutes or more after it was read,
however long the run took. Either the new access applies or the user is refused within the hour.

**Alternatives considered.**
- *Rely on token lifetime*: a real token can outlive the hour; gains wait for expiry. Rejected.
- *Decide on the record's groups and ignore the token's*: simpler on gains, but contradicts F-006 D2 and FR-032.
  Rejected; it would also need F-006 to change.
- *Per-request directory call*: forbidden by F-006 D2 and FR-032. Rejected.
- *Continuous access evaluation (CAE) or a configurable token lifetime policy*: platform features not modelled
  by the mock, licence-dependent (NFR-SEC-A13, FS O22). Recorded for the client's identity team; not relied on.

## R-02 — Where the pick-up runs and where the record is held

**Decision (Proposal, ADR-002).** The pick-up runs **inside the backend-for-frontend process** on a timer. The
record lives in that process's memory and is replaced whole at each successful read. The decision that needs
it runs in the same process, so there is no store, no new table and no internal API.

**Consequences, stated.**
- With two replicas (`maxReplicas: 2`), each replica reads the directory on the same schedule anchor. Events are
  sent with a deterministic `eventKey` (data-model §5, §6). **F-008's hosted outbox is shared**: it is one
  Dataverse table, `srih_securityeventoutbox` (F-008 ADR-001), with an alternate key on `eventKey`, so a repeated
  key is stored once (**Observed** `services/background/src/adapters/dataverse-outbox.ts:30-37`). In simulated
  mode, a single in-memory outbox is shared within the local process (Observed: one process).
- Replicas that see a change in the same slot store one `permission.change`. Replicas that see it in different
  slots each store one: **accepted and documented** (product owner as security lead, plan feedback 1 item 4,
  2026-12-04). At least one and at most one per replica, never none; the events carry user, group and direction
  so they can be matched. `flow.failed` is keyed on the schedule slot of the last success, which replicas that
  succeeded in the same slot share (data-model §6).
- On start, including after scale-to-zero, the record is empty, so every request is refused until the first
  read succeeds (fail closed, P7). The first read is a **baseline** and produces no permission-change event. A
  change made while no replica ran is therefore not logged by the hub. The directory's own audit holds it, as
  G2 feedback 1 Blocking 2 decided for a reversed change. **How often**: the hosted profile scales to zero
  outside working hours (Observed line 31 above), so every change made overnight is not logged by the hub,
  **every working day**. **DEC-F009-03 option (a), decided** by the product owner as security lead on 2026-12-04
  with that frequency stated (threat T-13, likelihood H).

**Alternatives considered.**
- *An F-012 background job writing the record to Dataverse*: a new table (schema change), a service-identity
  read of non-business data on every request (a new P6 use), and per-run support alerts (F-012 FR-005) that
  break the one-alert-per-outage rule (G2 note 3). Rejected for this build. Named as the route if
  DEC-F009-03 asks for durable baselines.
- *The background service pushing the record to the backend over an internal route*: a new trust boundary and
  contract for no requirement. Rejected.

## R-03 — Which directory reads, and which groups

**Decision (Proposal).** One new CON-01 read, `listGroupMemberAccounts(groupObjectId)`:
`GET {graphBaseUrl}/v1.0/groups/{id}/members?$select=id,accountEnabled&$top=999`, paged by `@odata.nextLink`
(IA-13 cursor). It returns `{objectId, accountEnabled}` per user member, with no name or address. It is called
once per **pick-up group**. The groups are the new environment-profile list
`directoryPickup.groupIds`: every group named by `identity.hubGroupIds`, `identity.hubGroupRoles` and F-006's
scope and clearance mappings. The loader checks that the first two are included. A token group outside the
list is never confirmed, so it grants nothing (fail closed). Absence from every pick-up group means "no hub
group" (FR-002).

**Why not delta.** IA-13 prefers a delta token where one exists. Graph `groups/delta` needs the same group list
and a stored delta link per replica. A full read of the pick-up groups gives a complete, confirmed state each
run, which FR-010's "confirmed within the last hour" needs, at small scale (44 seeded hub users; a pilot is
assumed to have hundreds). Recorded in ADR-003 with the IA-13 deviation for the architect (**DEC-F009-02**).

**Disabled leavers removed from every group (plan feedback 1, item 6).** A group read sees only members. A user
both disabled and removed from every pick-up group would vanish from the record, so rule 2 would not fire and
they would get 403 `not_allowed`, not A-04's 401 `not_signed_in`. Decision: for each user in the previous record
who is absent from every group in this run, CON-01 `getUserAccount` reads `GET /users/{id}?$select=id,accountEnabled`
once (same permission, `Directory.Read.All`; same data class). A disabled account is kept with no groups, so rule 2
gives 401. The read is part of the all-or-nothing run (data-model §1).

**Why not `memberOf` per user.** It reads every group of every hub user, including unrelated groups and the
support group, which is "fetch everything then filter" (IA-13) and breaks Q7.

**Q7 control (G2 note 1).** The F-008 `supportGroupId` is never a pick-up group. The profile loader refuses a
profile that lists it, and CON-01's `listGroupMemberAccounts` refuses that id before any request (category
`forbidden`, no call made). Both are tested (threat T-07).

**Slow mode (SC-010 note).** The `slow` fault delays 10 s. The user-facing CON-01 time limit is 5 s in the
simulated fixture, which would turn `slow` into a failure. The pick-up therefore uses its own
`directoryPickup.callTimeLimitSeconds` (default 20). Nobody waits on this read (IA-07), and `slow` still
confirms, as the spec's SC-010 note requires.

## R-04 — Observing changes and logging them (FR-011, PI-01)

**Decision (Proposal).** Each successful read is compared with the previous record (`diffMemberships`). Each
difference is one **access change** of kind `group_added`, `group_removed`, `account_enabled` or
`account_disabled`, and gives one `permission.change` event through F-008's `enqueueSecurityEvent`. PI-01
values: `user` = the changed user's directory object identifier; `scope` = `hub`; `sensitivity` = `general`;
`record` = `{table: "directory_membership", id: <directory object identifier>}`; `result` = `allowed`;
`detail` = `flowId=directory-pickup;action=<kind>[:<groupId>]`. The `hub` and `general` values follow
F-008's own elevation events (Observed, `elevation-events.ts:73-85`). The event concerns a membership, not a
record, so P7's unknown-sensitivity rule does not apply. The group is named by its identifier only.

A change reversed between two reads gives no difference and no event (G2 feedback 1, Blocking 2). The first
read after start is a baseline with no events (R-02).

## R-05 — Late pick-up event (FR-025, PI-02)

**Decision (Proposal; timer decided by plan feedback 1, Blocking 3).** A **pick-up health** tracker in the same
module. `lastSuccessAt` is the start of the last successful run (the same instant as `readAt`). When `now −
lastSuccessAt ≥ alertAfterMinutes` (default 30, less than `membershipMaxAgeMinutes`) and no event has been sent
for the last success's schedule slot, one `flow.failed` is enqueued with `eventKey =
flow.failed:directory-pickup:<lastSuccessSlot>`. The slot is shared by every replica that succeeded in it (plan
feedback 1 item 4).

**What drives the check.** FR-025 ("an outage of the hub's pick-up … has lasted 30 minutes with no successful
read") and Story 4 scenario 6 ("the identity mock down, or the pick-up stopped") need the event when the pick-up
has stopped, not only when the directory is down. So the check runs on **its own one-minute timer on the hub
clock, independent of the pick-up loop**, started by `startBackend` separately from the pick-up; `stop()` on the
pick-up does not stop it, and a run that never returns does not block it. It is registered as the engine job
trigger **`directory-pickup-health`**, startable on demand (FR-013). When no run has failed since the last
success (stopped or hung), `refusal=stopped`.

PI-02 values: `user` = `srih-directory-pickup` (a service name; no person); `scope` = `hub`; `sensitivity` =
`general`; `record` = `{table: "directory_pickup", id: <lastSuccessSlot as yyyyMMddTHHmmssZ>}`; `result` = `failed`;
`detail` = `flowId=directory-pickup;step=read_members;refusal=<category>`, where the category is CON-01's error
category (`unavailable`, `timeout`, `throttled`, `bad_data`, …) or `stopped`.

**F-012.** The pick-up is **not** an F-012 job (R-02), so F-012 FR-005 raises no support alert for it. Story 4
scenario 7 and SC-011's last sentence apply only "if the pick-up runs as an F-012 job". They are recorded as not
applicable, with a test that an outage raises 0 F-012 support alerts. F-012 is unchanged (G2 note 3).

**Before refusal.** Both are measured from the same instant (the last successful run's start), and 30 < 60, so the
event and the "Flow failure" alert arrive before any user is refused under FR-010 (SC-011), whether the directory
is down or the pick-up has stopped. The loader enforces `alertAfterMinutes < membershipMaxAgeMinutes`.

## R-06 — Support administrators and elevation (FR-026 to FR-029, PI-03)

**Decision (Proposal).** A new function `supportAccessFor(userAccess, directoryObjectId, now, check)` sits in
F-006's single records path (`services/bff/src/access/access-controlled-records.ts`, an extension of F-006's
shared module, named in the plan's cross-feature section):
- A user whose roles include `support_admin` gets business records **only** from the check. When it is active,
  their scopes and clearance are replaced by the check's `scopes` and `levels` (the union, per F-008 FR-001).
  When it is not active, the request is refused 403 `not_allowed` and no `record.read` is sent.
- If the check throws, the request is refused (fail closed, P7).
- The elevation ends at the approved or early end because the check is asked on every request with the hub
  clock (FR-028). The directory hour plays no part.

**PI-03.** F-006's `adminRoleOf` (sdd/F-006 `access-controlled-records.ts:158-161`) already sets
`adminRole=support_admin` on `record.read` from the user's roles. With F-009's rule, a support administrator's
read happens only under an active elevation, so the detail key is present exactly then. F-009 adds no second
source.

**FR-027 (mock to mock).** The PAM mock gains an optional `onSupportGroupChange` hook, called on approval and on
finish, except in `removal_fails`. `start-local` and the integration harness wire it to the identity mock's
`applyDirectoryChange` for the current run. The identity mock logs it and resets it with the run. CON-01 never
reads it (R-03).

**How the hub learns an approval in simulated runs.** It uses F-008's own `reconcile-elevations` job, unchanged.
`start-local` registers it, and F-008's `dispatch-security-events`, as engine job triggers
(`elevation-reconcile`, `security-event-dispatch`). They share one in-memory elevation store and outbox with the
backend, so an engine `pam.request` followed by `tick` events drives IT-24, IT-36 and IT-74 in simulated time.

## R-07 — Identity mock change operation and engine intake (FR-014, FR-017)

**Decision (Proposal).** Mock version 1.1.0 adds:
- A control route `POST /runs/{runId}/directory-changes` (mock-control bearer `MOCK-TOKEN-…`, as the existing
  control routes). Body `{directoryObjectId, change, groupId?}`, with `change` one of `enable_account`,
  `disable_account`, `add_membership` and `remove_membership`. The reply gives the resulting state. A repeat of
  the same change is applied once and replies `applied: false`. Each change is logged
  (`operationId: applyDirectoryChange`) and undone by reset.
- An engine intake for SYS-001 `identity.change`. The engine's actions carry only `{user}` (and `scope` for a
  mover), so the intake looks up the **planned change** for that user and action in the seeded change records
  (`sys-001-changes.json`, data-model §2) and applies its steps. No planned change, or more than one, gives
  422 `no_planned_change`, reported in the run report. F-043's event schema is unchanged.
- An engine intake for SYS-012 `pam.request` in the PAM mock (additive; F-008's rules, types and lifecycle are
  unchanged).
- A simulated clock for the account dates already used (`accountDates`), driven by the engine's `setClocks`.

## R-08 — Simulated time in the backend and on-demand runs (FR-013, SIM-RT-04, SIM-RT-08)

**Decision (Proposal).** `startBackend` takes a `clock: { now(): Date }` (system clock by default). In the local
landscape and in integration tests it is the run's `SimulatedClock`. The pick-up's schedule and the hour are
both measured on it. `startBackend` returns `directoryPickup.runNow()` and `pickupHealth.checkNow()`.
`start-local` registers them as the engine job triggers `directory-pickup` and `directory-pickup-health`, so a
scenario's `tick {job: directory-pickup}` runs a read and `tick {job: directory-pickup-health}` runs a health check
on demand. No HTTP route is added for this.

## R-09 — Synthetic data (FR-019 to FR-024)

**Decision (Proposal).** Extend the generator with `data/synthetic/directory/generate-directory-changes.ts`. It
is driven by `data/synthetic/config/directory-changes.json` (which seeded accounts change, by persona and
storyline id, never by name) and writes:
- `seeds/sys-001-changes.json`: planned change records, as offsets from T;
- one added group in `sys-001`, the support group (no members at T), whose id the generated F-008 settings
  fixture uses as `supportGroupId`;
- answer-key entries in `answer-key/access-change-answer-key.json`;
- scenario files `tests/scenarios/f009/*.yaml` for the engine (FR-019 items 9 and 10, and one "every kind" run
  for SC-009);
- FR-020 additions: records whose responsible person is a leaver or mover, documents in each scope, and
  restricted records inside and outside an elevation's scope. These come from the existing F-005, F-007 and
  F-008 generators' configuration, extended, never hand-written.

The pack version is **2.5.0**: an additive minor after F-006's 2.4.0 (DEC-F006-05). Every seed is re-derived in
the same change and regenerated after rebasing (as DEC-F012-04). Generation is logged, and a named person's
review is recorded before use (FR-023, as F-004 FR-033), as `GEN-009`. Nothing in F-004's account-kind table,
its one disabled account or its directory checks changes. Pack additions start from account states in the
identity seed. The F-006 team groups supply the Network and Retail-facing scope groups (A-03).

## R-10 — Documents of a mover (FR-005, IT-03 documents half)

**Decision (Proposal).** F-007's documents gateway asks the same confirmed access as records. Before any CON-05
call it checks the parent record's scope and sensitivity (read through CON-08, F-007 DS-03) against the user's
`UserAccess` built from confirmed groups (`canSee`, F-006). A mover's old-scope document is refused with the
same 404 as a missing one. In the mock, the documents mock decides on the delegated token's groups, which can
still hold the old scope. The backend check is therefore what makes the hour hold. In sandbox and live,
SharePoint's own group evaluation is the second layer. Its timing cannot be proved with the mocks (SIM §13;
FR-016 status list).

## R-11 — Web app (FR-008, gain refresh)

**Decision (Proposal).** The web app's backend client (F-010 `apps/web/src/shared/api/`) handles a 401 whose
`WWW-Authenticate` carries `error_description="token_predates_change"`. It calls MSAL
`acquireTokenSilent({forceRefresh: true})`, falling back to `acquireTokenRedirect`, and retries the request
once. Any other 401 or 403 shows F-004's and F-010's existing plain-English messages (FR-008, NFR-002). No new
screen is added. A backend 503 `identity_unavailable` shows **"We can't confirm your access right now. Try again
in a few minutes."** (product owner, plan feedback 1 item 10, 2026-12-04; FR-010 plain English). The user is
already signed in, so the old "Sign-in is not available right now." misdescribed the cause. The backend's
problem title and detail carry the same text (CR-F009-01). The sign-in page's own message for an identity service
that is down during MSAL sign-in (`down`) is unchanged.

## R-13 — Job-control actions (DEC-F009-04, decided option (b))

**Decision (product owner as security lead and architect, plan feedback 1 item 2, 2026-12-04; ADR-006).**
F-012's job-control actions (manual trigger, send back, discard) and its person-facing reads are confirmed against
the membership record by routing them through the backend, like every other request. No waiver and no spec
change. The backend's relay applies `confirmMembership` and F-006's job-action decision on the **confirmed**
groups, sends nothing when either refuses, and otherwise forwards to F-012 unchanged. F-012's contract already
limits its interface to callers from the backend in a client environment. Test: an administrator leaver's old
token is refused on a job action after the hour (TS-F009-JOB-01).

## R-12 — Technology

No new dependency, service, region or Graph permission (P15, FR-012). TypeScript 5.9.3 on Node.js 24.18.0,
npm 11.16.0; Vitest 4.0.15; `ajv` 8.17.1; `jose` 6.2.19; `@azure/msal-browser` 5.30.0 (all Observed in
`package.json`). Commands are in `plan.md`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved 2026-12-04 | `78b6708d75b2` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/standards/integration-architecture-standard.md` | IA-01 to IA-20 | `7b5197993ef7` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `governance/standards/graph-permission-register.yaml` | v2.7.0 | `d3ee08d550c9` |
| `sdd/F-006:specs/006-access-model/spec.md` | F-006 spec (approved, revise round) | `96fd3dc3aafd` |
| `sdd/F-006:specs/006-access-model/plan.md` | F-006 plan | `8a189013054f` |
| `sdd/F-006:specs/006-access-model/contracts/access-model-port.md` | F-006 port | `0c02acc2b8bc` |
| `chore/sdd-factory-setup:specs/007-document-store-connector/plan.md` | F-007 plan (merged on base) | `c8c160772b3f` |
| `specs/008-audit-labels-security-monitoring/spec.md` | F-008 (merged) | `99176c4147c3` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 (merged) | `c5c7fc6d6cfa` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 (merged) | `cd55dda472ea` |
| `services/bff/src/auth/auth-decision.ts` | F-004/F-010 | `7543eefdac82` |
| `connectors/entra-directory/directory-connector.ts` | F-004 | `f035aa6682e5` |
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `packages/security-domain/src/elevation/active-check.ts` | F-008 | `620bf543b8bb` |
| `mocks/sys-012-privileged-access/state.ts` | F-008 | `783d39377855` |
| `infra/profiles/ust-internal.proposed.profile.json` | F-011 | `9a65edb2c415` |
| `services/background/src/adapters/dataverse-outbox.ts` | F-008 | `e2995e3b21f3` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
| `specs/009-joiners-movers-and-leavers/review/plan-feedback-1.md` | Plan feedback 1 | `1d41fcda9179` |
