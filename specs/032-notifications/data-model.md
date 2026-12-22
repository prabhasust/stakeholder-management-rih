# Data model: Notifications (F-032)

**Stage**: plan (Phase 1). **Source**: spec Key Entities, FR-001 to FR-047; `research.md` R-01 to R-13. One spelling for
every identifier below is used in `plan.md`, the contracts and the tests.

## 1. Vocabulary

| Name | Values | Where defined |
|---|---|---|
| `NotificationKind` | `commitment-reminder`, `position-submitted`, `position-approved`, `position-returned`, `risk-escalated`, `owner-changed` | `packages/notification-rules/kinds.ts`; contracts `notifications-bff.openapi.yaml`, `teams-ports.md` |
| Kind words (Teams text, FR-011) | `Commitment reminder`, `Position waiting for approval`, `Position approved`, `Position returned`, `Risk escalation`, `Relationship owner changed` (one per kind, in that order) | same; `teams-activity-graph.openapi.yaml` `KindWords` |
| `teamsAllowed` | `yes`, `no` | §2 |
| `teamsState` | `pending`, `sending`, `sent`, `not-sent`, `held-aside`, `outcome-unknown`, `discarded` | §2, §5 |
| `notSentReason` | `muted`, `teams-not-allowed`, `not-a-hub-user`, `stale` | §2 |
| Capture summary kind | `capture-waiting`: not a `NotificationKind`; worked out for the list, never stored and never sent to Teams (FR-006) | contract `CaptureSummaryItem`; seed item for FS-NOT-06 |
| Wording placeholders (FR-013) | `{whatHappened}`, `{recordKind}`, `{date}`, `{title}` | `contracts/notification-settings.schema.json` |
| CON-04 operations | `sendNotification` (port name; it calls the Graph operation `sendActivityNotification`), `health`, `capabilities` | `contracts/teams-ports.md`; `teams-activity-graph.openapi.yaml` |
| Rows the job works on | `pending` (to claim), `held-aside` and `outcome-unknown` (send-back only), and `sending` (read only to finish an interrupted run as `outcome-unknown`, never re-sent) | RS-48, RS-49 |
| Connector errors | F-002 `SHARED_ERROR_CATEGORIES`: `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate` (reused); plus `not_allowed` for a recipient not on the hub-user list (the value F-012 already uses) | `connectors/shared/result` |

The spec's words map to these: "not signed in" = `unauthorised`, "not allowed" = `not_allowed` (recipient) or
`forbidden` (target), "timed out" = `timeout`, "bad data" = `bad_data`.

## 2. `srih_notification` (canonical `notification`) — new table in SYS-006 (CR-F032-01)

**Two classes, kept apart (pr feedback 5, item 4).** The privacy data class of both tables is `general-personal`: the rows
are tied to one hub user. That is recorded here and in `privacy-assessment.md` only. The access model's own label for the
two tables is its record kind, `KindClass` in `packages/access-model/vocabulary.ts` (business, report, configuration,
technical, totals), and for both tables it is `business`, as for F-035's party-only tables. The two are different things; no
code uses `general-personal` as a record kind.

One row per event and recipient: the spec's "notification entry" and, through its delivery columns, the Teams "sent
record" (FR-042). It holds references only, no record content (D12).

| Column | Type | Class | Rule |
|---|---|---|---|
| `id` | uuid | general | UUID v5 of `eventKey` + `:` + `recipient` (namespace `NOTIFICATION_NAMESPACE`). Alternate key: a second create is refused, which is the in-hub once-only rule (FR-008) |
| `eventKey` | text ≤ 200 | general | §4. Never holds a title, name or date other than a calendar day in the hub's configured time zone |
| `kind` | `NotificationKind` | general | |
| `recordTable` | `commitment`, `position`, `risk`, `person`, `organisation` | general | |
| `record` | uuid | general | The record's id. Not a lookup column, so the row never widens what the record shows |
| `recipient` | uuid → hub user | general-personal | The one user who may read the row (RS-48) |
| `raisedBy` | uuid → hub user, or null | general-personal | The causing user; null for a reminder (the job raised it) |
| `raisedOn` | date-time | general | The event time (FR-007) |
| `teamsAllowed` | `yes` \| `no` | general | Worked out by the hub at creation (R-06, RS-47), never taken from the caller. Changes only `yes → no`, only by RS-50 (scope change) |
| `teamsState` | `teamsState` | general | Starts `pending`. Changed only by the job identity (RS-49) |
| `notSentReason` | `notSentReason` or null | general | Set with `not-sent` and `discarded` |
| `teamsSentOn` | date-time or null | general | The delivery time (FR-007, NFR-001) |
| `readOn` | date-time or null | general-personal | Changed only by the recipient (RS-48) |
| `scope`, `sensitivity` | common | general | Copied from the record at raise (RS-02 `child-of` style), so row security and the ring-fencing pack treat the row like its record. Changed with the record by RS-50 |

Never: title, description, comment, return comment, name, email, due date, rating, level, field values (FR-011).

**Store rules (records mock copies; real store: CR-F032-01, sandbox hand-off)**

