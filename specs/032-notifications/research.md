# Research: Notifications (F-032)

**Stage**: plan (Phase 0). **Date**: 2026-12-18. **Spec**: `spec.md` (G2 approved, `38f05b030ac2`).

Labels: **Source** (baseline or approved artefact, with ID), **Observed** (checked in this checkout on 2026-12-18),
**Proposal** (this plan's, for a person to confirm; approving G3 confirms those marked so), **Assumption**,
**[Confirm]** (a Microsoft interface fact a person checks before the first sandbox run; Microsoft's documentation is not
cited as a source, the F-017 precedent). Each decision has an id `DEC-F032-nn` listed in `plan.md` "Decisions and waivers".

The Technical Context held no `NEEDS CLARIFICATION` item after this research. Items that need a person are named
decisions or open items with an owner and a gate; none is marked satisfied.

## R-01 Where notification entries live (DEC-F032-01, ADR-F032-01)

- **Decision**: one Dataverse table in SYS-006, `srih_notification` (canonical `notification`), one row per event and
  recipient. The row is both the in-hub entry and the Teams sent record (its delivery columns). A second table,
  `srih_notificationchoice`, holds each user's own Teams choices. Both are reached only through CON-08.
- **Rationale**: P20 (Dataverse is the system of record for hub records) and the F-035 precedent (mentions are party-only
  rows in SYS-006, `specs/035-activity-feed-and-light/plan.md`, **Observed**). The row holds references only (D12): no
  title, no record field. **Observed**: no hub-owned store other than Dataverse exists (`infra/` has no SQL or Cosmos
  module), and F-012's run history and work items are memory-only (DEC-F012-02), so they cannot carry the once-only
  guarantee across a restart. One row per event and recipient, keyed by a UUID v5, gives the in-hub channel its
  once-only rule for free (the store's alternate key refuses a second create) and gives "Teams allowed" exactly one
  home, which the single decision point needs (R-03).
- **Alternatives**: (a) a store inside the background service: refused, memory-only today and a second home for user
  data outside the DSAR procedure; (b) a separate sent-record table: refused, two rows to keep in step for one decision;
  (c) reading F-022's access-log entries and F-023's event rows from the job: refused by FR-043 (the job is record-blind)
  and by MS-18 (no system identity reads business records and filters afterwards).

## R-02 How Teams receives a content-free notification (DEC-F032-02, ADR-F032-02)

- **Decision**: Microsoft Graph v1.0 `POST /users/{userId}/teamwork/sendActivityNotification` [Confirm], one call per
  recipient, body limited to the kind in words and one fixed link to the in-hub list
  (`contracts/teams-activity-graph.openapi.yaml`). CON-04 calls it with `node:https`; no Graph or Bot SDK.
- **Rationale**: CON-04's row says it "sends notifications to hub users" (SIM v1.5 §3.2); an activity feed notification
  is addressed to one user, cannot be addressed to a channel or to a person outside the tenant, and carries a preview
  text and a link only, which fits FR-011 and MS-32. `node:https` follows F-005, F-007 and F-017 (no new package, P15).
- **Alternatives**: (a) a bot's proactive chat message: needs Azure Bot Service, a new service and a conversation
  store (P3, P15); (b) a channel post: forbidden (FR-019, MS-32); (c) a chat message through Graph: needs chat creation
  and a wider permission (MS-08).
- **[Confirm] (DEC-F032-15)**: address, 204 reply, body names, activity type in the Teams app manifest, error codes, and
  whether resource-specific consent can grant the send (MS-08). The permission itself is OI-01 (security lead).

## R-03 The single decision point between "Teams allowed" and the Teams call (DEC-F032-03, ADR-F032-03)

G2 condition 3: "close the race between the stored-decision check and the Teams call with a single decision point, or
state the accepted window with a test".

- **Decision**:
  1. The scope-change store action (the only writer of scope and sensitivity, RS-13, **Observed**
     `mocks/record-store/description.ts`) also sets `teamsAllowed = no` on every row of that record whose
     `teamsState` is `pending`, in its own transaction (RS-50, CR-F032-01, CR-F032-02). Any scope or sensitivity change
     does it, whichever screen asked (FR-046), so there is no window between the change and the "no".
  2. The job claims a row by one conditional store update: `pending → sending`, accepted only if `teamsAllowed` is
     `yes` and the row version is the one it read (RS-49). That claim is the single decision point. A claim the store
     refuses because `teamsAllowed` is `no` ends as `not-sent` with reason `teams-not-allowed`, and no call is made.
  3. **Accepted window, stated**: a scope change that lands after a successful claim cannot stop that one call. The
     message is content-free (kind in words and the list link). The window is at most one CON-04 call, bounded by the
     call limit of 30,000 ms (DEC-F032-06). Test T-RACE-01 proves both sides: change before claim → no call; change
     after claim → exactly one content-free message, and the row ends `sent` with `teamsAllowed = no` (DEC-F032-03).
- **Alternatives**: (a) the job re-reads the record before sending: refused, the job is record-blind (FR-043); (b) a
  lock held across the call: refused, a store lock across a 30-second network call blocks the user's change (NFR-AVL).

## R-04 Who writes event-driven rows, and when (DEC-F032-04, ADR-F032-04)

- **Decision**: the request that causes the event writes the rows, as the signed-in user, in the same all-or-nothing
  change as the event (FR-043):
  - F-023 `escalateWrites` (`services/bff/src/risks/escalation.ts:36-50`, **Observed**) adds one row per recipient in
    the event row's `recipients` to its change set (CR-F032-05). F-023 already filters recipients by `mayOpen` and
    returns `notNotifiedCount` (Story 3 scenario 4 is met by F-023's reply).
  - F-022's store action `changePositionState` (one transaction, RS-22, **Observed** no event table) takes the rows and
    writes them in its transaction (CR-F032-04).
  - F-014 `changePrimaryOwnerDoor` (`services/bff/src/api/register-owner-doors.ts:74`, **Observed**) adds rows for the
    old and new primary owner to its change set, beside the F-035 activity entries it already writes (CR-F032-06).
  - The rows are built by one shared function, `notificationRowsFor(event, causingUser)` in
    `services/bff/src/notifications/raise.ts`, which checks each recipient against the hub-user list and with
    `accessOfNamedUser` + `mayOpen` (reused from `services/bff/src/register/owners.ts:30,36`, **Observed**), de-duplicates
    recipients (FR-008), and sets `teamsAllowed` (R-06).
- **Rationale**: the job then reads only notification rows (record-blind), and there is never an event without its
  notification rows or the reverse. F-023's contract asked F-032 to read event rows and re-check them at delivery
  (`contracts/escalation-event.md`); the approved spec chose this design instead, which removes threat T-22 (a forged
  event row is never read) and moves the "re-decide at delivery" duty to the in-hub list (read as the viewer) and RS-50.
- **Alternatives**: a job reading event rows and access-log entries with a service identity: refused (FR-043, MS-18).

## R-05 Reminders (DEC-F032-10)

- **Decision**: the `notification-send` job raises reminder rows itself, once per Canberra day per step, using the
  listed SYS-006 read through F-021's `dueRemindersOn` (one definition, P3). F-021's `commitment-reminders-check` job is
  unchanged. Step times are a setting `notification.reminderTimes` (default 09:00 Canberra time for each step, P-07);
  a reminder whose kind is null (commitment above general, F-021 R-5) uses the earliest step time.
- **Needs from F-021 (CR-F032-03)**: (a) R-4 adds consulted users for kind `overdue`, under the same `mayOpen` filter
  (FS-COM-02, A-03); (b) `ReminderCommitment` gains `consulted` and `scope`; `Reminder` gains `sensitivity` and `scope`
  so the job can set `teamsAllowed`. **Blocked by the catalogue**: the listed read names "the informed relationship"
  only (**Observed**). Until the catalogue owner adds "the consulted relationship", consulted users are not read, and
  Story 1 scenarios 9 and 10 are not satisfied (OI-F032-CONSULTED; the F-021 precedent for a read not yet listed).
- **Alternatives**: a second reminder rule in F-032: refused (P3).

## R-06 "Teams allowed" and ring-fenced scopes (DEC-F032-09)

- **Decision**: `teamsAllowed = no` when the record's sensitivity is `restricted` or its scope is in the setting
  `notification.ringFencedScopes`; otherwise `yes`. Default value **Proposal**: `["retail-facing"]` (A-07, SYN §9.3
  placeholder scopes; the compliance owner decides under OI-F032-RESTRICTED). An unreadable setting is treated as every
  scope ring-fenced (P7, fail closed). One pure function, `teamsAllowedFor` in `packages/notification-rules`.

## R-07 Channel choices and defaults (DEC-F032-08)

- **Decision**: reuse F-034's `notification.default.*` settings (`packages/settings-catalogue/definitions/notifications.ts`,
  **Observed**). F-032 reads only whether a default includes Teams: `teams` or `teams-and-email` → on; any other value
  → off. `riskEscalated` is always on (FS 6.17). Email values have no effect (Ruling 1, OI-F032-EMAIL). Kind mapping:
  commitment-reminder → `commitmentDue`; position-submitted → `positionSubmitted`; position-approved and
  position-returned → `positionDecided`; risk-escalated → `riskEscalated`; owner-changed → `ownerChanged`.
- A user's own choice is a row in `srih_notificationchoice` (party-only, RS-51). The job reads the recipient's choice when
  it sends, so a change "takes effect for the next notification" (Story 6 scenario 4).

## R-08 Limits, retries and the request limit (DEC-F032-06, DEC-F032-07)

- **Decision**: reuse `GRAPH_CONNECTOR_LIMITS` from `connectors/shared/call-guard` (**Observed**; the DEC-F007-08 values
  F-017 also reused): 8,000 ms per attempt (< 10 s slow mode, Story 7 scenario 5), 30,000 ms per call, 2 retries,
  500 ms back-off with jitter, breaker opens after 5 failures for 30,000 ms. Retry only on timeout, 429, 502, 503, 504,
  honouring Retry-After (IA-09). The connector's own limiter uses `SIMULATION_ONLY_REQUEST_LIMIT` (FR-028).
- **Mock self-throttle (P-03)**: 30 requests per 1,000 ms, Retry-After 1, a mock setting. **Reason**: the same value
  F-017 chose for the Outlook mocks (DEC-F017-06), so one simulated Graph limit is used across the Microsoft mocks; SIM
  v1.5 gives no Teams value (**Observed**).

## R-09 Once-only, unknown outcomes and held-aside items (DEC-F032-16)

- **Decision**: reuse F-012. Each pending row becomes a work item `notification-send:<notificationId>` (the item ref is
  F-012's idempotency key, `job-runner.ts:248`, **Observed**). The durable once-only rule is the row's `teamsState`
  (RS-49): a row not `pending` is never claimed again. A call that timed out after it may have reached Teams ends
  `outcome-unknown` and is held aside with no automatic resend (Ruling 6). Throttled, unavailable and bad-data failures
  past the retries are held aside (F-012 FR-005). Send-back re-runs the checks of FR-045 from the row, the hub-user list
  and, for a reminder, the step 1 facts; a stale item is discarded with reason category `source-record-withdrawn`.
- **Needs from F-012 (CR-F032-08)**: its `FailureCategory` gains `outcome_unknown`; the simulated start passes the
  seeded hub users to the hub-user list (it passes `[]` today, **Observed** `scripts/start-background-simulated.ts:95`).

## R-10 The Teams mock (DEC-F032-05, ADR-F032-05)

- **Decision**: a dedicated mock `mocks/teams/` on 127.0.0.1:3458 (**Observed** free, 19 Dec 2026; it was 3455 until F-042's warehouse mock took that port; 3447 is the assistant mock), built
  on F-002's `MockRunManager`, request log, fault modes, status view and seed loader, reading the same contract file as
  CON-04. It replaces the generic `mock-SYS-003` readiness part in `scripts/local-system/system-definition.ts:593-604`.
  It registers the `teams.meeting` intake in F-043's registry (FR-044).

## R-11 The Teams seed and answer key (DEC-F032-13)

- **Decision**: extend F-003's generator with `data/synthetic/teams-items.ts` and `teams-answer-key.ts`; seed content
  types 5, 6 and 28 at `general` only (P-09 counts the rest); replace `PLANT-ACCESS-007` and `FAULT-SYS-003-DUPLICATE`
  at `general` (FR-035); pack `2.31.0` → `2.32.0`. **Base**: `chore/sdd-factory-setup` at `4cde90b3` holds 2.31.0
  (**Observed**); T001 re-reads the base and takes the next minor if another feature merged first.

## R-12 The in-hub list and count (DEC-F032-11)

- **Decision**: rows read newest first as the caller (party-only), each record then read as the caller with F-006's read
  sequence; unreadable rows are dropped. Retention window `notification.listRetentionDays` **Proposal** 30 days (the
  F-035 feed window, reused); count reads at most 200 unread rows (`notification.countReadLimit`), showing "200+" above
  it. The window only hides entries from the list; nothing is deleted (a deletion job
  would be a no-user service use the catalogue does not list). The compliance owner decides the store retention
  period (OI-F032-RETENTION, before sandbox). The capture summary reuses F-018's `countNewItems(reader)`
  (`services/bff/src/capture/inbox-list.ts:59-78`, **Observed**), as the caller.

## R-13 Wording (DEC-F032-12)

- **Decision**: Teams text is the fixed kind label (enum in the contract); no administrator text reaches Teams. In-hub
  text comes from `notification.wording.<kind>` settings built only of placeholders `{whatHappened}`, `{recordKind}`,
  `{date}`, `{title}`; the validator refuses any other text on save (FR-013). F-034's `changeSetting` already writes the
  audit entry with old and new values (**Observed** `services/bff/src/api/setting-change.ts:65`).

## Sources used

As `plan.md` "Sources used".
