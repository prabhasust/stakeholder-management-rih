# Test strategy — F-009 Joiners, movers and leavers (D07)

**Status**: Draft for G3. Test files are proposals for the tasks stage. Every test is written first and seen to
fail for the stated reason before its code (P10). Test names start with the test id and the trace id, for example
`it("TS-F009-CONF-03 FR-002 refuses an old token after removal from every hub group as not_allowed", …)`. A test
asserts what a caller observes: a status, a problem `type`, a header, a body, an event at the monitoring mock, a
mock's status, or a count.

## Levels and suites

| Level | Tool | Suite | Evidence for |
|---|---|---|---|
| Unit (pure rules: `confirmMembership`, `diffMemberships`, pick-up health and its timer, `supportAccessFor`, relay decision, generator checks) | Vitest | Simulated, every change | Logic |
| Contract (CON-01 `listGroupMemberAccounts` against `identity-mock-directory-changes.openapi.yaml`; every backend reply validated against `bff-access-change.openapi.yaml` and the F-004/F-010 contracts with undeclared properties refused; profile, change-record and answer-key schemas) | Vitest + `ajv` 8.17.1 | Simulated; same contract tests in sandbox by a person (IT-115) | Interface shape |
| Integration in simulated time (backend + CON-01 + identity mock + records mock + F-008 store, outbox, dispatch and SIEM mock + PAM mock + documents gateway and documents mock + F-012 background service with a request spy for the job-control relay, one process, step clock) | Vitest | Simulated | Early warning only (NFR-INT-11, GTE-INT-06) |
| Scenario run (local landscape, engine in fast or step mode) | `npm run scenario` | Simulated | SC-009 |
| Web (retry on `token_predates_change`; messages; axe) | Vitest + React Testing Library; Playwright + axe | Simulated | FR-008, NFR-002 |
| Security (log and event scan; Q7 refusal; no write; no new scope; bundle has no directory call) | Vitest, `check_graph_scopes.py` | Simulated | threat-model.md |
| Sandbox (IT-02, IT-03, IT-04, IT-115) | Same tests with the sandbox profile, Evo-Sim | **Run by a person** | Real-service evidence |

## Suite modes (G2 note 2; SIM v1.5 §9 table, line 722: "Unless the table says otherwise, a scenario is in both suites")

| Scenario | SIM §9 suite | In this build | Evidence gap and owner |
|---|---|---|---|
| IT-02, IT-03, IT-04 | Both (no row) | Simulated here; sandbox run by a person with Evo-Sim (SYS-001 `sandbox: Evo-Sim`) | None once the person's run is recorded (F-036 collects) |
| IT-115 (CON-01) | Same tests, both modes | Simulated here; sandbox by a person | As above |
| IT-24 | **Both** (no row, so the SIM §9 default applies) | Both suites, as SIM §9 says. The simulated-suite result is produced here. The sandbox-suite result **cannot exist in this build**, because SYS-012 has `sandbox: none` (catalogue; SIM 3.2) | The missing sandbox result is a recorded gap; the product owner records it for pilot readiness (F-036) |
| IT-36 | "Both, but only the sandbox result is evidence" (row IT-34 to IT-36) | Simulated result is early warning only | Same gap and owner as IT-24; the evidence comes from the client's Test environment |
| IT-74 | "Both, but only the sandbox result is evidence" (row IT-74 to IT-77) | Simulated result is early warning only | As IT-36 |

## Test data

Only the pack 2.5.0 seeds (`sys-001`, `sys-001-changes`, records, documents and F-008 inputs), the access-change
answer key, synthetic fixture profiles in `tests/fixtures/environment-profiles/`, and tokens issued by the identity
mock. No real tenant, account or token. The answer key is read by tests only.

## Requirement → test (simulated unless stated)