- **RS-47 Writers.** Create: a signed-in user, only when all four hold: `raisedBy` equals the caller; `teamsState` is
  `pending`; the caller may open `record` (as `mayOpen` reads it in that request); and `recipient` is a hub user the
  record names as a recipient (owner, informed or consulted). The caller never sets `teamsAllowed`: the store works it out
  from the record's sensitivity and scope with `teamsAllowedFor` at creation and ignores or refuses a supplied value
  (`teamsAllowed` supplied → refused). A row failing any test is refused and nothing is written. Or the notification job
  identity, only for `kind` `commitment-reminder` with `raisedBy` null (same `recipient` and `teamsAllowed` rules). No
  delete, by any caller or job: retention is OI-F032-RETENTION. No change to any column except those RS-48 to RS-50 name.
- **RS-48 Party-only.** A signed-in user reads only rows whose `recipient` is them and changes only `readOn` on them
  (set once; a repeat keeps the first value). The job identity reads only rows with `teamsState` `pending`, `sending`,
  `held-aside` or `outcome-unknown`, and only `id`, `eventKey`, `kind`, `recordTable`, `record`, `recipient`,
  `raisedOn`, `teamsAllowed`, `teamsState`, `scope`, `sensitivity`. Every other reader is refused.
- **RS-49 Claim.** The job identity changes `teamsState` only by a conditional update with the row's version:
  `pending → sending` (accepted only when `teamsAllowed` is `yes`), `pending → not-sent`,
  `sending → sent | held-aside | outcome-unknown`, `held-aside | outcome-unknown → sending | discarded`. `sending`
  from `held-aside` or `outcome-unknown` is again accepted only when `teamsAllowed` is `yes`. Any other move is refused
  `conflict`. This conditional claim is the single decision point (research R-03).
- **RS-50 Scope change.** The scope-change store action, in its own transaction, sets `teamsAllowed` to `no` and copies
  the new `scope` and `sensitivity` onto every row of the record (and of its children) whose `teamsState` is `pending`,
  `held-aside` or `outcome-unknown`. No other writer changes `teamsAllowed`.

## 3. `srih_notificationchoice` (canonical `notification-choice`) — new table in SYS-006 (CR-F032-01)

| Column | Type | Class | Rule |
|---|---|---|---|
| `id` | uuid | general | UUID v5 of `user` + `kind`; one row per user and kind |
| `user` | uuid → hub user | general-personal | |
| `kind` | `NotificationKind` except `risk-escalated` | general | A row naming `risk-escalated` is refused (FS 6.17) |
| `teams` | boolean | general-personal | |
| `changedOn` | date-time | general | |
| `scope`, `sensitivity` | `hub-wide`, `general` | general | Reference-row values (RS-01) |

- **RS-51 Own choices.** A signed-in user creates, reads and changes only their own rows. The job identity reads only
  `user`, `kind` and `teams` of the recipients of rows it is sending. A user with no row for a kind gets the F-034
  default (research R-07).

## 4. Event keys and recipients

