# Data model — F-009 Joiners, movers and leavers (Phase 1)

**Spec**: `spec.md` (`78b6708d75b2`). Names below are used with the same spelling in `plan.md`, `contracts/` and
the tests. Labels: **Source**, **Proposal** (for G3), **Observed**.

F-009 adds **no business record, no Dataverse table and no store**. It adds one in-memory structure in the
backend, pack content, answer-key entries and settings.

## 1. Membership record (backend memory; Proposal, ADR-002)

The result of the last successful directory pick-up. It is held by each backend process, replaced whole on each
successful read and never written to disk or sent anywhere. Data class: `general-personal` (spec "Data and
classification", row 1).

| Field | Type | Rule |
|---|---|---|
| `readAt` | instant (hub clock) or `undefined` | **The moment the last successful run STARTED**, taken before its first group request (plan feedback 1, Blocking 1). `undefined` until the first success after start |
| `entries` | map `directoryObjectId → MembershipEntry` | Users who are a member of at least one pick-up group, **plus disabled accounts kept** (below) |

`MembershipEntry`:

| Field | Type | Rule |
|---|---|---|
| `directoryObjectId` | string (uuid) | The user's Entra ID object identifier (`oid`) |
| `accountEnabled` | boolean | From Graph `accountEnabled` |
| `groupIds` | set of string | Pick-up groups the user is a member of. Never the support group (Q7). Empty for a kept disabled account |
| `groupSeenAt` | map `groupId → instant` | The **finish** time of the run that first saw each membership. Used by the gain rule (§3). The finish time is later than every group request of that run, so any token issued before the gain was read is asked to refresh once |

**Why the run start.** Groups are read one after another, each with retries (`retryLimit` 3, waits of up to
`Retry-After` 120 s, a 20 s call limit), so one run can take many minutes. Data read from the first group is as old
as the run's start, not its finish. Timestamping the record with the start means no membership is ever served more
than `membershipMaxAgeMinutes` after it was read. Example: run starts 10:00:00, group A is read at 10:00:00, the
user is removed from A at 10:00:30, the run finishes at 10:10 after throttling and every later run fails. Rule 1
refuses from 11:00:00 (run start + 60), not 11:10.

**Disabled accounts kept** (plan feedback 1, item 6; A-04). When a user present in the previous record is absent
from every pick-up group in the next read, the pick-up reads that one user's account state through CON-01
`getUserAccount` (port §1) in the same run. If the account is disabled, the user is kept as an entry with
`accountEnabled: false` and no groups, so rule 2 gives 401 `not_signed_in` (A-04), not 403. If it is enabled the
user is dropped (rule 3 then gives 403 `not_allowed`, FR-002). If the user no longer exists (404) the user is
dropped. A kept disabled entry is not read again. It leaves the record when the user reappears in a pick-up group
(the group read then supplies the entry) or when the process restarts. The extra read is part of the run: all or
nothing, with the same retries. At the baseline (first read after start) there is no previous record, so a user
both disabled and removed before the process started is not kept and is refused 403 `not_allowed` (still refused).

Two consequences, stated so nobody reads them as gaps (G3 carry-in 4):
- **Re-enabled with no group.** A kept disabled entry is not read again, so a user whose account is re-enabled
  while they are still in no pick-up group keeps getting 401 `not_signed_in` until the next process restart; after
  the restart they are refused 403 `not_allowed`. Both outcomes refuse, so nothing is widened. When the user is
  added back to a pick-up group, the group read supplies a fresh entry and the normal rules apply.
- **`getUserAccount` fails.** A run whose `getUserAccount` call fails after its retries is a failed run (all or
  nothing): the old record is kept unchanged (fail closed), and the health tracker counts the failure, so the late
  pick-up event (§6) covers it if no later run succeeds.

**Maximum age**: `directoryPickup.membershipMaxAgeMinutes` (≤ 60), measured from `readAt` (the run start). At or
beyond it, the record confirms nothing (§3, FR-010). The IA-12 cache rule is met: per user, a named maximum age,
never served to a user.

## 2. Change record (pack content; `seeds/sys-001-changes.json`; Proposal)

Schema: `contracts/directory-change-records.schema.json`. One record per planned access change (SYN 8 content
type 24). Data class `general-personal`; invented people already in the cast; marked simulated.

| Field | Type | Rule |
|---|---|---|
| `changeId` | `CHG-SIM-NNN` | Unique; stable across builds |
| `directoryObjectId` | uuid | A user in `sys-001` |
| `changeKind` | enum, below | |
| `engineAction` | `joiner` \| `mover` \| `leaver` \| `none` | Which `identity.change` action plays it. `none` = played by a test through the change route |
| `offsetDays` | integer | Offset from T (SYN-TIM-01). History records are negative; run-time records have `playedAtRunTime: true` |
| `playedAtRunTime` | boolean | `false` for history (FR-019 item 1) |
| `steps` | array of `DirectoryChange` (§4) | Applied in order |
| `before` / `after` | `{accountEnabled, groupIds}` | The state before and after the steps |
| `targetScope` | `Network` \| `Retail-facing` \| absent | Movers only; must equal the engine's `details.scope` |
| `simulated` | `true` | SYN-SAF-10 |

`changeKind` (FR-019; one spelling everywhere):

| `changeKind` | FR-019 item | Steps |
|---|---|---|
| `history_leave` | 1 | Major projects lead: `disable_account` at T−45 (matches F-004 seed `disabled_leaver`) |
| `history_join` | 1 | New starter: `add_membership` at T−30 (matches `joinedOffsetDays: -30`) |
| `joiner` | 2 | `no_hub_group` account: `add_membership` (a persona hub group) |
| `mover` | 3 | `remove_membership` (old scope team group), `add_membership` (new scope team group). Two records: Network → Retail-facing and Retail-facing → Network |
| `leaver_removed` | 4 | `remove_membership` for every hub and team group; account stays enabled |
| `leaver_disabled` | 5 | `disable_account` |
| `acting_role_start` / `acting_role_end` | 6 | `add_membership` / `remove_membership` of a role group (for example approver) |
| `scope_removal` | 7 | A user in two scopes' team groups: `remove_membership` of one |
| `clearance_gain` / `clearance_loss` | 8 | `add_membership` / `remove_membership` of an owning-team group that clears a level (F-006 FR-009) |
| `joiner_reenabled` | 9 | Played by the engine after a `leaver_disabled` of the same account: `enable_account`, `add_membership` |

## 3. Membership decision (per request; Proposal)

`confirmMembership(claims, record, now, settings) → MembershipDecision`. Checks run in this order, after F-004's
token verification and before `checkHubGroups`:

| # | Condition | Outcome | HTTP | Log reason (never replied) |
|---|---|---|---|---|
| 1 | `record.readAt` undefined or `now − readAt ≥ membershipMaxAgeMinutes` (`readAt` = start of the last successful run) | refused | 503 `identity_unavailable` | `membership_unconfirmed` |
| 2 | entry exists and `accountEnabled = false` (including a kept disabled account with no group, §1) | refused | 401 `not_signed_in` | `account_disabled` |
| 3 | `confirmedGroups = claims.groups ∩ entry.groupIds` (∅ when no entry) | carry on with `confirmedGroups` | — | — |
| 4 | some `g ∈ entry.groupIds`, `g ∉ claims.groups`, `groupSeenAt[g] > claims.iat` | refused; `WWW-Authenticate: Bearer error="invalid_token", error_description="token_predates_change"` | 401 `not_signed_in` | `token_predates_change` |
| 5 | otherwise | `{kind: "confirmed", groups: confirmedGroups}` | — | — |

A missing `groups` claim stays F-004's `group_claim_missing` (403). A missing `iat` skips rule 4: the token
cannot be compared, so gains wait for a new token, and nothing is widened. `confirmedGroups` replaces
`claims.groups` for every later check (F-004 `checkHubGroups`, F-010 `rolesHeldBy`, F-006 `accessOf`,
F-007 documents).

The 503 body for rule 1 is F-004's `identity_unavailable` problem with title "We can't confirm your access right
now." and detail "Try again in a few minutes." (plan feedback 1, item 10; FR-010 plain English). The web app shows
the same sentence (research R-11).

## 4. Directory change (identity mock operation; Proposal)

`DirectoryChange = {directoryObjectId, change, groupId?}`

| `change` | Needs `groupId` | Effect in the identity mock |
|---|---|---|
| `enable_account` | no | `accountEnabled = true` |
| `disable_account` | no | `accountEnabled = false`. Sign-in refused (`refused_disabled_account`, 50057) |
| `add_membership` | yes | Membership added. The next token issued carries the group |
| `remove_membership` | yes | Membership removed |

Applying a change already in effect replies `applied: false` and changes nothing: a duplicate counts as one.

## 5. Access change and its event (Proposal; FR-011, PI-01)

`AccessChange = {directoryObjectId, kind, groupId?, observedAt}`, where `kind` is one of `group_added`,
`group_removed`, `account_enabled` and `account_disabled`. It is produced by `diffMemberships(previous, next)`
for every difference between two consecutive successful reads. A user who appears is one `group_added` per group.
A user who disappears is one `group_removed` per group.

`permission.change` event (F-008 format, unchanged):

| Field | Value |
|---|---|
| `type` | `permission.change` |
| `source` | `srih-hub` |
| `time` | `observedAt` (ISO 8601 with offset) |
| `user` | `directoryObjectId` |
| `scope` | `hub` |
| `sensitivity` | `general` |
| `record` | `{table: "directory_membership", id: directoryObjectId}` |
| `result` | `allowed` |
| `detail` | `flowId=directory-pickup;action=group_added:<groupId>` (or `group_removed:<groupId>`, `account_enabled`, `account_disabled`) |

`eventKey` = `permission.change:<directoryObjectId>:<kind>:<groupId or account>:<readSlot>`, where `readSlot` is
the scheduled read time (`anchor + n × everyMinutes`) or, for an on-demand run, the run's start time.

**More than one replica (Decision, product owner as security lead, plan feedback 1 item 4, 2026-12-04).** F-008's
hosted outbox is one Dataverse table, `srih_securityeventoutbox` (F-008 ADR-001), shared by every replica, with
an alternate key on `eventKey`: a repeated key is stored once (**Observed**
`services/background/src/adapters/dataverse-outbox.ts:30-37`). In simulated mode one in-memory outbox is shared
in the one local process. So:
- Replicas that see a change in the **same** slot produce one outbox entry.
- Replicas that see it in **different** slots (replica A reads just before the change, replica B just after, so B
  reports it in slot *n* and A in slot *n+1*) each send one event. This is **accepted and documented**: the hub
  sends at least one and at most one per replica for each change, never none. Each event carries the user
  (`user`), the group (`action=group_added:<groupId>` or `group_removed:<groupId>`) and the direction, so a
  reader of the security monitoring tool can match the two.

## 6. Pick-up health and the late pick-up event (Proposal; FR-025, PI-02)

`PickupHealth = {lastSuccessAt, lastSuccessSlot, eventSentForSlot?, lastFailureCategory?}`

| Transition | Rule |
|---|---|
| success of a run that started at `S` | `lastSuccessAt = S` (the run **start**, the same instant as `readAt`); `lastSuccessSlot = slotOf(S)`; clear `lastFailureCategory` |
| failure | `lastFailureCategory = category` |
| `check(now)` | if `now − lastSuccessAt ≥ alertAfterMinutes` and `eventSentForSlot ≠ lastSuccessSlot`: enqueue one `flow.failed` with `refusal = lastFailureCategory`, or `stopped` when no run has failed since the last success; set `eventSentForSlot = lastSuccessSlot` |

`slotOf(t)` is the latest schedule slot `anchor + n × everyMinutes` at or before `t`, on the hub clock.

**Who calls `check` (plan feedback 1, Blocking 3).** The health check runs on **its own timer**, once a minute on
the hub clock, **independent of the pick-up loop**. It does not wait for a run to finish, fail or start, so a
stopped pick-up (`stop()` called) or a run that never returns still raises the event. It is also called after each
run. It is registered as the engine job trigger **`directory-pickup-health`**, so a scenario can start it on demand
(FR-013). Its timer is started by `startBackend`, separately from the pick-up's `start()`, and `stop()` on the
pick-up does not stop it.

At start, `lastSuccessAt` is the process start time, so an identity service that is down from the start, or a
pick-up that never runs, still raises the event 30 minutes later. Because `lastSuccessAt` and `readAt` are the same
instant, the event is due at `readAt + alertAfterMinutes` (30) and the first 503 at `readAt +
membershipMaxAgeMinutes` (60): the alert always comes first (the loader enforces `alertAfterMinutes <
membershipMaxAgeMinutes`).

`flow.failed` event: `user` `srih-directory-pickup`; `scope` `hub`; `sensitivity` `general`;
`record` `{table: "directory_pickup", id: <outage id>}`; `result` `failed`; `detail`
`flowId=directory-pickup;step=read_members;refusal=<category>`. The **outage id is `lastSuccessSlot`** written as
`yyyyMMddTHHmmssZ` (plan feedback 1, item 4): the schedule slot of the last success, which every replica that
succeeded in that slot shares. `eventKey` = `flow.failed:directory-pickup:<outage id>`. With the shared outbox,
replicas whose last success was in the same slot send one event and one "Flow failure" alert. A replica whose last
success fell in a different slot sends its own: at most one per replica per outage, never none.

## 7. Settings (environment profile 1.3.0, `directoryPickup`; Proposal)

Contract: `contracts/environment-profile-directory-pickup.schema.json`. Optional in the schema (additive minor).
**The backend refuses to start without it** (fail closed).

| Setting | Type | Allowed | Default (Proposal) | Source |
|---|---|---|---|---|
| `groupIds` | array of string | 1 to 200, unique | none (required) | R-03 |
| `everyMinutes` | integer | 1 to 30 | 15 | FR-007 (≤ hour), NFR-ARC-10; DEC-F009-01 |
| `anchor` | ISO 8601 time | — | `00:00:00Z` | F-012 schedule convention |
| `membershipMaxAgeMinutes` | integer | 1 to 60 | 60 | FR-010 ("within the last hour") |
| `alertAfterMinutes` | integer | 1 to 59, and less than `membershipMaxAgeMinutes` | 30 | FR-025, Q6 (confirmed at G2) |
| `callTimeLimitSeconds` | integer | 11 to 60 | 20 | R-03 (more than the 10 s `slow` delay) |
| `retryLimit` | integer | 0 to 5 | 3 | IA-09. Retries only `timeout`, `unavailable` and `throttled` (a time-out, 429, 503 or 504). `bad_data` (502) is reported, not retried (plan feedback 1, item 8) |

Loader rules, each with a test: every `identity.hubGroupIds` and `identity.hubGroupRoles[].groupId` appears in
`groupIds`; F-008's `supportGroupId` does not; `alertAfterMinutes < membershipMaxAgeMinutes`.

Profile 1.3.0 also adds one optional top-level property for the job-control relay (§11, ADR-006):

| Setting | Type | Allowed | Default | Source |
|---|---|---|---|---|
| `jobControl.baseUrl` | URI | `http://127.0.0.1:<port>` in simulated mode; an `https` private-network address when hosted (F-011) | none | F-012 `job-control.openapi.yaml` ("reachable only from the backend-for-frontend"); DEC-F009-04 (b) |

Absent → the relay routes are not registered, and every `/api/job-control/…` request is 404 (nothing is
forwarded).

## 8. Answer-key entry (`answer-key/access-change-answer-key.json`; tests only)

Schema: `contracts/access-change-answer-key.schema.json`. One entry per change record and per elevation scenario.
It is written **before** the change is generated (SYN-KEY-04) and never loaded into the hub.

| Field | Rule |
|---|---|
| `itemId` | `changeId` or `elevationScenarioId` |
| `directoryObjectId` | The user |
| `change` | `changeKind` or `elevationKind` |
| `expectedBefore` / `expectedAfterHour` | `{outcome: signed_in \| not_signed_in \| not_allowed, roles, scopes, clearance}`. For elevations, `expectedDuring` and `expectedFromApprovedEnd` |
| `seededBackends` | Subset of `SYS-001`, `SYS-004`, `SYS-006`, `SYS-012` |
| `tests` | `[{testId, expectedResult}]`. The `testId`s are the test-strategy ids |

`elevationKind`: `elevation_approved`, `elevation_overlap`, `elevation_removal_fails`,
`elevation_never_approved` (FR-019 item 10).

## 9. FR-020 pack additions (existing generators extended)

| Item | Generator | Count (minimum, FR-020) |
|---|---|---|
| Records whose responsible person is a leaver or a mover | F-005 records generator config | ≥ 1 per `leaver_removed`, `leaver_disabled` and `mover` record |
| Documents of records in Network and in Retail-facing | F-007 documents seed config | ≥ 1 per scope |
| Restricted records in a scope an elevation opens and in one it does not | F-005/F-008 config | ≥ 1 each |

## 10. State transitions

```text
Pick-up:     idle --timer or tick--> reading (startedAt taken first) --all groups read--> succeeded
                 (record replaced with readAt = startedAt, diff → events)
             reading --any group fails after retries--> failed (record kept, health updated)
Health:      own one-minute timer (and tick directory-pickup-health) --due--> one flow.failed per last-success slot
User access: confirmed --change seen at a read--> narrowed or widened (gain: one refresh)
             confirmed --now − readAt ≥ membershipMaxAgeMinutes--> unconfirmed (refused) --success--> confirmed
Elevation:   (F-008) requested → approved → active --approved or early end--> ended; hub access follows the check only
```

A failed read keeps the previous record, so access does not change until the maximum age is passed. A read is
all or nothing: a partial read is not applied, so one failing group cannot remove access.

## 11. Job-control relay (DEC-F009-04 option (b); ADR-006)

No stored data. The backend relays every F-012 job-control operation a person calls (all but the two health
routes), after the full request chain of §3 on the **confirmed groups**. The three job-control actions the
decision names are the first three rows. The read rows follow the same rule, because FR-002 refuses "every
request" once the hour has passed.

| Relay route (backend) | F-012 operation (background service) | Decision asked on confirmed groups before forwarding |
|---|---|---|
| `POST /api/job-control/v1/jobs/{jobId}/runs` | `startJobNow` (manual trigger) | F-006 job-action decision |
| `POST /api/job-control/v1/held-aside-items/{itemRef}/send-back` | `sendBackHeldAsideItem` | F-006 job-action decision |
| `POST /api/job-control/v1/held-aside-items/{itemRef}/discard` | `discardHeldAsideItem` | F-006 job-action decision |
| `GET /api/job-control/v1/jobs`, `GET …/v1/jobs/{jobId}/runs`, `GET …/v1/runs/{runId}`, `GET …/v1/held-aside-items` | `listJobs`, `listRuns`, `getRun`, `listHeldAsideItems` | Confirmed roles hold `hub_administrator` or `support_admin` (F-012's allowed person callers `hub-administrator`, `ust-support`) |
| `GET /api/job-control/v1/held-aside-items/{itemRef}/content` | `readHeldAsideContent` | As the row above; F-012 then requires its own approved elevation (unchanged) |

The **F-006 job-action decision** is the one F-006's background door uses (**Observed** sdd/F-006
`services/background/src/adapters/access-decision-source.ts`): `decideAction(accessOf(groups, settings, oid),
"edit", JOB_ACTION_TARGET)` from `packages/access-model`, here with the confirmed groups instead of the token's.
The constant `JOB_ACTION_TARGET` moves into `packages/access-model` so both doors share one definition (F-006
extended, not forked).

Order: §3 rules 1 to 5 → `checkHubGroups` → `rolesHeldBy` → the decision in the table → forward to the background
service with the caller's identity **in the form F-012 accepts**, from `JobControlRelayDeps.tokenFor(caller)` (port
§7a): an on-behalf-of token for the background service's audience when hosted (F-004's exchange, as F-005 obtains
its delegated token), the persona's mock token in simulation. The backend's own bearer is **never forwarded
unchanged**, and F-012's audience check is **not widened** (G3 carry-in 1). `Idempotency-Key` and
`X-Elevation-Ref` (when sent) are forwarded unchanged. The background service decides again on its own (F-012 and
F-006, unchanged), so the narrower of the two decisions applies. A refusal before the forward sends **no request**
to the background service, and `tokenFor` is not called. The background service's reply (status, body,
`Retry-After`) is passed back unchanged.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `services/background/src/adapters/dataverse-outbox.ts` | F-008 | `e2995e3b21f3` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-001-elevation-record-and-outbox-in-dataverse.md` | F-008 | `bc41b2e294f5` |
| `sdd/F-006:services/background/src/adapters/access-decision-source.ts` | F-006 | `cf8787d65c0a` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
| `specs/009-joiners-movers-and-leavers/review/plan-feedback-1.md` | Plan feedback 1 | `1d41fcda9179` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | 1.1.0 | `e9ac2dac18a8` |
| `sdd/F-006:specs/006-access-model/contracts/access-model-port.md` | F-006 | `0c02acc2b8bc` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
