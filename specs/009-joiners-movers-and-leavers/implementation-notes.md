# Implementation notes — F-009 Joiners, movers and leavers

**Status**: in progress (implement stage, after G4). Labels: **Observed** (run and seen in this session),
**Inferred** (reasoned), **Assumption**, **Proposal**.

## How to read this change

One paragraph per user story, filled in as its tasks finish. Read the foundation first: it is the one seam every story
relies on.

- **Foundation (Phase 2, done).** Start at `services/bff/src/auth/auth-decision.ts`, step 5a. After the token is
  verified and the scope and guest checks pass, `confirmMembership` (`directory-access/confirm-membership.ts`, pure)
  compares the token with the membership record and the hub clock. Too old or never read → 503; disabled → 401; a
  group the directory added after the token was issued → 401 with `token_predates_change`; otherwise the token's groups
  are replaced by the groups both hold, so every later step and route sees the directory's answer. The record comes
  from `directory-access/directory-pickup.ts`, which reads every pick-up group through CON-01 (all or nothing) on a
  schedule. `start-backend.ts` wires it: the caller hands in CON-01's two reads (the backend never imports the
  connector) and F-008's outbox; the start waits for the first read. `server.ts` turns each refusal into one F-004 log
  line and the contract's problem (`api/problem.ts`). Then read the CON-01 reads (`connectors/entra-directory/`) and
  the identity mock's change route (`mocks/identity/`). The tests that tell the story:
  `tests/unit/auth-decision-membership.test.ts`, `tests/integration/f009-fail-closed.test.ts`,
  `tests/contract/f009-bff-access-change.test.ts`.
- **Story 1, leaver (partly done).** The web app's 503 words: `sign-in-messages.ts` and the shell's
  `HubUnavailable` (`shell-messages.ts` `accessUnconfirmed`). The job-control relay (T032, T034) is not built yet.
- **Story 2, joiner (code done).** `apps/web/src/shared/api/bff-client.ts`: one forced token refresh and one retry
  on `token_predates_change`, decided by the header only. The pack-user tests (T026) wait for the identity seed review.
- **Story 3, mover**: not started (T039 to T041).
- **Story 4, role, acting role and clearance; events and health**: the events and health code exists (T021 to T024)
  and the start already builds it on the outbox and runs the health timer apart from the pick-up; T042 to T044 are
  not done.
- **Story 5, simulation**: the identity mock's change route and engine intake are done (T011 to T014); T045 to T049
  are not.
- **Story 6, support elevation (rule only).** `directory-access/support-access.ts` (`supportAccessFor`) is built
  and unit-tested; it is not yet called from the records path or the documents gateway (T055).

## Plan documents updated

Documents approved with the plan that the approved tasks told the implementer to change. The gate check reports G3
as STALE for them; a person re-approves them at the code gate (G5).