| Kind | `eventKey` | Raised by | Recipients | Not notified when |
|---|---|---|---|---|
| `commitment-reminder` | `reminder:<commitmentId>:<day>` (the day in the hub's configured time zone) | the job, from `dueRemindersOn(day)` (listed SYS-006 read) | `Reminder.recipients` (owner; informed and, after CR-F032-03 and OI-F032-CONSULTED, consulted users for `overdue`) | F-021 filters by `mayOpen`; not a hub user (job) |
| `position-submitted` | `position:<positionId>:<versionId>:submitted:<submissionNumber>` | F-022 store action, as the author | the named approver | not a hub user, may not open (counted) |
| `position-approved` / `position-returned` | `position:<positionId>:<versionId>:<approved\|returned>:<submissionNumber>` | F-022 store action, as the approver | the version's authors and the position's `responsiblePerson`, once each | same |
| `risk-escalated` | `escalation:<escalationEventId>` (F-023's id, reused) | F-023 change set, as the escalating user | the event row's `recipients` | F-023 already leaves out who may not open (its `notNotifiedCount`) |
| `owner-changed` | `owner-change:<stakeholderId>:<stakeholderVersionAfter>` | F-014 change set, as the changing user | the old and the new primary owner | same as positions; a secondary change raises nothing |

`notificationRowsFor(event, causingUser)` (`services/bff/src/notifications/raise.ts`) is the one builder for the four
event-driven kinds: hub-user check (F-012 `HubUserDirectory`, fail closed), `accessOfNamedUser` + `mayOpen`,
de-duplication, `teamsAllowedFor`. It returns the rows and `notNotifiedCount`, never who was left out.

## 5. Teams delivery states (`teamsState`)

```text
pending --(claim, teamsAllowed yes)--> sending --(204)--> sent
pending --(teamsAllowed no | muted | not a hub user)--> not-sent
sending --(throttled / unavailable / bad_data after retries)--> held-aside
sending --(timeout after the request may have reached Teams)--> outcome-unknown   (held aside; no automatic resend)
sending --(found at start-up recovery: the run that claimed it was interrupted)--> outcome-unknown
held-aside | outcome-unknown --(administrator send-back: checks again; teamsAllowed yes)--> sending
held-aside | outcome-unknown --(administrator discard, or the send-back check finds it stale)--> discarded
```

The in-hub entry exists in every state (FR-042). A `risk-escalated` row held aside is still in the recipient's list.

## 6. Settings (`srih_setting`, F-034's catalogue)

| Key | Value | Default | Owner of the definition |
|---|---|---|---|
| `notification.default.<kind>` | F-034 channel values | as F-034 (FS 6.17) | F-034, reused; F-032 reads "includes Teams" only |
| `risks.escalationContacts.<level>` | F-023 schema | none | F-023, reused |
| `commitment.reminders` | F-021 schema | `{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}` | F-021, reused |
| `notification.reminderTimes` | `{"dueInDays":"HH:MM","dueTomorrow":"HH:MM","dueToday":"HH:MM","overdue":"HH:MM"}` in the hub's configured time zone | `09:00` each (P-07) | **new** (CR-F032-07, F-034 catalogue) |
| `notification.ringFencedScopes` | list of scope values | `["retail-facing"]` (**Proposal**, OI-F032-RESTRICTED) | **new** |
| `notification.wording.<kind>` (camel case: `commitmentReminder`, `positionSubmitted`, `positionApproved`, `positionReturned`, `riskEscalated`, `ownerChanged`; F-034's key pattern allows no hyphen) | text of placeholders only (`{whatHappened}`, `{recordKind}`, `{date}`, `{title}`), ≤ 200 | one fixed template per kind | **new** |
| `notification.listRetentionDays` | integer 1 to 90 | 30 (**Proposal**, P-01) | **new** |
| `notification.countReadLimit` | integer 1 to 200 | 200 | **new** |

Schema: `contracts/notification-settings.schema.json`. An unreadable value fails closed: no reminder (F-021 R-1), every
scope ring-fenced, the built-in wording, retention 1 day, count limit 1.

## 7. Connector forms (CON-04)

Hub form in (`contracts/teams-ports.md`): `{ recipient: hub user id, kind: NotificationKind, requestId }`. Vendor form
out: `ActivityNotification` of the Graph slice. The mapping (`connectors/teams/mapping.ts`) is the only place they
meet: `kind → previewText.content` and `templateParameters[0].value` (kind words), `recipient → userId`, the fixed
`topic` from settings. Nothing else crosses. The data-class filter drops any field above `general` except `userId`
(OI-02).

## 8. Teams seed and answer key (CR-F032-09)

Seed file `data/synthetic/seeds/sys-003.json` (profile `contracts/teams-seed.schema.json` of F-003's mock-seed schema):

| Item | Content type | Count (minimum, Story 8 scenario 8) | Class |
|---|---|---|---|
| Activity notification per FS-NOT-01 step (7 days, 1 day, on the day, overdue) | 28 | 4 | general |
| FS-NOT-02, FS-NOT-03 approved, FS-NOT-03 returned, FS-NOT-04, FS-NOT-07 | 28 | 5 | general |
| FS-NOT-06 (capture waiting, matching pack capture items) | 28 | 1 | general |
| Meeting with transcript (types 5, 6), at or below general only | 5, 6 | as the pack holds at `general`; the rest counted (P-09) | general |
| CON-04 access plant (replaces `PLANT-ACCESS-007`) | plant | as many as the pack (1 today) | general |
| Fault fixtures (duplicate, malformed) | fixture | 2 | general |

Every item carries F-003's record fields (reused, not renamed; `contracts/teams-seed.schema.json`): `scope`,
`sensitivity`, `responsiblePersonId` (the spec's "responsible person"), `permittedViewers` ("who may see it"),
`dateOffset` (offset from T), `simulatedMarking` with the file-level `marker` `SIMULATED DATA`, `realInterfaceForm` (the
Graph body) and `mockSeedForm` (the seed form). The F-032 fields `itemKind`, `contentType` and `recipient` sit inside
`mockSeedForm`, which F-003 leaves open, so F-003's record gains no column. The seed's notification items use the six
`NotificationKind` values and `capture-waiting` for the FS-NOT-06 item.
Answer-key entries (`contracts/teams-answer-key.schema.json`): backend `SYS-003`, recipient, and for each connector
test that uses the item its expected result; plants name the seeded user who may see and one who may not; fixtures
name the expected error.

## 9. Validation rules (summary)

| Rule | Where | Refusal |
|---|---|---|
| Risk escalation cannot be turned off | BFF `saveMyNotificationChoices`; RS-51 | 400 `kind` `risk_escalation_fixed` |
| Wording only of placeholders | settings validator | 400 `value` |
| Recipient must be a hub user | `raise.ts`, the job, CON-04 | counted; CON-04 `not_allowed` |
| Row is the caller's own | RS-48 | 404 (one body) and a security-log entry |
| `teamsAllowed` never `no → yes` | RS-50 | `conflict` |

## Sources used

As `plan.md` "Sources used".
