# Implementation notes — F-009 Joiners, movers and leavers

**Status**: all 61 tasks ticked (implement stage, after G4; convergence round and PR feedback 1 and 2, 2026-12-04). Ready for the code gate (G5). Labels: **Observed** (run and seen in this session),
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
- **Story 1, leaver.** The web app's 503 words: `sign-in-messages.ts` and the shell's `HubUnavailable`
  (`shell-messages.ts` `accessUnconfirmed`). The job-control relay: `services/bff/src/job-control/relay.ts`, read in
  its three numbered parts (match, decide, forward); `server.ts` registers it only when the profile has `jobControl`.
  Tests: `tests/integration/f009-leaver.test.ts`, `f009-job-control-relay.test.ts`.
- **Story 2, joiner.** `apps/web/src/shared/api/bff-client.ts`: one forced token refresh and one retry on
  `token_predates_change`, decided by the header only. Test: `tests/integration/f009-joiner.test.ts`.
- **Story 3, mover.** The documents gateway (`services/bff/src/documents/documents-gateway.ts`) now takes the
  confirmed groups and checks each folder before any CON-05 call. Tests: `f009-mover.test.ts`,
  `f009-mover-documents.test.ts`.
- **Story 4, events and health.** `directory-access/access-change-events.ts` (one `permission.change` per change;
  `flow.failed` when late), `pickup-health.ts` (when the event is due) and `pickup-health-timer.ts` (its own one-minute
  timer). `start-backend.ts` wires them on F-008's outbox and returns `pickupHealth`. Tests: `f009-events.test.ts`,
  `f009-pickup-health.test.ts`.