| File | Task | What changed |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/data-model.md` | T002 | §1: re-enabled user with no group (401 until restart, then 403; both refuse) and a failed `getUserAccount` (run fails, old record kept, late event covers it) (carry-in 4). §11: identity forwarded from `tokenFor`, never the backend's bearer unchanged; F-012 audience not widened (carry-in 1). §11 moved to the end so sections run in order (carry-in 3) |
| `specs/009-joiners-movers-and-leavers/contracts/directory-access-port.md` | T002 | §7a: `JobControlRelayDeps.tokenFor(caller)` added; doc comment says the identity comes from it (carry-in 1) |
| `specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml` | T003 | `relayGetRun` and `relaySendBackHeldAsideItem` gain a 400 (`BadRequest` response, problem body) (carry-in 2) |

## Out of scope or carried

**Source**: `spec.md` "Scope coverage" and Assumptions; tasks.md "Coverage".

| ID | Reason | Carrying feature |
|---|---|---|
| FS-DQ-03 | Stale flags for a person marked Moved or Left are not an access change; Q3 decided A (records stay unchanged), P-01 proposes the rest | F-031 |
| NFR-SEC-A08 | Recertification is a client process (F-004 Q6) | F-036 (noted) |
| FS-R2-18 | Handover brief on a leaver (IT-60) is Release 2 | Release 2 (not in this build) |
| NFR-SEC-A13 | Licence flag only: no licensed identity governance feature is relied on (FS O22 open with the client); see `cost-model.md` | Client decision (FS O22) |
| FS-ACC-05 | The access model itself (roles, scopes, clearance) is F-006's; F-009 consumes it unchanged and feeds it confirmed groups (A-01) | F-006 |

## Precondition (T001, DEC-F009-06)

**Observed** 2026-12-04 on `sdd/F-009` before any F-009 change:

- Merge commits on the branch: `dc7845d Merge F-006: Access model`; `915bc11 Merge F-007: Document store connector`
  (reached through `0a0c826`/`ec3d743` and the base-branch merge `5c6dedd`).
- Present: `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/documents/documents-gateway.ts`,
  `packages/access-model/`, `services/background/src/adapters/access-decision-source.ts`,
  `tests/security/ring-fencing-surfaces.ts`, `tests/security/access-ring-fencing-pack.test.ts`.
- F-007's documents seed configuration: `data/synthetic/documents-seed.ts` (the `ADDED_DOCUMENTS` list; there is no
  separate JSON configuration file). The F-007 documents gateway file is `services/bff/src/documents/documents-gateway.ts`.
- `npm ci` then `npm run build` → "foundation: all placeholders build-accepted". `npm test` → 516 test files passed,
  4380 tests passed, 19 skipped, 4 todo (duration 164.7 s).

Result: the precondition holds, so implementation continues.

## Decisions taken by default

- **ASSUMPTION (T006, profile version):** `directoryPickup` and `jobControl` are optional properties that the schema
  does not tie to `schemaVersion` 1.3.0. The contract says "optional in the schema so earlier profiles still validate"
  and lists no version rule among the loader rules. So the version enum gains `1.3.0`, the repair-group rule accepts
  `1.2.0` or `1.3.0`, and the shared fixtures keep their 1.1.0 version (F-010's and F-006's tests pin it) while
  carrying both blocks. Option not taken: making the blocks require 1.3.0, which would make every fixture 1.3.0 and
  break F-006's `raiseToRepairProfile` (1.2.0) and F-010's version tests. The rejected option is the stricter one,
  but tying the blocks to a version adds no access safety: the backend refuses to start without `directoryPickup`
  whatever the version says.
- **ASSUMPTION (T005/T006, support group):** the profile loader reads F-008's `supportGroupId` through a new
  `ProfileLoadOptions.supportGroupId` (passed by `startBackend` from its own option), because the support group
  lives in F-008's security settings file, not in the profile. With no support group given, the Q7 rule has
  nothing to compare and passes; CON-01's `refusedGroupIds` (T018) is the second line.
- **ASSUMPTION (T006, fixtures):** the fixture `groupIds` are the 13 `hubGroupIds` plus F-006's 8 team groups
  (`DIR-GROUP-013` to `DIR-GROUP-020` of `sys-001`), so scope and clearance groups can be confirmed. "SIM Others"
  (`DIR-GROUP-012`) grants nothing and is not read. `web-mode-sandbox.json` gets the same loopback
  `jobControl.baseUrl` as the simulated fixture, because F-010's test requires it to differ from the simulated
  fixture only in its mode; it is a web-only fixture that the backend loader already refuses (loopback issuer).

- **ASSUMPTION (T009, review id):** `GEN-009` is already taken in the generation log by F-004's approved 2.4.0
  directory generation. The change records therefore use review id `GEN-009-R1` (allowed by the contract pattern
  `^GEN-009(-R\d+)?$`), logged under a separate `changeRecordGenerations` list in the same log, so the directory's own
  numbering is unchanged. Review record path: `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R1.yaml`
  (a person writes it). Two unreviewed drafts made during this run (R1, R2, both pending, never committed) were
  removed from the log so the committed generation is the first, R1.
- **ASSUMPTION (T010, FR-020 item 1):** "records whose responsible person is a leaver or mover" is met by picking
  the people who already own records in `sys-006` as the leaver and mover subjects (CHG-SIM-004, -005, -006, -007,
  -013), not by adding records. The pick is by persona and clearance, never by name. Fewer generated changes; the
  same evidence.
- **ASSUMPTION (T009, mover):** a mover swaps both the team group and the owning group, at the same clearance level.
- **ASSUMPTION (T009, clearance loss):** `clearance_loss` steps down one level (restricted → sensitive), rather than
  removing all clearance, so the change is a loss and not a leave.
- **ASSUMPTION (T009, paired leaver):** the `leaver_disabled` paired with `joiner_reenabled` (CHG-SIM-013/-014) also
  removes every group, so the re-enabled joiner is the "re-enabled with no group" case of data-model §1 (CONF-09).
- **ASSUMPTION (T008, elevation support roles):** the four elevation entries use F-009's own support-role settings
  (`f009-support-network`, `f009-support-retail-facing-general`), because F-008's simulation settings use
  placeholder scopes.
- **ASSUMPTION (T008, answer-key clearance):** "expected clearance" lists every level up to the highest held.
- **ASSUMPTION (T007, seeds folder):** the plan puts `sys-001-changes.json` in `data/synthetic/seeds/` (plan.md,
  data-model §2), beside the 24 mock seeds. It is not a mock seed. The readers that mean "one seed per mock" now use
  `data/synthetic/seed-files.ts` (`sys-NNN.json` only). The readers that scan every file for safety (answer-key
  isolation, ring-fencing, shell answer key, package boundary) still read it, which is stricter.

- **ASSUMPTION (T013, faults on the change route):** a run's fault mode does not block `applyDirectoryChange`, as
  it does not block the status page. Both are test control: a test sets `down` for CON-01's reads and must still be
  able to change the directory. The credential check runs first on every call.
- **ASSUMPTION (T013, member read with no `$select`):** it still returns `id` and `displayName` as in 1.0.0;
  `accountEnabled` is returned only when asked for, so F-004's callers see no change.

- **ASSUMPTION (T014, reply shape):** the contract's `x-engine-intake` describes a 202 body
  `{changeId, applied: [...]}` and a 422 `urn:srih:mock:no_planned_change`, but also says F-043's schema is unchanged
  (ADR-005). F-043's intake registry replies only `{requestIdentifier, outcome}` (202) or
  `{category: event_refused, reason}` (422). The F-043 shape wins (higher, approved and merged). The change id and
  each applied step go to the identity run's request log (`identity.change` → `played:CHG-SIM-…`,
  `applyDirectoryChange` → `applied` / `already_in_effect`), and a refusal's reason (`no-planned-change`,
  `change-records-refused`) reaches the run report through `outcomeOfReply`.
- **ASSUMPTION (T014, review):** the intake reads the change records on each step. A file the review check refuses
  refuses every step (`change-records-refused`) but never stops the identity mock from starting.
- **ASSUMPTION (T014, `target-map.ts`):** no change was needed. F-043 already routes `identity.change` to SYS-001
  (`event-catalogue.ts` `targetFor`) and `seedForSystem("SYS-001")` gives `sys-001`. Registering is done by the
  identity mock on its run manager's intake registry, as the F-043 registry expects.

- **ASSUMPTION (T016, timing):** times are scaled so the suite stays fast, keeping the ratios: `slow` 0.3 s against a
  0.6 s call time limit (10 s against 20 s), Retry-After 1 s (30 s); `retryLimit` stays 3, so "1 + 3 requests" is
  counted exactly. The 429-on-the-first-request-only case answers the first read in the test's HTTP client, because
  the mock's `throttled` mode answers 429 every time.
- **ASSUMPTION (T018, refused groups):** `refusedGroupIds` is an optional field of CON-01's settings (port §1 calls
  them `DirectoryConnectorSettings`; the code's type is `DirectorySettings`). It is not a profile field: the backend
  sets it from F-008's support group. The refusal also applies to F-004's `listGroupMembers`, which is stricter. Ids
  are compared without regard to case.
- **ASSUMPTION (T018, bad id):** `getUserAccount` with something that is not a directory object id is refused as
  `bad_data` before any request: the id goes into the path, and F-002 has no "bad input" category.
- **ASSUMPTION (T018, mock operation name):** the identity mock logs the member read as `listGroupMembers` (the same
  route as F-004's); the contract calls the account form `listGroupMemberAccounts`. The tests count the route's name.

- **ASSUMPTION (T031, decision signature):** `decideAuthOutcome` and `decideAuthOutcomeWithCaller` take one required
  `membership: MembershipSource` (`record`, `clock`, `maxAgeMinutes`) rather than separate `membership` and `clock`
  arguments: the record and the clock always travel together, and required means no caller can leave the directory out.
- **ASSUMPTION (T031, F-006 access log):** a membership refusal is written once, to F-004's log, and not also to F-006's
  access log (`logRefusal`). T031 says "nothing else". Every other refusal of a verified token is access-logged as before.
- **ASSUMPTION (T031, startBackend):** the caller hands in CON-01's two reads (`pickupDirectory`) and an outbox
  (`securityEvents`), because no backend file may import the connector (F-004 rule). `startBackend` returns
  `{server, directoryPickup}` and starts the pick-up and its health timer only once the server listens; closing the
  server stops both. The local start builds CON-01 in `scripts/simulated-pickup-directory.ts` with the pick-up's own
  time limit and retry limit, and queues events in an in-process outbox, as F-006's local start already does.
- **ASSUMPTION (T031, local support group):** the local start does not load F-008's security settings, so it passes no
  support group and `refusedGroupIds` is empty there. The profile loader and CON-01 both refuse the support group when
  one is given; a hosted start must pass it. Fail closed would be to refuse to start without it; that was not chosen
  because no local profile names one and the local pick-up groups do not contain one (`tests/security/f009-support-group-not-read.test.ts`).
- **ASSUMPTION (T031, older tests):** the tests written before F-009 that build the backend or call the decision use
  `tests/support/agreeing-membership.ts`, a record that agrees with every token, so they check what they always checked.
  F-009's own tests never use it. `startBackend` tests use `tests/support/pickup-with-no-directory.ts` (directory down).

- **ASSUMPTION (T033, path):** `packages/access-model` keeps its files at the package root (there is no `src/`), so the
  constant is in `packages/access-model/job-action-target.ts`, exported from the package index, rather than the
  `packages/access-model/src/job-action-target.ts` the task names. Value unchanged.
- **ASSUMPTION (T036, which strings):** T036 names `refused-message.ts`, but that file holds only the "needs a role"
  page text and no 503 text. The shell's 503 page is `HubUnavailable`, whose words are in `shell-messages.ts`. So the
  new words are one string in `sign-in-messages.ts` (situation `identity_unavailable`) and one new entry
  `accessUnconfirmed` in `shell-messages.ts`; `HubUnavailable` shows it when the shell session's last call was a 503
  `identity_unavailable`. A backend that gives no answer keeps F-010's hub-unavailable words. `refused-message.ts` is
  unchanged. The sign-in service being down (`down`) keeps F-004's words.
- **ASSUMPTION (T038, scope of the retry):** the web app's only backend call today is `GET /api/me`
  (`bff-client.ts`), so that is where the one retry is. The decision is the header value only; the body is never read
  for it. `onRefused` (clear the cache) runs only when the final reply is a 401, so the forced refresh is not undone.

- **ASSUMPTION (T025 to T028, records path):** the backend has no records list, search or read route yet (F-006 built
  `AccessControlledRecords`, which later routes use). So "0 records on list, search and direct link" is checked by
  calling the backend's own `decideAuthOutcome` with the same membership source the server uses, then F-006's records
  path on the groups it confirmed (`tests/support/f009-change-world.ts`). `/api/me` and `/api/v1/me/access` are asked
  over HTTPS. The directory is a scripted copy of CON-01's two reads, started from the change records' `before` states.
- **ASSUMPTION (T025, T026, identity mock parts):** the CONF-02 new sign-in (50057) and the JNR-02 engine-intake sign-in
  need the real identity seed, which the mock refuses until GEN-010's review is recorded. They are written with
  `skipIf(!identitySeedIsReviewed())`, as F-004's real-seed tests are; the access part of each runs now.
- **ASSUMPTION (T028, the action):** the approver role's one approve right is on a Position Version (F-006
  `role-rights.ts`), so ROLE-01/02 approve a Position Version in review submitted by someone else.
- **ASSUMPTION (T028, clearance loss):** the pack's `clearance_loss` adds the sensitive group as it removes the restricted
  one, so the old token is refused (`token_predates_change`) and reaches nothing; a new token reaches no restricted record.

- **ASSUMPTION (T034, services):** the relay's needs come in as `BackendOptions.jobControl` (`JobControlServices`:
  `mayTakeJobAction`, `tokenFor`, optional `send` and `log`); the base address comes from the profile. Routes that the
  profile names but with no services given answer the contract's 503 `dependency-unavailable` and send nothing (fail
  closed). `createJobActionDecision(settingsStore)` asks F-006's job-action decision exactly as the background door does.
- **ASSUMPTION (T034, time limit):** "time limit as F-004's backend calls": the profile has no backend call limit, so
  the relay uses F-004's `identity.keyFetchTimeLimitSeconds`, the time limit of the backend's one outbound call.
- **ASSUMPTION (T034, path values):** a path value is decoded (a client may send `:` as `%3A`), then checked against the
  contract's pattern, which allows no `/`, `%` or space; only the checked value is put in the F-012 path.
- **ASSUMPTION (T034, refusal log):** a relay refusal writes the F-004 `sign_in.succeeded` line (the token was good) and
  one relay line `job-control.refused` (operation, 403, request id only, P-06), as F-006's routes do for their own 403s.
- **ASSUMPTION (T041, a second field):** F-007's `GatewayUser.groups` is the token's `groups` claim, which DS-10 compares
  with SharePoint folder groups. Confirmed groups hold pick-up groups only, so putting them in `groups` would break
  DS-10. The gateway therefore gains a required `confirmedGroups` field for the folder check; a caller that gives none
  gets nothing (required in the type, and empty groups give no role). F-024, which adds the document routes, passes
  the backend decision's confirmed groups there. This is an addition to an internal BFF interface of F-007, not a
  public API.
- **ASSUMPTION (T041, documents by reference):** research R-10 says "before any CON-05 call", but a document named by
  reference (`readDocumentDetails`, `downloadDocument`) has no folder until CON-05's details are read. So the details
  are read first, the folder is checked, and neither the details nor any content are returned (and no download is
  asked) when the user may not see it: the reply is `not_found`, as for a missing document. Folder calls
  (`listDocuments`, `previewAudience`, `storeDocument`, `moveDocument`, and `listFolders` for a scope the user does not
  hold) make no CON-05 call when refused.
- **ASSUMPTION (T040, where):** the mover case uses the change world's records (F-006's own access world, as T027) and
  F-007's real gateway, not the records mock: the records mock's scope codes and seeded users are F-005's, and the
  pack's movers are checked there by T027's answer-key comparison. The access world's store gains an opt-in
  `changeFeedReturnsAll` (off by default, so earlier suites are unchanged) so the change-feed surface is not vacuous.
  Documents are checked as an extra surface: F-007 did not add them to `ring-fencing-surfaces.ts`, and that list is
  F-006's to change (LATER_SURFACES_RULE).
- **CONTRACT GAP (T032, for a change request; not changed here):** `bff-job-control-relay.openapi.yaml` lists the
  backend's own 400 (`BadRequest`) only on `relayGetRun` and `relaySendBackHeldAsideItem` (carry-in 2).
  `relayStartJobNow`, `relayListRuns`, `relayListHeldAsideItems` and `relayDiscardHeldAsideItem` list 400 only as F-012's
  relayed Problem, and `relayListJobs` and `relayReadHeldAsideContent` list no 400, although `BadRequest`'s description
  covers a backend 400 on any relay route. The backend answers its own 400 there (as `BadRequest` describes; fail
  closed). `tests/contract/bff-job-control-relay.test.ts` names the six operations in `BACKEND_400_NOT_DECLARED`
  and checks their 400 against the backend Problem. **PROPOSAL:** add `"400": {$ref: "#/components/responses/BadRequest"}`
  to those six operations (BadRequest already allows F-012's Problem too).
- **ASSUMPTION (T043, case a):** "identity mock `down`" is played as the scripted directory answering `unavailable`,
  the category CON-01 returns for the mock's `down` fault (proved by T016). The health check sees only the category,
  so the real mock adds nothing here; it also keeps the 60-minute timeline free of CON-01's retry waits.
- **ASSUMPTION (T043, HLT-03):** "0 F-012 support alerts" is shown two ways: no pick-up file (or `start-backend.ts`)
  refers to F-012's background service or its support alerts, and during an outage the monitoring mock's only alert
  is `flow_failure`. F-012's support alerts go through its own outbox and CON-13, which the pick-up never reaches.
- **ASSUMPTION (T044, shape):** `startBackend` returns `pickupHealth` as the health timer (`checkNow`, `start`,
  `stop`) plus `snapshot`. `checkNow` is what the job trigger `directory-pickup-health` calls (T047).
- **ASSUMPTION (T045, T047, hub clock in the local landscape):** R-08 says the hub clock is "the run's
  SimulatedClock", but the engine sets clocks only on the mock runs it made, and a scenario of `tick` steps makes
  none. So F-043's job registry now hands each trigger the tick step's simulated time (an optional argument; every
  existing trigger ignores it, and F-043's 10 engine suites pass unchanged, **Observed**). The local hub clock
  (`scripts/local-hub-clock.ts`) is the real clock until the first hub tick, then moves to each tick's time and runs
  on in real time; it never goes back. A sign-in token from the identity mock carries the mock run's time, so in
  the local landscape a token's `iat` and the hub clock may differ; the hour is proved on the hub clock (T025 to T028).
- **ASSUMPTION (T047, relay and background service):** F-012's mock-token verifier lives in one process, so
  `start:local` now starts the background service in its own process (`startBackgroundSimulated` takes the verifier)
  and the relay's `tokenFor` mints with the same verifier. If the background service cannot start, the line
  `part=background-service result=failure` is written and the relay answers 503 (fail closed). `start:local` now
  imports two test stand-ins (the mock-token verifier and the seeded settings), as `start-background-simulated.ts`
  already did; neither is under `services/`.
- **ASSUMPTION (T047, F-008 jobs):** `security-event-dispatch` and `elevation-reconcile` run F-008's own jobs,
  unchanged, against one seedless run each on the simulation's monitoring and privileged access mocks, with the
  pack's elevation groups (`data/synthetic/inputs/sys-012-requests.json` `groupSetup`). The mock runs' credentials
  are on real time, so a local landscape left running past their lifetime needs a restart.
- **ASSUMPTION (T053, bridge):** the PAM mock tells its listener the tool's `user` as the directory object id; the
  bridge (`scripts/pam-identity-bridge.ts`) applies it to the identity mock's `default` run, the directory the
  pick-up reads, and logs `applyDirectoryChange` with the outcome (`refused:unknown_user` when the id is not a
  directory user). The PAM mock's "sends nothing to any other mock" rule (D-Q11) still holds for the mock itself: it
  calls a function it was given, and only the local landscape gives one (F-008's boundary suite passes, **Observed**).
- **ASSUMPTION (T053, intake):** F-043's `pam.request` step carries no role, so a request an engine step makes is
  held under the role `engine-played-request`. Its tool id comes from the step's request id (the same idempotency
  rule as over HTTP), so an `approve` or `refuse` step finds it through `references.request`.

## Existing tests changed (T007 to T018)

No assertion was weakened. Each change keeps the test's meaning, "one seed per mock" or "the pack's version", for the
new pack.

| File | Change | Why |
|---|---|---|
| `tests/unit/all-seeds-pack-version.test.ts` | the expected version is 2.5.0 (was 2.4.0); title names F-009 | plan.md: F-009 raises the pack to 2.5.0 |
| `tests/unit/generator-access-pack.test.ts` | `NEW_PACK_VERSION` 2.5.0; seed list is the mock seeds | as above; the 24-seed count stays |
| `tests/contract/connector-seed-contract.test.ts`, `tests/integration/connector-seed-fault.test.ts`, `tests/integration/mock-seed-loader.test.ts`, `tests/integration/records-seed-version.test.ts`, `tests/unit/flows-seed-reconcile.test.ts`, `tests/unit/f008-pack.test.ts`, `tests/integration/local-start-simulation.test.ts` | the seed list is `mockSeedFileNames(...)` | the change records are not a target's seed |
| `tests/contract/identity-mock-contract.test.ts` (F-004) | the status test checks the unchanged part against the 1.0.0 schema, then mock version 1.1.0, two `cannotProve` lines, and no joiner/mover/leaver line in `leftOut` (it asserted that line was present) | F-009 FR-016 and ADR-005 change exactly these; the old assertion is the 1.0.0 behaviour F-009 replaces |
| `tests/unit/auth-decision.test.ts` (F-004), `tests/unit/access-auth-caller.test.ts` (F-006), `tests/unit/f010-no-hub-role-decision.test.ts` (F-010) | pass `agreeingMembership()` as the new required fourth argument | T031 makes membership required; assertions unchanged |
| `tests/helpers/backend-harness.ts` | optional `membership`, defaulting to `agreeingMembership()` | as above |
| `tests/integration/placeholder.test.ts` (F-001), `tests/unit/environment-profile.test.ts` (TS-F009-HLT-04 case) | pass `pickupWithNoDirectory()`; the first reads `server` from the returned object | `startBackend` needs the pick-up's reads and returns `{server, directoryPickup}` |
| `tests/integration/local-start.test.ts` (F-004), `tests/integration/access-started-backend.test.ts` (F-006) | the test identity seed also holds every group of the profile's `directoryPickup.groupIds`, with no member (`writeMiniIdentitySeed({withPickupGroups: true})`, `pickupGroupRecords`) | the started backend's pick-up reads every listed group and fails the whole read on one it cannot find (all or nothing). Assertions unchanged |
| `tests/integration/local-smoke-start.test.ts` (NFR-001) | the "24 seeds" count uses `mockSeedFileNames` | as the other seven tests: the change records are not a mock's seed |
| `tests/unit/sign-in-messages.test.ts` (F-004) | `identity_unavailable` expects "We can't confirm your access right now. Try again in a few minutes." | CR-F009-01 (product owner) replaces exactly this text |
| `tests/e2e/shell-faults.spec.ts` (F-010) | a backend 503 `identity_unavailable` expects the CR-F009-01 words, at opening and after sign-in; "no answer" keeps F-010's words | as above. **Not run** here: e2e needs the reviewed identity seed |
| `tests/helpers/record-store-stand-in.ts` (F-007) | `listRecords` of the setting table lists the seeded settings rows; new `groupsClearedForEveryFolder()` | T041: the gateway reads the access settings as the user to check each folder |
| `tests/integration/documents-gateway.test.ts`, `documents-gateway-move.test.ts`, `document-store-audit.test.ts`, `document-store-diagnostics.test.ts`, `document-store-request-id.test.ts` (F-007) | each gateway user also passes `confirmedGroups: groupsClearedForEveryFolder()` | T041 makes `confirmedGroups` required; these tests check request ids, audit, moves and logs, not access, so their user may open every folder. Assertions unchanged |
| `tests/support/access-world.ts` (F-006) | opt-in `changeFeedReturnsAll` on the in-memory store | T040; off by default |
| `tests/security/access-ring-fencing-pack.test.ts` (F-006) | appended the TS-F009-RFP-01 mover case | T040 names this file |
| `specs/006-access-model/contracts/access-answer-key.schema.json` | `packVersion` const 2.5.0 (was 2.4.0) | the same precedent as F-007 (2.3.0 → 2.4.0, F-006 pr feedback 1 item 1). F-006's approved contract: a person re-approves it at G5 |

Product code that listed the seeds folder also uses `mockSeedFileNames`: `data/synthetic/validate-pack.ts`,
`data/synthetic/reconcile-local-pack.ts`, `scripts/start-local.ts`. `services/bff/src/directory-access/directory-pickup.ts`
now declares `DirectoryMemberAccount` itself: F-004's rule (`tests/unit/con-01-identity.test.ts`) says no backend file
imports `connectors/entra-directory`. `ChangeRecordGenerationEntry` moved to `generate-directory.ts` to break an import
cycle that dependency-cruiser found (`tests/security/mock-boundary.test.ts`).

## Waiting for a person

- **Identity seed review GEN-010.** Pack 2.5.0 rewrote `sys-001.json`, and only its version changed: the config hash
  is the same as GEN-009's. That makes it generation GEN-010, which is pending review. Until a person writes
  `governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml`, the shared loader refuses the identity
  seed (F-004 FR-033). The tests that skip until review (`identitySeedIsReviewed`) skip; the tests that start every
  seed (`records-seed-version` "starts a run from each seed") and the local start fail on that refusal. **Observed.**
  This is not weakened or skipped here: the review is the control.
- **Change-records review GEN-009-R1** (as above).
- **Blocked (G03 change request): T046 and T048, and T052's use of T048's elevation files.** Status: **Blocked**.
  The pack's scenario files cannot be played through F-043's engine as the tasks describe, for three reasons, two
  of them F-043 interfaces this feature may not change on its own:
  1. *F-043 cast.* The validator refuses a step whose `user` is not in `data/synthetic/generated/simulation/simulation-cast.json`
     (`unknown-person`). The cast holds 9 people, none of them the pack's change users (for example the joiner of
     CHG-SIM-003) or the seeded UST support administrators the elevations name. **Observed** (cast read; 0 matches).
  2. *F-043 event catalogue.* `identity.change` has only `joiner`, `mover` and `leaver`. FR-019 items 6 to 8 (acting
     role, scope removal, clearance gain and loss) have `engineAction: none` in the change records, so no engine step
     can play them, and the identity intake must not make one up (threat T-17). T046 asks that the runs together cover
     every change kind.
  3. *GEN-010 review.* The engine makes a `sys-001` run for an `identity.change` step; the shared seed loader refuses
     it until the GEN-010 review is recorded (above).
  **Options for a person:** (a) F-043 adds the pack's change users and support administrators to its generated cast,
  and an `identity.change` action that plays a planned record by `changeId` (an F-043 contract change); (b) SC-009's
  engine run covers items 2 to 5 and 9 only, and items 6 to 8 stay proved by T027 and T028 through the identity
  mock's change route (a spec change to SC-009 and FR-017). **Recommended: (a)**, because it keeps SC-009 as approved.
  Nothing was generated or written for T048 meanwhile: a scenario file the validator refuses would only fail later.
  T045 and T047 (the on-demand triggers and the landscape wiring the files need) are built and tested.

## First failing runs (P10 evidence)

Each "Write failing test" task: the command and the failure seen before the code was written.

| Task | Command | Failure seen |
|---|---|---|
| T005 | `npm test -- tests/unit/environment-profile.test.ts` | 11 of 12 new TS-F009-HLT-04 cases failed: `expected undefined to match object { everyMinutes: 15, … }` (no `directoryPickup`); jobControl cases "expected 'The environment profile has a setting…' to match /jobControl\.baseUrl/" (schema did not know the property); `startBackend` resolved instead of refusing. The 12th ("a profile with no directoryPickup still parses") is a guard that passed from the start |
| T007 | `npm test -- tests/unit/f009-pack.test.ts` | **Observed**: the file failed to load with "Cannot find module '../../data/synthetic/directory/generate-directory-changes'" (no generator yet). After T008–T009, GEN-04 failed **Observed** ("CHG-SIM-007 leaver_disabled: expected 0 to be greater than or equal to 1"), which led to the T010 subject picks |
| T011 | `npm test` (full run, 11:14) | **Observed**: 11 of 12 cases in `tests/integration/identity-mock-changes.test.ts` failed (no `accountEnabled` in `$select`, no `/users/{id}` route, no change route, status 1.0.0). The 12th, the sandbox backend refusing a mock token, is F-004 behaviour and passed from the start. While building T013 the test's own `reset("default")` call was found to lack the persona argument (it returned false and reset nothing); the test now passes the persona and asserts the reset returned true. Assertions unchanged |
| T012 | `npm test -- tests/integration/identity-engine-intake.test.ts` | **Observed**: 8 of 8 failed, `expected 501 to be 202` / `expected 501 to be 422` (no SYS-001 intake: "target not present") |
| T015, T016, T017 | `npm test -- tests/contract/con-01-member-accounts.test.ts tests/integration/con-01-request-id.test.ts tests/integration/con-01-member-accounts-faults.test.ts tests/security/f009-support-group-not-read.test.ts tests/security/f009-directory-permissions.test.ts tests/security/web-no-directory-call.test.ts tests/security/mock-boundary.test.ts` | **Observed**: 30 failed, `TypeError: connector.listGroupMemberAccounts is not a function` / `connector.getUserAccount is not a function`. Passed from the start, as guards: `web-no-directory-call` (3; the web app never had a directory call) and the new T-20 case in `mock-boundary` (no product file names the change route) |
| T029 (unit part) | `npm test -- tests/unit/auth-decision-membership.test.ts` | **Observed**: 7 of 10 failed, `expected { kind: 'allowed', … } to deeply equal { kind: 'refused', reason: 'membership_unconfirmed', status: 503 }` and the like (no step 5a yet). The 3 that passed are the order guards (guest and wrong audience refused before membership is asked) |
| T029 (integration part), T030 | — | **P10 gap, stated plainly.** `tests/integration/f009-fail-closed.test.ts`, `tests/contract/f009-bff-access-change.test.ts` and `tests/security/f009-record-not-exposed.test.ts` were written after the seam code of T031 was in place, so no failing run was seen. Their first runs failed only on test faults (request ids that were not UUID v4, so F-004 answered 400); after that fix they passed. **Observed.** A reviewer may ask for them to be checked against the pre-seam code |
| T035 (unit part) | `npm test -- apps/web/src/features/sign-in/access-refused.test.tsx` | **Observed**: 2 of 5 failed, `expected 'The sign-in service is not available …' to be 'We can't confirm your access right n…'` (sign-in) and `expected 'The hub is not available right now. N…'` (shell). The 3 that passed are the unchanged 401, 403 and "down" texts |
| T037 | `npm test -- apps/web/src/shared/api/bff-client.test.ts` | **Observed**: 3 of 4 failed (no retry: `expected 'not_signed_in'` path, one fetch). "Any other 401 is not retried" passed from the start, as a guard |
| T051 | `npm test -- tests/unit/support-access.test.ts` | **Observed**: the file failed to load, "Cannot find module '../../services/bff/src/directory-access/support-access'" |
| T025 to T028 | `npm test -- tests/integration/f009-leaver.test.ts tests/integration/f009-joiner.test.ts tests/integration/f009-mover.test.ts tests/integration/f009-roles.test.ts` | **P10 gap, with a check against no seam.** Written after T031, so they passed on first run. To show they test the seam, the world's membership was swapped for `agreeingMembership()` (the directory agrees with every token, as before F-009) and the four files run: **Observed** 13 of 15 failed (`expected 403 to be 401`, `/api/me: expected 200 to be 403`, `expected 200 to be 401`, `expected undefined to match object { status: 401 … }`, `expected { roles: ['approver', …] } to match object { roles: ['engager', …] }`). The 2 that passed are guards (JNR-03 non-hub group, MOV-04 records unchanged). The swap was reverted and all 15 pass |
| T032 | `npm test -- tests/contract/bff-job-control-relay.test.ts tests/integration/f009-job-control-relay.test.ts` | **Observed**: both files failed to load, "Cannot find module '../../services/bff/src/job-control/relay'" (no relay yet). After T034 the first runs failed on three things, each fixed in the code or the test and none weakened: a bodiless POST sent in chunks was refused as having a body (code fixed: empty is none); an item ref sent with `%3A` was refused (code fixed: decode, then check the pattern); F-012 rate-limits per bearer and the test's `tokenFor` minted a new token per call (test fixed: one identity per caller and groups, as an on-behalf-of token is kept) |
| T039 | `npm test -- tests/integration/f009-mover-documents.test.ts` | **Observed**: 2 of 3 failed, `expected [ 'item-network-general', …(5) ] to deeply equal [ 'item-network-general', …(2) ]` (the gateway gave all six documents, old scope included). The third (old token refused before the gateway, 0 CON-05 calls) passed from the start: the seam (T031) already refuses it |
| T040 | `npm test -- tests/security/access-ring-fencing-pack.test.ts -t TS-F009-RFP-01` | **Observed**: both mover cases failed only on documents, `expected { documents: [ …(9) ] } to deeply equal {}`; every record surface was already clean (seam). "Every surface has a mover check" passed from the start, as a guard |
| T019, T020, T021 | — | **P10 gap.** An earlier run wrote these tests and the T022 to T024 code and was stopped before it recorded the first failing run. The order is visible only in file times (tests 10:23 to 10:25, code 10:25 to 10:26), which is **Inferred**, not Observed. On resuming, one case (TS-F009-CONF-08 "no read has succeeded yet") failed **Observed** because the test passed `undefined` to a helper whose default filled in a read time, so it never built a never-read record. The test was corrected to build the record directly; the assertion is unchanged |
| T042 | `npm test -- tests/integration/f009-events.test.ts` | Passed at its first run: T031 had already given `startBackend` the outbox and built the events on it. To show the test can fail, the events passed to the pick-up in `start-backend.ts` were swapped for a no-op, run, and reverted: **Observed** `expected [] to deeply equal [ …(32) ]` |
| T045 | `npm test -- tests/integration/f009-on-demand.test.ts` | **Observed**: `Cannot find module '../../scripts/hub-job-triggers'` (no triggers, no local hub clock). The engine's optional time argument was added just before the test was written, so it has no failing run of its own; its effect is asserted by this test (the read runs at the step's time) |
| T050 | `npm test -- tests/integration/pam-identity-bridge.test.ts tests/security/f009-support-group-not-read.test.ts` | **Observed**: both files failed to load, `Cannot find module '../../scripts/pam-identity-bridge'`, before T053 |
| T043, T044 | `npm test -- tests/integration/f009-pickup-health.test.ts` | **Observed**: HLT-05 failed, `Cannot read properties of undefined (reading 'snapshot')` (no `pickupHealth` from `startBackend`); 6 passed. HLT-01, HLT-02, HLT-03 and PRF-01 passed at once because the health check (T023) and timer were built and unit-tested earlier (T021); what was new for T044 was the returned handle |

