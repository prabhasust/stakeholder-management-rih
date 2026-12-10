# CR-F021-06 — Background service (F-012): the commitment reminder check job

**Status**: Proposed (G3); **conditional on DEC-F021-01 option A**, so it is not built until that decision is recorded.
Decision DEC-F021-07 (architect as F-012 owner; security lead). **Owning feature**: F-012 (merged).

## Why
FR-016 asks for the reminder answer to be available to the background service, under its service identity, and
served when started (P10). Today:
- every job declares `connectors` and `identityByConnector`, and `findIdentityProblems` refuses a service use that the
  catalogue does not list (`services/background/src/domain/job.ts:76-108`);
- the store call refuses a service identity for CON-08 (`services/background/src/adapters/dataverse-store-call.ts:10`).

All of this is **Observed**.

## Change
1. **Store call**: `dataverse-store-call.ts` accepts the one listed reminder-check use (DEC-F021-01). The context is
   read-only, and its fields are as CR-F021-01 F.
2. **Reader**: a new port `CommitmentReminderSource` (domain), with an adapter over CON-08 that reads, in two steps
   (`title` only for a `general` commitment; DEC-F021-01 option A, narrowed):
   - open, active commitments with a due date in [day − 60, day + 60];
   - the `informed` targets of those commitments;
   - the `commitment.reminders` row;
   - the named users' groups, through the existing access-decision source port (`domain/ports/access-decision-source.ts`).
3. **Job**: `jobs/commitment-reminders-check.ts` (job id `commitment-reminders-check`, daily, also run by job control's
   "run now"). It calls `dueRemindersOn(today, source)` from `packages/commitment-rules`.
   - It records in run history only the counts: reminders and recipients by kind.
   - **It sends nothing**: no `NotificationSink` (F-032 adds delivery).
   - An unreadable schedule raises `SupportAlertSink.raise({failureCategory: "configuration", …})`
     (`domain/ports/support-alert-sink.ts:24-26`), and the run ends with no reminders.
4. **Served**: the job's control is under F-012's served `job-control.openapi.yaml`
   (`scripts/local-system/served-contracts.ts:32`). No new HTTP surface.

## Tests
TS-18: the check job through the start command and job control, with the answer compared with the answer key for T.
It also covers:
- a user token refused;
- every field outside the list refused by the mock (RS-23);
- the unreadable schedule raises one alert and returns no reminder;
- nothing is sent.

TS-38: F-012's suites.

## Rollback
Revert with F-021. The job and the listed use go away. F-032, if merged by then, must be reverted first.