- **Story 5, simulation.** Read `scripts/local-hub-clock.ts` (the hub clock follows the engine's ticks, never back),
  then `scripts/hub-job-triggers.ts` (`directory-pickup`, `directory-pickup-health`), then `scripts/start-local.ts`
  (`LocalHub`: one outbox, elevation store and clock shared by the backend and F-008's jobs) and
  `scripts/pam-identity-bridge.ts`. F-043's registry passes each trigger the tick's time (`mocks/scenario-engine/`).
  Tests: `f009-on-demand.test.ts`, `pam-identity-bridge.test.ts`. The pack's scenario files (T048, CR-F009-05): read
  `data/synthetic/directory/generate-change-scenarios.ts` (one `identity.change planned` step per run-time change
  record, a pick-up tick per day, one `pam.request` file per elevation kind), then `tests/support/f009-scenario-landscape.ts`
  and `tests/integration/f009-every-change-kind.test.ts` (T046: each run report is 100% actual = expected).
  `change-requests.md` gives the before and after of F-043's cast and event catalogue.
- **Story 6, support elevation.** `directory-access/support-access.ts`: `supportAccessFor` (the rule) and
  `applySupportAccess` (refused → no role; elevated → the role `support_admin` only, the elevation's scopes and
  levels, plus the `elevatedForSupport` mark; PR feedback 1 decision 1: a hub role the person also holds does not
  apply while elevated), called from `access/access-request.ts` and the documents gateway. The mark switches on F-006's one view-only
  grant (`packages/access-model/role-rights.ts`, `while-elevated`, CR-F009-04). Test: `f009-elevation.test.ts`. Its
  last block runs F-008's own elevation record, the privileged access mock and the SIEM mock.
- **Documents.** `docs/runbook-f009.md`, `docs/release-notes/f-009.md`, `handoff.md` (sandbox run and the hand-off
  list), the F-004 specification copies (T056) and the architecture section.

## Plan documents updated

Documents approved with the plan that the approved tasks told the implementer to change. The gate check reports G3
as STALE for them; a person re-approves them at the code gate (G5).

| File | Task | What changed |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/data-model.md` | T002 | §1: re-enabled user with no group (401 until restart, then 403; both refuse) and a failed `getUserAccount` (run fails, old record kept, late event covers it) (carry-in 4). §11: identity forwarded from `tokenFor`, never the backend's bearer unchanged; F-012 audience not widened (carry-in 1). §11 moved to the end so sections run in order (carry-in 3) |
| `specs/009-joiners-movers-and-leavers/contracts/directory-access-port.md` | T002 | §7a: `JobControlRelayDeps.tokenFor(caller)` added; doc comment says the identity comes from it (carry-in 1) |
| `specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml` | T003 | `relayGetRun` and `relaySendBackHeldAsideItem` gain a 400 (`BadRequest` response, problem body) (carry-in 2) |
| `docs/architecture/architecture.md` ("F-009 joiners, movers and leavers") | T056 | Checked against the code. Corrected: `scripts/start-local.ts` row (the relay's address is the profile's `jobControl.baseUrl`, a person's change to `environments/`; start-local builds the relay's services and starts the background service); sequence 2 replies (202 with request-log outcomes; 422 `event_refused` with reason `no-planned-change` or `change-records-refused`); an "as built" note under sequence 5 (refused = no role → 403 `not_allowed`; the elevated branch is open on G02; T046/T048 on G03). Sequences 1, 3, 4 and 6 match the code |
| `specs/004-sign-in-with-entra/connector-specification-con-01.md` (F-004) | T056 | Every row of `connector-specification-con-01-f009.md` copied into its section as an "Added by F-009" block with the delta as source (§3, §5, §6, §7, §9, §12) |
| `specs/004-sign-in-with-entra/mock-specification-identity.md` (F-004) | T056 | Every row of `mock-specification-identity-f009.md` copied as "Added by F-009" blocks (version 1.1.0; §2 operations; §3 seed and behaviour; §5 faults; §6 joiner/mover/leaver row struck through as removed, cannot-prove items, PAM D15 row). **Differs from the delta, as built:** the delta says the five fault modes also apply to the change route; the code treats `applyDirectoryChange` as test control (like the status page), so a fault set for CON-01's reads does not block it (`mocks/identity/identity-mock-server.ts`). The copied block states the code's behaviour. The F-008 PAM file (`specs/008-audit-labels-security-monitoring/mock-specifications.md`, "Leaves out") is not in T056's list and is not edited; listed in the hand-off (T060) |
| `specs/009-joiners-movers-and-leavers/contracts/identity-mock-directory-changes.openapi.yaml` | T048 (CR-F009-05) | `identity.change` action `planned` with `details.change` (`^CHG-SIM-[0-9]{3}$`); history refused `history-not-replayed`, any other mismatch `no-planned-change` |
| `specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json`, `simulation-cast.schema.json`, `mock-control-extensions.openapi.yaml` (F-043) | T048 (CR-F009-05, accepted by the F-043 owner) | Additive only: the step field `change`; the `planned` action; the cast's third address form and role `directory-change-user`. F-043's G3 goes stale for these; re-approved at the code gate |
| `specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml` | T061 (CR-F009-06, accepted in PR feedback 1 decision 3) | `relayListJobs`, `relayStartJobNow`, `relayListRuns`, `relayListHeldAsideItems`, `relayDiscardHeldAsideItem` and `relayReadHeldAsideContent` gain `"400": {$ref: "#/components/responses/BadRequest"}`; every relay operation now declares the backend's 400. Before and after in `change-requests.md` |
| `connectors/entra-directory/README.md` | T056 | Port line and the section "F-009: the two reads of the directory pick-up" (`listGroupMemberAccounts`, `getUserAccount`, `refusedGroupIds`) |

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
- **ASSUMPTION (T052, source):** the elevation cases read the pack's elevation items from the answer key
  (`ELV-SIM-001` to `-004`), the item ids the generated scenario files would carry; those files are blocked with
  T048. F-008's check is played by a window check built from each item's `expectedDuring` (F-008's suites prove
  `hasActiveElevation`). ELV-05's "one alert" half is F-008's rule on `adminRole=support_admin` (F-008 FR-013); this
  test checks the `record.read` detail only.
- **ASSUMPTION (T055, records path with no check):** `AccessControlledRecords` built without a support step (F-006's
  own suites) keeps F-006's decision unchanged; the backend always gives one (`startBackend`), and with no elevation
  store it answers "not active" (fail closed).

Convergence round (convergence feedback 1 item 4: "apply the recommended or most restrictive option, record it as
ASSUMPTION, keep going"):

- **ASSUMPTION (T048, history records):** FR-019 item 1 (CHG-SIM-001, -002, before T) is named in
  `every-change-kind.yaml`'s `trace` and not played as a step. The earlier draft played them and expected
  `target-refused`. F-043's `computeRunResult` counts any refused step as a failed run, so that report could never
  pass (**Observed**: `1 target-refused history-not-replayed`, `2 …`). The seed already holds their after-state, which
  TS-F009-GEN-01 checks. Option not taken: changing F-043's result rule, which is F-043's interface.
- **ASSUMPTION (T048, file place):** the scenario writer is its own module,
  `data/synthetic/directory/generate-change-scenarios.ts`, called by `generate-pack.ts` next to
  `generate-directory-changes.ts` (the file T048 names), so each file does one job. It runs from the same
  `npm run generate`.
- **ASSUMPTION (T046, sandbox dry run):** F-043 refuses `sandbox` mode in this build (FR-017,
  `environment-guard.ts`). So the sandbox half of T046 is (1) each file parses and validates unchanged and names no
  address, run id or mode of the local landscape, and (2) asking to play it in sandbox is refused before any step
  runs. A person runs the real sandbox play (T049, `handoff.md` §1).
- **ASSUMPTION (T046, privileged access roster):** F-043 has no step that sets the privileged access mock's groups
  or its `removal_fails` mode. The landscape sets them after the engine makes the run (first step), as F-008's local
  jobs do (T047). The group ids `sim-elevation-approvers` and `sim-ust-support` are test labels. The members are the
  cast's person ids, because the mock's contract refuses addresses (**Observed** 400 before the fix).
- **ASSUMPTION (T052, ELV-03 and ELV-05 with F-008's record):** whether the administrator is elevated comes from F-008's
  real `hasActiveElevation` on the elevation record that F-008's reconcile wrote from the privileged access mock.
  What the elevation opens comes from the answer key's scopes and levels, because F-008's fixture role opens a
  placeholder scope. The role-to-scope mapping is client settings, outside this feature.
- **Fix (CR-F009-05 path):** `systemIdForSeed` in `mocks/shared/run-manager.ts` now maps `seedless-sys-012` to
  `SYS-012`. Without it every engine `pam.request` was `target-not-present` (501, **Observed**). Its only caller is the
  engine-event intake of mock control. A new case in `f009-engine-seedless-run.test.ts` failed first (**Observed**
  `expected 'seedless-sys-012' to be 'SYS-012'`).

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
| `tests/e2e/global-setup.ts` (F-010 harness) | starts from `DEFAULT_LOCAL_PROFILE` (the profile `npm run start:local` uses) and changes only the rate limit; the convergence round's group filter is removed | Convergence round: F-009's all-or-nothing pick-up met two fixture groups that only F-004's small seed holds, so every e2e request got 503 (**Observed**: `shell-faults.spec.ts` 6 failed). PR feedback 1 decision 2: the default profile now holds the generated seed's groups, so the e2e-only workaround is gone. The 1,000-a-minute rate limit stays (one test address signs in a few hundred times). No spec assertion changed |
| `tests/integration/local-start.test.ts` (F-004) | new block "F-009 default local start on the generated seed" (2 cases); the F-004 block keeps passing its own profile and the small seed | PR feedback 1 decision 2. F-004's and F-006's started-backend tests already pass their own profile (`writeProfileForPort`, `simulatedProfileJson`) and the small seed, so their assertions did not change |
| `tests/integration/f009-elevation.test.ts` (this feature) | new block TS-F009-ELV-02 "a support administrator who also holds a hub role is view only while elevated" (records path and documents path) | PR feedback 1 decision 1 |
| `tests/contract/bff-job-control-relay.test.ts` (this feature) | `BACKEND_400_NOT_DECLARED` and the backend-Problem fallback removed; every backend 400 must be declared as `BadRequest` and validate against it | PR feedback 1 decision 3 (CR-F009-06) |
| `tests/integration/f009-elevation.test.ts` (this feature, T052) | the header no longer says the scenario files are blocked; ELV-01 starts from `elevation-never-approved.yaml`; a block added for ELV-03 (SIEM start and end) and ELV-05 (exactly 1 alert) | T052's own text; earlier cases unchanged |
| `tests/integration/bff-outbound-calls.test.ts` (F-004, T-11) | the exact list of backend files that can call out is the identity key reader **and** `services/bff/src/job-control/relay.ts`; a new case checks that the relay builds its one address from the profile's `jobControl.baseUrl` | Found by T057's full run (**Observed** `expected [ …(2) ] to deeply equal [ Array(1) ]`). The relay's call to F-012 is approved (DEC-F009-04 option (b), ADR-006, CR-F009-03). The rule stays exact (no pattern loosened) and still says "only addresses in the profile"; a reviewer should confirm |
| `specs/006-access-model/contracts/access-answer-key.schema.json` | `packVersion` const 2.5.0 (was 2.4.0) | the same precedent as F-007 (2.3.0 → 2.4.0, F-006 pr feedback 1 item 1). F-006's approved contract: a person re-approves it at G5 |

Product code that listed the seeds folder also uses `mockSeedFileNames`: `data/synthetic/validate-pack.ts`,
`data/synthetic/reconcile-local-pack.ts`, `scripts/start-local.ts`. `services/bff/src/directory-access/directory-pickup.ts`
now declares `DirectoryMemberAccount` itself: F-004's rule (`tests/unit/con-01-identity.test.ts`) says no backend file
imports `connectors/entra-directory`. `ChangeRecordGenerationEntry` moved to `generate-directory.ts` to break an import
cycle that dependency-cruiser found (`tests/security/mock-boundary.test.ts`).

## NFR verification (T057, D05)

**Source**: `nfr-verification-plan.md`. Run 2026-12-04 in this session.

| NFR | Check | Result |
|---|---|---|
| NFR-001 / NFR-SEC-A04 | CONF-02/03/04/08/09, JNR-01, MOV-01, ROLE-01..03, JOB-01..03 (simulated time); ELV-03 | **Observed** pass, except ELV-03's "record opens at minute 69" half, which fails on the G02 conflict (its "refused at the end" half is checked and holds). Sandbox IT-02..04: a person (handoff §1) |
| NFR-002 / NFR-UX-01, UX-09 | Changed 503 message; MSG-01 unit part | **Observed** pass (unit). The axe e2e part (`tests/e2e/f009-messages.spec.ts`) is **not run**: it needs the GEN-010 review (T035) |
| NFR-003 / NFR-SEC-D07 | Synthetic only; pack checks (GEN-01) | **Observed**: `npm run validate` ✔; `tests/unit/f009-pack.test.ts` ✔ |
| NFR-INT-09, NFR-INT-10 | TS-F009-OFF-01: `npm test -- --config vitest.offline.config.ts` (F-009 suites added) | **Observed**: 76 of 78 files pass with every non-loopback connection refused; the 2 failing files are the G02 elevation cases (4) and `records-seed-version` (GEN-010). No failure is a refused connection |
| NFR-INT-11 | Mocks are early warning only | Stated in the G5 pack and handoff §1; evidence is a person's sandbox run. Not provable here |
| Residency | `python3 governance/scripts/check_residency.py` | **Observed** ✔: 0 region problems, 12 unrecorded locations (warnings, unchanged by F-009) |

Note: `tests/integration/records-offline.test.ts` runs the whole offline config, so it now also runs the F-009 suites;
it fails while the GEN-010 review and the G02 decision are open.

## Security checks and threat model (T058, D04)

**Observed** 2026-12-04: `npm test -- tests/security` ✔ (57 files, 359 passed, 2 todo); `check_graph_scopes.py` ✔
(0 problems, no new scope). Secret scan: **not run** (gitleaks runs in the pipeline only, F-001); the foundation scan
(`tests/security/foundation-scan.test.ts`) passes. Every test named below passed in this session's runs (T057 full run
and the security run), except where the row says otherwise.

- [X] T-01 — CONF-02, CONF-03, CONF-08 (`confirm-membership`, `auth-decision-membership`, `f009-leaver`)
- [X] T-02 — MOV-01, MOV-02 (`f009-mover`, `f009-mover-documents`, `access-ring-fencing-pack` RFP-01)
- [X] T-03 — CONF-01, CONF-08 (`f009-fail-closed`, `confirm-membership`)
- [X] T-04 — CONF-07, HLT-04 (`confirm-membership`, `environment-profile`)
- [X] T-05 — `directory-pickup.test.ts` (`bad_data` case: record unchanged)
- [X] T-06 — CONF-05, MSG-02 (`confirm-membership`, `apps/web/src/shared/api/bff-client.test.ts`)
- [X] T-07 — CON-03 (`f009-support-group-not-read`, incl. the T050 approval case)
- [X] T-08 — CON-01 foreign next link (`con-01-member-accounts`)
- [X] T-09 — CON-02, HLT-01 (`con-01-member-accounts-faults`, `f009-pickup-health`)
- [X] T-10 — CON-04 (`f009-directory-permissions`), `check_graph_scopes.py`
- [X] T-11 — EVT-01 (`f009-events`: no `@`, `eyJ` or seeded name)
- [X] T-12 — EVT-01, EVT-03 (`f009-events`, `access-change-events`)
- [X] T-13 — **accepted decision, DEC-F009-03** (no test)
- [X] T-14 — HLT-01 (down, stopped, never returns), HLT-02, HLT-05 (`f009-pickup-health`)
- [X] T-15 — ELV-01, ELV-03, ELV-04, ELV-06, ELV-07 pass (**Observed**, convergence round, after CR-F009-04): no
  record through a hub group; refused when the check fails or is not active. The record opens at minute 69 and is
  refused at the approved end (70) and at an early end, both with the window check and with F-008's own elevation
  record. Export, store and move are refused during an elevation
- [X] T-16 — MCK-02 (`identity-mock-changes`)
- [X] T-17 — MCK-04 (`identity-engine-intake`)
- [X] T-18 — `tests/contract/f009-bff-access-change.test.ts`
- [X] T-19 — MSG-02 (`bff-client.test.ts`: no navigation target from the reply)
- [X] T-20 — `tests/security/mock-boundary.test.ts` "T-20 no product file reaches the identity mock's change route or
  engine intake". There is no hosted image yet (F-011), so no image-content test was extended; T017 built this check
- [X] T-21 — JOB-01, JOB-02, JOB-03 (`f009-job-control-relay`); hosted private network: a person (handoff, T060)
- [X] T-22 — JOB-03, JOB-04, HLT-04 profile cases; `bff-outbound-calls` (the relay's one address is the profile's)
- [X] T-23 — CONF-09 (`directory-pickup`, `f009-leaver`)
- [X] P-01 — `tests/security/f009-record-not-exposed.test.ts`
- [X] P-02 — EVT-01
- [X] P-03 — `diff-memberships.test.ts`, `directory-pickup.test.ts`
- [X] P-04 — GEN-01 (`f009-pack`); the Graph/pack register update is a person's (handoff)
- [X] P-05 — GEN-03 (`f009-pack`)
- [X] P-06 — `f009-job-control-relay.test.ts` (no body text, `oid` or token in relay log lines)

## Waiting for a person

Status after PR feedback 2 (2026-12-04): **no task is blocked.** What is left for a person:

- **G4 carry item 2:** ROLE-01 and ROLE-02 share the `acting_role_*` records (as decided), so FR-006's lasting
  role-group change has no case of its own in the pack. This is a gap for a later pack.
- **Carried to G7 (G4 conditions):** secret scan (gitleaks is pipeline-only, **not run**). Traceability still lists
  FS-DQ-03 and FS-R2-18, both out of scope (see "Out of scope or carried"). NFR-DAT-09 and SYN-PRN-02 now trace.

### Resolved in PR feedback 1 and 2 (kept as the record)

- **Developer start with no placed profile.** Before: `npm run start:local` with no placed profile used
  `simulated.json`, whose hub groups include F-004's small-seed groups (`…0000000000c1`, `…c2`); the generated seed
  does not hold them, so the all-or-nothing pick-up failed and every request got 503 `identity_unavailable`. Decided
  (PR feedback 1 decision 2, option (a)): the default is now `tests/fixtures/environment-profiles/simulated-local.json`
  (`DEFAULT_LOCAL_PROFILE` in `scripts/start-local.ts`), with the generated seed's hub and pick-up groups. F-004 and
  F-006 tests pass their own profile and the small seed.
- **Elevated support administrator with another hub role** (PR feedback 1 decision 1): only `support_admin` is kept
  while elevated.
- **Relay 400 contract gap** (PR feedback 1 decision 3): CR-F009-06, T061.

### Resolved in the convergence round (kept as the record)

The GEN-010 and GEN-009-R1 reviews are on the branch. G02 was decided as option (a), CR-F009-04, and G03 as option
(a), CR-F009-05 (convergence feedback 1; `change-requests.md`). The text below is how the stops read at the time.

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

- **Blocked (G02 conflict between approved sources): T052 and T055, the "elevated → records returned" half.**
  Status: **Blocked**. Text 1, F-009 spec FR-026 and Story 6 scenario 2 (approved): during an active elevation the
  support administrator is admitted "with the elevation's scopes and sensitivity levels"; the generated answer key
  (`ELV-SIM-001`, `-002`) expects records returned with roles `[support_admin]` only, and the port (§6) says "the
  `UserAccess` scopes and clearance are replaced by the check's answer". Text 2, F-006 decision D5 as built in
  `packages/access-model/role-rights.ts` ("The hub administrator, compliance reviewer and support administrator hold
  no right on the business class"): `support_admin` has no `view` grant on business records, so replacing scopes and
  clearance opens nothing. **Observed**: TS-F009-ELV-02 (both items), ELV-03 (open half) and ELV-05 fail with
  `expected [] to deeply equal [ …(3) ]`. Per A4 rule 4 the agent does not choose. **Options for a person:**
  (a) F-006 adds a business `view` grant (in scope) that applies only while F-009's support step answers `elevated`
  (an F-006 access-model change, G03); (b) the elevated step adds an existing role with that grant (`executive`, which
  also grants `export`: wider than FR-026); (c) FR-026 is narrowed. **Recommended: (a)**, view only.
  **Built meanwhile (agrees with both sources, fail closed):** the support step in the records path and the documents
  gateway; a refused administrator gets no role, so every records step answers 403 `not_allowed` with no
  `record.read`, and every documents operation answers `not_allowed` before any CON-05 call; `startBackend` takes
  `elevationCheck`/`elevationStore` (F-008's `hasActiveElevation`; neither given → nobody is elevated). ELV-01,
  ELV-03 (check asked on the hub clock), ELV-04, ELV-06, ELV-07 (hub part) and ELV-08 pass. **Observed.**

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
| T052 | `npm test -- tests/integration/f009-elevation.test.ts` | **Observed** before T055: 8 of 11 failed (never-approved list answered `not_found`, not a refusal; elevated reached nothing; the check was never asked). The 3 that passed need no support step (the fail-closed check, and the two membership/ended cases). After T055: 7 pass; the 4 left fail on the G02 conflict above. Two expectations said `forbidden`; the port says 403 `not_allowed`, the category this codebase uses for 403, so they were corrected to it (not weakened) |
| T050 | `npm test -- tests/integration/pam-identity-bridge.test.ts tests/security/f009-support-group-not-read.test.ts` | **Observed**: both files failed to load, `Cannot find module '../../scripts/pam-identity-bridge'`, before T053 |
| T046 | `npm test -- tests/integration/f009-every-change-kind.test.ts` | **Observed**: 6 of 8 failed. every-change-kind: `1 target-refused history-not-replayed`, `2 …` (history replayed, then generator fixed, see Decisions). Each elevation file: first `The privileged access mock refused /pam/groups: 400` (test roster used addresses; fixed to person ids), then `ask-1`/`approve-1` `target-not-present` with `source-not-in-run` (the `systemIdForSeed` fix). Coverage case: `CHG-SIM-001: expected [ true, true ] to deeply equal [ true, false ]`. The 2 sandbox dry-run cases passed from the start, as guards |
| T048 | (as T046) | The scenario files and their generator were in place from the earlier run. The history change was driven by T046's failure above; TS-F009-GEN-02's two cases were rewritten to it in the same task (not an approved test) |
| T052 (F-008 block, ELV-01 source) | `npm test -- tests/integration/f009-elevation.test.ts` | Written after T055's code, so they passed at once. To show they can fail, the support step was removed from the block's helper (`world.supportAccess = undefined`): **Observed** 3 of 3 failed, `expected 'not_found' to be 'returned'`. Reverted; 17 of 17 pass |
| T035 (e2e part) | `npm run test:e2e -- f009-messages.spec.ts` | Written in the earlier run and **not run** until the GEN-010 review; passed at its first run (3), since T036's words were already built. The unit part's failing run is above |
| PR feedback 1 decisions 1 to 3 (T061) | `npm test -- tests/integration/local-start.test.ts tests/integration/f009-elevation.test.ts tests/contract/bff-job-control-relay.test.ts` | The earlier PR round wrote the tests and fixes together and stopped when the disk filled, before it recorded a failing run. So in PR feedback 2 each fix was undone in place, the three files run, and the fix put back. **Observed**, 4 failed: (1) `roles: [SUPPORT_ROLE]` removed → ELV-02 records path `expected 'changed' to be 'not_allowed'`; (2) `DEFAULT_LOCAL_PROFILE` pointed back at `simulated.json` → "default holds only groups the generated seed holds" failed and "GET /api/me gives 200" `expected 503 to be 200`; (3) `relayListJobs`'s 400 removed from the contract → JOB-04 400 case `relayListJobs: expected undefined to deeply equal { Object ($ref) }`. **Passed from the start, as a guard:** ELV-02's documents path. The documents gateway refuses store and move for any request with the `elevatedForSupport` mark (`documents-gateway.ts`, `viewOnly`, CR-F009-04), whatever roles are held, so it holds without decision 1's change. With every fix back: 34 of 34 pass |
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
- T052, T055 — 2026-12-04 13:50 — `npm test -- tests/integration/f009-elevation.test.ts`: 7 passed, 4 failed on the G02 conflict (Waiting for a person) — Observed; `npm test -- tests/integration/access tests/security/access tests/integration/documents tests/integration/document-store tests/integration/f009 tests/security/f009 tests/unit/support-access.test.ts tests/integration/placeholder.test.ts tests/unit/environment-profile.test.ts`: 77 files pass, the 4 G02 cases fail (536 passed, 19 skipped) — Observed; `npm run type-check` ✔; `npm run lint` ✔. **Not ticked**: Blocked (G02)
- T056 — 2026-12-04 13:55 — documents; the tests that prove what they describe: `npm test -- tests/integration/identity-mock-changes.test.ts tests/contract/con-01-member-accounts.test.ts tests/integration/con-01-member-accounts-faults.test.ts tests/integration/con-01-request-id.test.ts tests/contract/identity-mock-contract.test.ts` ✔ (5 files, 62 tests) — Observed
- T057 — 2026-12-04 14:10 — `npm run build` ✔; `npm run lint` ✔; `npm run type-check` ✔; `npm run validate` ✔; `check_residency.py` ✔; offline run (TS-F009-OFF-01) 76/78 files ✔; `npm test` (full): 548 files, 540 passed, 6 failed — Observed. The 6: `bff-outbound-calls` (fixed, see Existing tests changed; passes on rerun, Observed), `f009-elevation` (4, G02), and the GEN-010 blocks (`records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008`)
- T058 — 2026-12-04 14:20 — `npm test -- tests/security` ✔ (57 files, 359 tests); `check_graph_scopes.py` ✔; secret scan not run (pipeline only) — Observed. Threats ticked under "Security checks and threat model"; T-15 left open on G02
- T059 — 2026-12-04 14:30 — document only (`docs/runbook-f009.md`); each step names the test that ran it or says **Not run**
- T060 — 2026-12-04 14:40 — documents only: `docs/release-notes/f-009.md`; "How to read this change" above; `handoff.md` §2 (13 items, including the GEN-010 review and the G02 and G03 decisions)
- Continuation re-check (T035, T046, T048, T052, T055) — 2026-12-04 — no new record in `governance/approvals/` or `governance/decisions/` for GEN-010, G02 or G03. `npm test -- tests/integration/f009-elevation.test.ts apps/web/src/features/sign-in/access-refused.test.tsx`: 12 passed, the same 4 G02 cases fail (`expected [] to deeply equal [ …(3) ]`) — Observed. `support_admin` still has no business `view` grant (`packages/access-model/role-rights.ts:92`) and the F-043 cast still holds 9 people (`PERSON-001` to `-009`) — Observed. Every option for each blocker changes another feature's interface, security or scope, so none is applied by default. All five stay **Blocked**, unticked
- Fix-failures attempt (verification run 12:59) — 2026-12-04 — `.sdd-verify/verify.log`: 9 failed tests in 5 files, two root causes, both already listed under "Waiting for a person". (1) **GEN-010 review missing**: `records-seed-version` "starts a run from each seed", `local-start-simulation` (2), `local-start-f008` and the inner run of `records-offline` all stop on "The seed GEN-010 has no review record yet". The fix is a human-owned record (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml`, data owner); the review is the control, so it is not bypassed. (2) **G02 conflict**: `f009-elevation` ELV-02 (×2), ELV-03 (open half), ELV-05 get `[]` because `support_admin` has no business `view` grant (F-006 D5); a fix needs a person's choice among options (a)–(c) above. Re-ran `npm test -- tests/integration/f009-elevation.test.ts tests/integration/records-seed-version.test.ts`: the same 5 fail for the same reasons, 11 pass — Observed. **No code or test changed**; nothing was skipped or weakened.
- T055 — 2026-12-04 16:05 (convergence round; code built in the earlier run under CR-F009-04) — `npm test -- tests/integration/f009-elevation.test.ts tests/unit/access-support-elevation.test.ts` ✔ (14 + 7) — Observed
- T052 — 2026-12-04 16:07 — `npm test -- tests/integration/f009-elevation.test.ts` ✔ (17; the 3 new cases failed with the support step removed, then passed) — Observed
- T048 — 2026-12-04 16:12 — `npm run generate` ✔ (GEN-010 and GEN-009-R1 reviewed); `npm test -- tests/unit/f009-pack.test.ts` ✔ (25) — Observed
- T046 — 2026-12-04 16:14 — `npm test -- tests/integration/f009-every-change-kind.test.ts tests/integration/f009-engine-seedless-run.test.ts` ✔ (8 + 3; each of the five run reports: 100% actual = expected, result `pass`) — Observed
- T035 — 2026-12-04 16:15 — `npm run test:e2e -- f009-messages.spec.ts` ✔ (3, 0 axe violations); unit part ✔ (5) — Observed
- Closing checks — 2026-12-04 16:19 — `npm test` (full) ✔ 552 of 552 files; `npm run test:e2e` ✔ 200 passed, 1 skipped (after the `global-setup.ts` fix); `npm run build` ✔; `npm run lint` ✔; `npm run type-check` ✔; `npm run validate` ✔; `check_residency.py` ✔ (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` ✔ (0 problems); `check_traceability.py --feature 009 --stage implement` ✘ (FS-DQ-03 and FS-R2-18 only: out of scope, carried to G7); secret scan **not run** (pipeline only) — Observed
- PR feedback 1 (decisions 1 to 3, T061) — 2026-12-04 — code, tests, CR-F009-06 and the T061 tick written in the PR feedback 1 round, which stopped when the disk filled before its checks and notes
- PR feedback 2 — 2026-12-04 17:30 — each of the three fixes checked against its test, with a failing run seen with the fix undone (see "First failing runs"); `npm test -- tests/integration/local-start.test.ts tests/integration/f009-elevation.test.ts tests/contract/bff-job-control-relay.test.ts` ✔ (34); `npm test` (full) ✔ 552 of 552 files; `npm run build` ✔; `npm run lint` ✔; `npm run type-check` ✔; `npm run validate` ✔; `check_residency.py` ✔ (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` ✔ (0 problems) — Observed. `npm run test:e2e` **not run**: Playwright refused to start because port 5173 was already in use by another process on this computer, which this run did not stop. The global-setup change (default profile, no group filter) still needs an e2e run by a person or the next run. Notes, `handoff.md` row 4 and the runbook's sources updated for the new default profile