## Progress

- T001 — 2026-12-04 — `npm run build` ✔; `npm test` ✔ (516 files, 4380 tests) — Observed
- T004 — 2026-12-04 — document only; no test
- T002 — 2026-12-04 — documents only; checked by T032 and T034 (`tokenFor`)
- T003 — 2026-12-04 — contract only; checked by T032 (TS-F009-JOB-04)
- T005 — 2026-12-04 — `npm test -- tests/unit/environment-profile.test.ts` ✘ as expected (11 failed) — Observed
- T006 — 2026-12-04 — `npm test -- profile shell f010 web` ✔ (57 files, 695 tests); `npm run type-check` ✔; `npm run lint` ✔ — Observed
- T019 to T024 — 2026-12-04 — `npm test -- tests/unit/confirm-membership.test.ts tests/unit/diff-memberships.test.ts tests/unit/directory-pickup.test.ts tests/unit/access-change-events.test.ts tests/unit/pickup-health.test.ts` ✔ (5 files, 51 tests) after the CONF-08 test fix — Observed. First failing runs: P10 gap (see table)
- T007 to T010 — 2026-12-04 11:20 — `npm run generate` ✔; `npm run validate` ✔; `npm test -- tests/unit/f009-pack.test.ts` ✔ (18 tests); the 14 earlier test files that list the seeds folder or pin pack 2.4.0 ✔ (see "Existing tests changed") — Observed. `records-seed-version` "starts a run from each seed" fails until a person reviews identity generation GEN-010 (see "Waiting for a person")
- T011, T013 — 2026-12-04 11:25 — `npm test -- tests/integration/identity-mock-changes.test.ts` ✔ (12 tests); `npm test -- tests/integration/identity tests/unit/identity tests/contract/identity tests/integration/con-01 tests/unit/con-01 tests/security` ✔ (73 files, 476 tests, after the F-004 status test update) — Observed
- T012, T014 — 2026-12-04 11:35 — `npm test -- tests/integration/identity-engine-intake.test.ts` ✔ (8 tests); `npm run type-check` ✔ — Observed. `tests/helpers/identity-mock-harness.ts` now gives each test mock its own intake registry
- T015 to T018 — 2026-12-04 11:50 — the seven T015–T017 files plus `tests/integration/con-01-faults.test.ts`, `tests/contract/con-01-contract.test.ts`, `tests/unit/con-01*` ✔ (12 files, 68 tests); `npm run type-check` ✔; `npm run lint` ✔ — Observed. `tests/integration/con-01-request-id.test.ts` (F-004) gained the E05 check 5 cases; its two F-004 cases are unchanged
- T029, T030, T031 — 2026-12-04 11:45 — `npm test -- tests/unit/auth-decision-membership.test.ts tests/unit/auth-decision.test.ts tests/unit/access-auth-caller.test.ts tests/unit/f010-no-hub-role-decision.test.ts tests/integration/placeholder.test.ts tests/unit/environment-profile.test.ts` ✔ (6 files, 96 tests); `tests/integration/f009-fail-closed.test.ts` ✔ (5); `tests/contract/f009-bff-access-change.test.ts tests/security/f009-record-not-exposed.test.ts` ✔ (8); `tests/integration/local-start.test.ts tests/integration/access-started-backend.test.ts tests/unit/shell/use-shell-session.test.tsx` ✔ (33); `npm run type-check` ✔; `npm run lint` ✔ — Observed. T031 is ticked on T029 and T030; its acceptance against T025 to T028 waits for those tests (see Waiting for a person). `startBackend` now resolves after the first directory read; the two F-004/F-006 local-start tests give their test seed every pick-up group (`writeMiniIdentitySeed({withPickupGroups: true})`, `pickupGroupRecords`).
- T033 — 2026-12-04 12:00 — `npm test -- tests/unit/background-access-decision.test.ts tests/security/access-one-decision.test.ts tests/integration/nothing-leaves.test.ts` ✔ (3 files, 9 tests) — Observed. Its T032 part waits for T032
- T036 (and T035 unit part) — 2026-12-04 12:05 — `npm test -- apps/web/src/features/sign-in/access-refused.test.tsx tests/unit/sign-in-messages.test.ts tests/unit/shell tests/unit/bff-client.test.ts tests/unit/sign-in` ✔ — Observed. `tests/unit/shell/use-shell-session.test.tsx` failed once in two parallel runs on a 1-second wait (a different case each time, the first before any web change) and passed twice alone: a timing flake under load, not weakened. T035 stays open: its e2e part (`tests/e2e/f009-messages.spec.ts`, axe) is written and **not run** (needs the reviewed identity seed)
- T037, T038 — 2026-12-04 12:10 — `npm test -- apps/web/src/shared/api/bff-client.test.ts tests/unit/bff-client.test.ts apps/web/src/features/sign-in/access-refused.test.tsx` ✔ (21 tests); `npm run type-check` ✔; `npm run lint` ✔ — Observed
- T051, T054 — 2026-12-04 12:15 — `npm test -- tests/unit/support-access.test.ts` ✔ (5 tests); `npm run type-check` ✔ — Observed
- T025 to T028 — 2026-12-04 (continuation run) — `npm test -- tests/integration/f009-leaver.test.ts tests/integration/f009-joiner.test.ts tests/integration/f009-mover.test.ts tests/integration/f009-roles.test.ts` ✔ (15 passed, 2 skipped until the GEN-010 review); `npm run type-check` ✔; `npm run lint` ✔ — Observed. T031's acceptance against T025 to T028 is now met
- T032, T034 — 2026-12-04 (continuation run) — `npm test -- tests/contract/bff-job-control-relay.test.ts tests/integration/f009-job-control-relay.test.ts` ✔ (12); `npm test -- tests/contract tests/integration/f009 tests/integration/access tests/integration/placeholder.test.ts tests/integration/local-start.test.ts tests/security/f009 tests/unit/auth-decision` ✔ (74 files, 679 passed, 19 skipped); `npm run type-check` ✔; `npm run lint` ✔ — Observed
- T039 to T041 — 2026-12-04 (continuation run) — `npm test -- tests/integration/f009-mover-documents.test.ts tests/security/access-ring-fencing-pack.test.ts` and the five F-007 gateway suites ✔ (7 files, 29 tests); `npm run type-check` ✔; `npm run lint` ✔ — Observed
- Closing run — 2026-12-04 12:20 — `npm test` (full): 536 files, 4537 passed, 7 failed, 28 skipped, 4 todo — Observed. Fixed after it: `tests/security/foundation-scan.test.ts` flagged the fake token strings in my new `bff-client.test.ts` (renamed to plain labels; scan rule unchanged), and `tests/integration/local-smoke-start.test.ts` counted the seeds folder (now `mockSeedFileNames`, as the other seven tests); both pass on rerun — Observed. The 5 failures left all stop on 'The seed GEN-010 has no review record yet': `records-seed-version` 'starts a run from each seed', `records-offline` (runs that suite), `local-start-simulation` (2), `local-start-f008`. Not weakened: the review is the control. `npm run build` ✔, `npm run lint` ✔, `npm run type-check` ✔, `npm run validate` ✔, `check_residency.py` ✔ (0 region problems, 12 unrecorded locations, warnings only), `check_graph_scopes.py` ✔ (0 problems), `check_traceability.py --feature 009 --stage implement` ✘ (4 ids with no test yet: FS-DQ-03, FS-R2-18, NFR-DAT-09, SYN-PRN-02). Secret scan: not run (gitleaks is pipeline-only).
- T042 to T044 — 2026-12-04 12:35 — `npm test -- tests/integration/f009-pickup-health.test.ts tests/integration/f009-events.test.ts tests/integration/placeholder.test.ts tests/unit/environment-profile.test.ts` ✔ (4 files, 61 tests); `npm run type-check` ✔; `npm run lint` ✔ — Observed
- T045, T047 — 2026-12-04 13:05 — `npm test -- tests/integration/f009-on-demand.test.ts` ✔ (2); F-043 engine suites (10 files, 85 tests) ✔; `npm test -- tests/integration/local-start.test.ts tests/integration/access-started-backend.test.ts tests/integration/local-smoke-start.test.ts tests/integration/background` ✔ (16 files, 57 tests with T045); `tests/security/foundation-scan.test.ts` ✔ after rewording a comment in `tests/support/f009-relay-world.ts` that read as a secret assignment (rule unchanged); `npm run type-check` ✔; `npm run lint` ✔; `npm run validate` ✔ — Observed. T047's T046 part is blocked (see Waiting for a person)
- T046, T048 — 2026-12-04 13:05 — **Blocked**, not built: G03 change request recorded under Waiting for a person
- T049 — 2026-12-04 13:10 — document only (`specs/009-joiners-movers-and-leavers/handoff.md` §1); test: none (a person's sandbox run)
- T050, T053 — 2026-12-04 13:25 — `npm test -- tests/integration/pam-identity-bridge.test.ts tests/security/f009-support-group-not-read.test.ts` ✔ (7); F-008 PAM, elevation, engine-intake and boundary suites ✔ (12 files, 144 tests); `npm run type-check` ✔; `npm run lint` ✔ — Observed. T053's T046 part (elevation run reports) is blocked with T046
