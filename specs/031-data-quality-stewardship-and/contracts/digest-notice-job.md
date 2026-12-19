# Contract — weekly digest notice job (FR-016, FR-020, FR-022; ADR-F031-04; CR-F031-01, CR-F031-11)

> **Not built in this build (DEC-F031-01 open), 2026-12-15.** This job, its outbox and its inputs are not built: no service
> credential, no copy of the group-to-role mapping, no no-user settings read. FR-016, FR-020, FR-022 and SC-008 are
> not met in this build. See ADR-F031-07 and the addendum in `plan.md`. The text below is kept for the owner.

**Ready for review.** No user calls this. It is a job of F-012's background service (`services/background`), with id
`weekly-digest-notices`, implementing F-012's `Job` interface (`services/background/src/domain/job.ts`, **Observed**). It
reads **no business record** and sends nothing: it puts one **notice request** per due user per digest week into an
outbox that F-032 drains (OI-02). Written for CR-F031-01 **option B**; the parts that change under option A are marked
⟨A⟩.

## DNJ-01 When it runs

- `Schedule`: `{ anchor: <service start, rounded down to the minute>, everyMinutes: 5 }`. Each run looks for users whose
  digest time has come and who have no notice for that digest week, so a notice is requested within 5 minutes of its
  time (NFR-PERF-08), whatever the user's day and across daylight-saving changes.
- After a stop, F-012 runs the job once at start-up (`Scheduler.onStartup`); only each user's **latest** digest week is
  considered, so a missed user gets one notice, and no more (A-08, FR-020).
- In simulated mode the scenario engine's `tick` starts a run at once through the hub job trigger
  `weekly-digest-notices` (`scripts/hub-job-triggers.ts` `extra`, CR-F031-09); the run history shows
  `startedBy: manual` (Story 6 scenario 15). Job control's `POST /api/job-control/v1/jobs/weekly-digest-notices/runs`
  does the same for a hub administrator (F-012, unchanged).

## DNJ-02 What it reads (no user present)

| Input | Through | Identity | Fields, nothing more |
|---|---|---|---|
| Group-to-role mapping `identity.hubGroupRoles` | CON-08 `readNoUserSettings` (CR-F031-01) | `NoUserSettingsCallContext` (listed use "the no-user settings read"; mock persona `records-no-user-settings`, RS-45) | `srih_setting` key and value of that row |
| Default day and time `notification.digest.dayAndTime`; default channel `notification.digest.defaultChannel` | same call | same | key and value |
| Digest choices | CON-08 `readDigestChoices` | same | `srih_digestchoice` `user`, `channel`, `day` of active rows |
| Hub-group members and account state | CON-01 `listGroupMembers` for each group named in the mapping (F-009's `PickupDirectory` read, reused) | the service, read-only (catalogue SYS-001 `acts_as: service, read-only`; `Directory.Read.All`, approved, no new scope; OI-08) | object id, `accountEnabled` |

Never read: any person, organisation, interaction, issue, position, commitment, link, assignment, document or history;
the environment profile's `hubGroupRoles` copy (FR-016). ⟨A⟩ Under option A the first three rows come from the copies
the backend forwards (CR-F031-01 option A), and the job makes no CON-08 call.

`Job` declaration: `connectors: ["CON-01", "CON-08"]`, `identityByConnector: { "CON-01": "service", "CON-08": "service" }`,
`listedServiceUseByConnector: { "CON-08": "the no-user settings read" }` (accepted at start-up only while the
catalogue's CON-08 row holds those words, F-012 FR-003).

## DNJ-03 Who is due a notice

1. Settings unusable (a key missing, unreadable, or failing its F-034 definition; the mapping failing F-006's
   `checkSettings`) or the directory unreadable → **no item**; one support alert (`bad_data` or `unavailable`, no
   content); the next 5-minute run tries again (A-10, Edge case "cannot be read by the job").
2. **Holders** = `businessRoleHoldersOf(accounts, hubGroupRoles)` (F-034 `services/bff/src/admin/usage-marks.ts`, reused):
   enabled accounts whose hub groups give SRIH Engager, Relationship Owner, S&E Lead, Approver, Data Steward or
   Executive. A user whose only roles are hub administrator, compliance reviewer or support administrator is never a
   holder (FR-016, Story 6 scenario 11). A leaver (disabled, or in no hub group) is never a holder (Edge case).
3. For each holder: `day` = their choice's day, else the default day; `channel` = their choice's channel, else the
   default channel; `digestTime` = the latest `{day} {time}` in Canberra time (Australia/Sydney) not after now;
   `digestWeek` = ISO week of the Canberra date of `digestTime` (`packages/data-quality-rules` `digestTimeOf`,
   `digestWeekOf`; shared with the digest door).
4. One `WorkItem` per holder: `itemRef = "weekly-digest-notices:<hubUserId>:<digestWeek>"`, `scope: hub-wide`,
   `sensitivity: general`, `dataClass: general-personal` (the recipient id). F-012 keeps an itemRef's result once
   (FR-006), so a repeat run, a retry or a choice changed later in the same week never adds a second notice
   (FR-020; "at most one a week").

## DNJ-04 The notice request (what the outbox holds; what a test observes)

| Field | Value | Class |
|---|---|---|
| `requestKey` | the itemRef | general-personal |
| `recipient` | the holder's directory object id (their own work account; F-032 resolves the address in the organisation's directory) | general-personal |
| `channel` | `teams` \| `email` | general-personal |
| `digestWeek` | `YYYY-Www` | general |
| `text` | exactly `Your weekly digest is ready. Open it in the hub.` | general |
| `link` | the digest page address, the same for every user: the web app's published address from the environment profile + `/digest` | general |
| `requestedAt` | time of the request | general |

No name, record data, count, title or field value (FR-022, SC-009). Before `request`, the recipient passes F-012's
`RecipientGuard` (hub users only, fails closed); a refused recipient is counted, never named. The port
`NoticeRequestOutbox.request(notice)` is idempotent on `requestKey`. Simulated adapter: in memory, with
`list()` for tests and the scenario engine's check step. Durable adapter: F-011 with F-012 DEC-F012-02 (hand-off).
Nothing is written or sent by AI (FR-023).

## DNJ-05 Item outcome and failure

- `done` with result `{ digestWeek, channel }` (no recipient in the result or any log line; F-012 safe log).
- The outbox refuses or is down for one user → that item `failed` with the category; the run continues with the other
  users; F-012 retries the item and, past its retry limit, holds it aside and raises one support alert naming the job,
  never the user or any record (FR-020, Story 6 scenario 13). `alertNamesItem: false`.
- Run result: counts only (`holders`, `requested`, `alreadyRequested`, `refusedRecipients`).

## DNJ-06 The digest link

`GET /digest` in the web app opens `getWeeklyDigest` (`data-quality-bff.openapi.yaml`) after sign-in. The page is the
same from the profile page's **Your weekly digest** (FR-021).

## DNJ-07 Evidence

Simulated: TS-27 to TS-32 (`test-strategy.md`). The records mock's request log shows **no** call from the job except
`readNoUserSettings` and `readDigestChoices` under the no-user persona (option B) ⟨A: no call at all⟩ (Story 6
scenario 2). Sandbox (a person): the real store's security role for the no-user identity refuses every other table and
column (OI-F031-02).