| Test id | Requirement / SC | Proposed file | Pass ⇢ fail criterion |
|---|---|---|---|
| TS-F009-CONF-01 | FR-010, SC-010 | `tests/integration/f009-fail-closed.test.ts` | For each of `down`, `throttled` beyond the retry limit, `bad_data` and pick-up stopped: from 60 simulated minutes after the start of the last successful run, every `/api/me`, record and job-control relay request → 503 `identity_unavailable` with title "We can't confirm your access right now." and detail "Try again in a few minutes.", 0 records ⇢ fail on any 200, any record, or other text |
| TS-F009-CONF-08 | FR-007, FR-010, NFR-001 (plan feedback 1, Blocking 1) | `f009-fail-closed.test.ts`; `tests/unit/confirm-membership.test.ts` | A run starts at simulated S; the mock is `throttled` (`Retry-After` 120) so the run spans several simulated minutes and succeeds at about S+10; the user is removed from a group read at S just after it was read; every later run fails (`down`). Requests at S+59:59 → 200 on the old membership; at **S+60:00 exactly** and after → 503, 0 records. Unit: `readAt` = the instant taken before the first group request; `now − readAt = 60 min` → refused ⇢ fail on any 200 at or after S+60, or if `readAt` equals the run's finish |
| TS-F009-CONF-09 | FR-003, A-04 (plan feedback 1, item 6) | `f009-leaver.test.ts`; `tests/unit/directory-pickup.test.ts` | A user is disabled **and** removed from every pick-up group between two reads: at the next read the pick-up calls `getUserAccount` once for that user, keeps an entry with `accountEnabled: false` and no groups, and the old token → 401 `not_signed_in` (not 403). Removed but still enabled → dropped → 403 `not_allowed`. `getUserAccount` 404 → dropped. `getUserAccount` failing after retries → run failed, record unchanged. No `getUserAccount` call for users still in a group ⇢ fail otherwise |
| TS-F009-CONF-02 | FR-003, SC-001, A-04 | `tests/integration/f009-leaver.test.ts` | `leaver_disabled`: old unexpired token after the next read → 401 `not_signed_in`; new sign-in → identity mock `invalid_grant` 50057, no token ⇢ fail on 200 or token issued |
| TS-F009-CONF-03 | FR-002, SC-001 | `f009-leaver.test.ts` | `leaver_removed`: old token after the next read → 403 `not_allowed`, 0 records on list, search and direct link ⇢ fail otherwise |
| TS-F009-CONF-04 | FR-004, FR-006 | `tests/unit/confirm-membership.test.ts`, `f009-joiner.test.ts` | Gain seen after `iat` → 401 with `error_description="token_predates_change"`; a new token → 200 with exactly the answer-key roles ⇢ fail on 200 before refresh or wrong roles |
| TS-F009-CONF-05 | FR-004 (no loop) | `confirm-membership.test.ts` | Token with `iat` after `groupSeenAt` and lacking a non-app group → no 401 refresh ⇢ fail on 401 |
| TS-F009-CONF-06 | FR-001, P7 | `confirm-membership.test.ts` | Token without `iat`: gains not granted, losses still narrowed ⇢ fail if any group outside the record is confirmed |
| TS-F009-CONF-07 | FR-001 | `confirm-membership.test.ts` | Token group not in `groupIds` → not in confirmed groups ⇢ fail if confirmed |
| TS-F009-LVR-01 | FR-001, SC-005 | `f009-leaver.test.ts` | Access ends with 0 calls to any backend route by an administrator (route spy) ⇢ fail on any |
| TS-F009-JNR-01 | FR-004, SC-002 | `tests/integration/f009-joiner.test.ts` | `joiner` (`no_hub_group`): before → 403; at the read after the change → allowed with exactly the answer-key roles, scopes and clearance ⇢ fail otherwise |
| TS-F009-JNR-02 | FR-004, SC-002 | `f009-joiner.test.ts` | Engine plays `leaver` then `joiner` (`joiner_reenabled`): sign-in refused between, allowed after the hour ⇢ fail otherwise |
| TS-F009-JNR-03 | FR-004 (non-hub group) | `f009-joiner.test.ts` | Added to `others` → still 403 ⇢ fail on 200 |
| TS-F009-MOV-01 | FR-005, SC-003 | `tests/integration/f009-mover.test.ts` | Both movers: 0 old-scope records in list, search, direct link; new scope matches the answer key ⇢ fail on any old-scope record |
| TS-F009-MOV-02 | FR-005 (documents), SC-003 | `f009-mover.test.ts` | 0 old-scope documents through the documents gateway (404, same as missing); new-scope documents returned ⇢ fail otherwise |
| TS-F009-MOV-03 | FR-005 (two scopes) | `f009-mover.test.ts` | `scope_removal`: both before; only the remaining one after ⇢ fail otherwise |
| TS-F009-MOV-04 | FR-009, SC-006 | `f009-mover.test.ts` | Records of leavers and movers: same content hash, links and history; other users' visibility unchanged; responsible person unchanged ⇢ fail on any difference |
| TS-F009-ROLE-01 | FR-006 | `tests/integration/f009-roles.test.ts` | Role group add → action allowed; remove → 403 ⇢ fail otherwise |
| TS-F009-ROLE-02 | FR-006, Story 4 sc. 2 | `f009-roles.test.ts` | Acting role: approve refused before, allowed after start read, refused after end read ⇢ fail otherwise |
| TS-F009-ROLE-03 | FR-006, SC-004 | `f009-roles.test.ts` | `clearance_loss`: 0 records of that level by any route including direct link ⇢ fail on any |
| TS-F009-MSG-01 | FR-008, FR-010, NFR-002 | `apps/web/src/**/access-refused.test.tsx`; `tests/e2e/f009-messages.spec.ts` | Existing plain-English messages shown for 401 and 403; for a backend 503 `identity_unavailable` the web app shows "We can't confirm your access right now. Try again in a few minutes."; axe 0 violations ⇢ fail otherwise |
| TS-F009-MSG-02 | FR-004 (web) | `apps/web/src/shared/api/*.test.ts` | On `token_predates_change`: one `acquireTokenSilent({forceRefresh:true})`, one retry; on other 401: no retry ⇢ fail otherwise |
| TS-F009-EVT-01 | FR-011, SC-007 | `tests/integration/f009-events.test.ts` | One `permission.change` per change reaches the SIEM mock; detail keys only `flowId`, `action`; 0 events contain `@`, `eyJ` or any seeded display name ⇢ fail otherwise |
| TS-F009-EVT-02 | FR-011 (reversal, baseline) | `tests/unit/diff-memberships.test.ts` | Remove and add back between reads → 0 events; first read → 0 events ⇢ fail on any |
| TS-F009-EVT-03 | FR-011 (replicas; plan feedback 1, item 4) | `tests/unit/access-change-events.test.ts` | Two pick-ups (replicas A and B) sharing one outbox. Case 1, same slot: both see the change in slot *n* → exactly 1 outbox entry per change. Case 2, different slots: A reads just before the change and B just after, so B sees it in slot *n* and A in slot *n+1* → **at least 1 and at most 1 per replica** (1 or 2 entries in total), each carrying the same `user`, the same `group_added:<groupId>` or `group_removed:<groupId>` action ⇢ fail on 0 entries, on more than 1 from one replica, or on entries that differ in user, group or direction |
| TS-F009-HLT-01 | FR-025, SC-011, Story 4 sc. 6 (plan feedback 1, Blocking 3) | `tests/integration/f009-pickup-health.test.ts` | Three cases, each from a last success at simulated S: (a) identity mock `down`; (b) **pick-up stopped**, `stop()` called on the pick-up; (c) **a run that never returns** (a directory stub whose promise never settles). In each: exactly 1 `flow.failed` and exactly 1 "Flow failure" alert at the SIEM mock at S+30, and both before the first 503 at S+60; `refusal` is `unavailable` in (a) and `stopped` in (b) and (c) ⇢ fail on 0 or 2 events or alerts, or on an event after the first 503 |
| TS-F009-HLT-02 | FR-025 (once per outage) | `f009-pickup-health.test.ts` | For both `down` and stopped: further failed runs or minutes in the same outage → 0 more events; a success then a new 30-minute outage (down or stopped) → exactly 1 more ⇢ fail otherwise |
| TS-F009-HLT-05 | FR-013, FR-025 (health on its own timer) | `f009-pickup-health.test.ts`; `tests/integration/f009-on-demand.test.ts` | The engine job trigger `directory-pickup-health` is registered; `tick {job: directory-pickup-health}` runs one check on demand; with the pick-up's read timer stopped, the health timer still runs once per simulated minute ⇢ fail if the trigger is missing or no check runs |
| TS-F009-HLT-06 | FR-025 (replicas; plan feedback 1, item 4) | `tests/unit/pickup-health.test.ts` | Two health trackers sharing one outbox, last success in the same slot → 1 `flow.failed` (same `eventKey` `flow.failed:directory-pickup:<lastSuccessSlot>`); last successes in different slots → at most 1 per replica ⇢ fail on 2 from the same slot or more than 1 per replica |
| TS-F009-HLT-03 | FR-025 (F-012) | `f009-pickup-health.test.ts` | 0 F-012 support alerts during the outage ⇢ fail on any |
| TS-F009-HLT-04 | FR-007, FR-025 | `tests/unit/environment-profile.test.ts` | Profile refused: `everyMinutes` 31; `membershipMaxAgeMinutes` 61; `alertAfterMinutes` ≥ max age; hub group missing from `groupIds`; support group in `groupIds`; no `directoryPickup` (backend refuses to start); `jobControl.baseUrl` that is a loopback `http` address in a non-simulated profile, or any other host pattern; `retryLimit` 6 ⇢ fail if accepted |
| TS-F009-CON-01 | FR-015, SC-012 | `tests/contract/con-01-member-accounts.test.ts` | `listGroupMemberAccounts` and `getUserAccount` requests and replies match the contract; paging across 3 pages; next link to another origin refused ⇢ fail otherwise |
| TS-F009-CON-02 | FR-010, FR-015, SC-012 | `tests/integration/con-01-member-accounts-faults.test.ts` | `down` → `unavailable` after `retryLimit` retries (1 + 3 requests in the mock log); `slow` → succeeds within the 20 s limit; `throttled` → waits ≥ `Retry-After` 30 s, then succeeds or `throttled`; `bad_data` → `bad_data` reported **after exactly 1 request (not retried)**, record unchanged; `duplicate` → counted once ⇢ fail otherwise |
| TS-F009-CON-03 | FR-027, Q7 (G2 note 1) | `tests/security/f009-support-group-not-read.test.ts` | After an approval adds the admin to the support group in the identity mock: pick-up output holds no support-group membership; the identity mock request log has 0 member reads of that group; a direct `listGroupMemberAccounts(supportGroupId)` → `forbidden`, no request sent ⇢ fail otherwise |
| TS-F009-CON-04 | FR-012, Story 5 sc. 8 | `tests/security/f009-directory-permissions.test.ts`; `check_graph_scopes.py` | CON-01 has no write operation; identity mock log shows only GET; no scope outside the register ⇢ fail otherwise |
| TS-F009-CON-05 | FR-012, NFR-INT-06 | `tests/security/web-no-directory-call.test.ts` | Built web bundle contains no Graph host or `/groups/` call ⇢ fail on any |
| TS-F009-MCK-01 | FR-014 | `tests/integration/identity-mock-changes.test.ts` | Each change applied, in the request log, undone on reset; duplicate → `applied: false` ⇢ fail otherwise |
| TS-F009-MCK-02 | FR-014, Story 5 sc. 7 | `identity-mock-changes.test.ts` | No bearer → 401; real-format JWT → 401; Graph application token → 401; mock token against a sandbox profile backend → 401 `mock_token_refused` (F-004 T-05 reused) ⇢ fail on 200 |
| TS-F009-MCK-03 | FR-016 | `identity-mock-changes.test.ts` | Status: no joiner/mover/leaver row in `leftOut`; both `cannotProve` lines ⇢ fail otherwise |
| TS-F009-MCK-04 | FR-017 | `tests/integration/identity-engine-intake.test.ts` | `joiner`, `mover`, `leaver` steps applied; no planned change → 422 reported in the run report ⇢ fail otherwise |
| TS-F009-MCK-05 | FR-027, Story 6 sc. 6 | `tests/integration/pam-identity-bridge.test.ts` | Approval → member; finish → not member; `removal_fails` → still member; reset → seed ⇢ fail otherwise |
| TS-F009-SIM-01 | FR-013 | `tests/integration/f009-on-demand.test.ts` | `tick {job: directory-pickup}` runs one read; a step-mode scenario proves the hour in < 60 s of real time ⇢ fail otherwise |
| TS-F009-SIM-02 | FR-017, FR-018, SC-009 | `tests/scenarios/f009/every-change-kind.yaml` via `npm run scenario` | Run report: 100% actual = expected ⇢ fail on any mismatch |
| TS-F009-GEN-01 | FR-019, FR-024, SC-008 | `tests/unit/f009-pack.test.ts` | ≥ 1 of each of the 12 kinds (14 records); every person in the cast; simulation domains only; `simulated: true`; no identifier patterns ⇢ fail otherwise |
| TS-F009-GEN-02 | FR-022, SC-008 | `f009-pack.test.ts` | Two builds byte-identical ⇢ fail on any difference |
| TS-F009-GEN-03 | FR-021 | `f009-pack.test.ts` | One answer-key entry per change and elevation (≥ 18), written before generation; no product module imports it (dependency-cruiser) ⇢ fail otherwise |
| TS-F009-GEN-04 | FR-020, FR-022 | `f009-pack.test.ts` | FR-020 minimum counts; every seed item carries scope, sensitivity, responsible person, who may see it, pack version 2.5.0 ⇢ fail otherwise |
| TS-F009-GEN-05 | FR-023 | `f009-pack.test.ts` | Generation logged; seeds refused without review record `GEN-009` ⇢ fail if loaded |
| TS-F009-GEN-06 | FR-019 (F-004 unchanged) | `f009-pack.test.ts` | F-004 account-kind counts (43, 25, 1, 1) and directory checks pass unchanged ⇢ fail otherwise |
| TS-F009-ELV-01 | FR-026, IT-36 (first half) | `tests/integration/f009-elevation.test.ts` | Support admin with no elevation → 403 on a general and a restricted record, **and 403 on a document of each through the documents gateway with 0 CON-05 calls**; 0 `record.read` ⇢ fail otherwise |
| TS-F009-ELV-02 | FR-026, IT-24 | `f009-elevation.test.ts` | Approved: records **and documents** (documents gateway) in the check's scopes and levels returned at the approval time; records and documents outside them 403/404; overlap → union ⇢ fail otherwise |
| TS-F009-ELV-03 | FR-028, IT-24 | `f009-elevation.test.ts` | At the approved end and at an early end → refused at once (no hour); SIEM mock holds start and end `privilege.elevated` events ⇢ fail on any record after the end |
| TS-F009-ELV-04 | FR-027, FR-028, IT-74 | `f009-elevation.test.ts` | `removal_fails`: identity mock still shows membership; hub refuses from the approved end ⇢ fail otherwise |
| TS-F009-ELV-05 | FR-029, IT-36 | `f009-elevation.test.ts` | Restricted read under elevation → `record.read` with `adminRole=support_admin`; exactly 1 "Administrator reading a restricted record" alert ⇢ fail otherwise |
| TS-F009-ELV-06 | FR-026, Story 6 sc. 7 | `f009-elevation.test.ts` | Member of the support group, no elevation → 403 ⇢ fail on 200 |
| TS-F009-ELV-07 | FR-026 (check fails) | `tests/unit/support-access.test.ts` | Check throws → `refused`, `elevation_check_failed` ⇢ fail otherwise |
| TS-F009-ELV-08 | Edge case (leaver during elevation) | `f009-elevation.test.ts` | Whichever comes first ends access ⇢ fail otherwise |
| TS-F009-JOB-01 | FR-001, FR-002, P7 (DEC-F009-04 (b); plan feedback 1, Blocking 2) | `tests/integration/f009-job-control-relay.test.ts` | A hub administrator is removed from every hub group (`leaver_removed`). After the next read, with their old unexpired token, each of `POST …/jobs/{jobId}/runs`, `…/send-back` and `…/discard` through the backend → 403 `not_allowed`; the background service's request log shows **0 requests** from the backend; F-012 writes no `job.manual-trigger.used` and changes no item. Also after the hour has passed with the pick-up down → 503 ⇢ fail on any 2xx, or any request reaching the background service |
| TS-F009-JOB-02 | FR-003 (job actions) | `f009-job-control-relay.test.ts` | A hub administrator's account is disabled (`leaver_disabled`): each job action through the backend → 401 `not_signed_in`, 0 requests forwarded ⇢ fail otherwise |
| TS-F009-JOB-03 | FR-005, FR-006 (job actions) | `f009-job-control-relay.test.ts` | A mover who loses the role group that gives `hub_administrator` but stays a hub user: job actions and job-control reads → 403, 0 forwarded. A confirmed hub administrator: each relayed operation reaches the background service once with the same `Idempotency-Key`, and F-012's reply (status, body, `Retry-After`) is returned unchanged. Profile without `jobControl` → 404 on every relay route ⇢ fail otherwise |
| TS-F009-JOB-04 | P5 (contract) | `tests/contract/bff-job-control-relay.test.ts` | Every backend reply on the relay routes validates against `bff-job-control-relay.openapi.yaml` with undeclared properties refused ⇢ fail on any mismatch |
| TS-F009-RFP-01 | FR-005, Story 3 sc. 2; P7 | F-006 `tests/security/access-ring-fencing-pack.test.ts` | A mover case added for every surface listed in `ring-fencing-surfaces.ts` ⇢ fail on any surface returning old scope |
| TS-F009-OFF-01 | NFR-003 | `vitest.offline.config.ts` | All F-009 suites pass with no network beyond loopback ⇢ fail otherwise |
| TS-F009-PRF-01 | early warning (no budget) | `f009-pickup-health.test.ts` | Reports read duration and per-request confirmation time ⇢ informational |
| TS-F009-SBX-01 | IT-02 to IT-04, IT-115, FR-018 | `quickstart.md` §Sandbox | **Run by a person**; same expected results as simulated |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `governance/approvals/009-joiners-movers-and-leavers/G2.yaml` | 2026-12-04 | `5870d782f89c` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
| `specs/009-joiners-movers-and-leavers/review/plan-feedback-1.md` | Plan feedback 1 | `1d41fcda9179` |
