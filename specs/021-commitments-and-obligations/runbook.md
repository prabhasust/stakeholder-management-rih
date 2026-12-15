# Run book — F-021 Commitments and obligations

**Ready for review.** F-021 adds no cloud resource, so this is a run book for the product, not for hosting (hosting is F-011).
Every step below can be run against the local system (`npm run start:local`, simulated mode). **Observed** marks a step a test
runs in this branch; **Inferred** marks a step I read from the code and did not run.

## 1. What runs, and what to watch

| Part | What it is | Where |
|---|---|---|
| The commitment doors | 15 operations under `/api/v1/commitments` in the backend-for-frontend | `services/bff/src/api/commitment-*.ts` |
| The screens | list and board, a commitment's page, the form, the removed list, Home's hero line and "Due soon" card, and the person and organisation "Commitments" tab | `apps/web/src/features/commitments/` |
| The reminder check | the background service's job `commitment-reminders-check`; it works out the day's reminders and **sends nothing** (delivery is F-032) | `services/background/src/jobs/commitment-reminders-check.ts` |

**Monitoring (Observed, T106).** Each door call writes one JSON line to the backend's standard output:
`{"source":"commitment-door","operation":"getCommitment","outcome":"ok","requestId":"…","correlationId":"…"}`.
`outcome` is `ok`, `problem` (with `problem` naming the kind, such as `not_found`), `not_built` or `failed`. A line holds no title,
description, note, name, record id or query. Follow one request through the logs by its `requestId`, which is also the id in F-006's
access log and in the error the user sees. Watch for a rise in `failed` and in `problem` lines of kind `unavailable`.

## 2. Run the reminder check now (job control)

**Observed** by `tests/system/commitment-served.test.ts` ("an administrator lists the reminder check in job control and starts it now").

1. Sign in as an administrator (`hub_administrator` or `support_admin`). Any other user is refused (401 or 403).
2. `GET /api/job-control/v1/jobs` lists `commitment-reminders-check`.
3. `POST /api/job-control/v1/jobs/commitment-reminders-check/runs` with an `Idempotency-Key` header starts a run.
4. `GET /api/job-control/v1/jobs/commitment-reminders-check/runs` lists the runs, and `GET /api/job-control/v1/runs/<runId>` reads
   one. A run that worked is `succeeded` with one item done. The record holds **counts only**: the day, whether the schedule was
   readable, the number of reminders and of recipients. It never holds a title or a name.

## 3. The support alert

When the reminder schedule setting (`commitment.reminders`) is missing, is not JSON, or breaks its schema, the check works out **no
reminder** for that run, raises **one** support alert, and ends as `succeeded` (the check ran; the alert is how support learns).
Users see no error (FR-016, NFR-AVL-11). **Observed** by `tests/system/commitment-reminder-schedule.test.ts` and
`tests/unit/commitment-logging.test.ts`.

- **Meaning:** the alert's `failureCategory` is `bad_data`, and its `runId` is the run's correlation id. F-012's list of categories has
  no "configuration" category, so `bad_data` is the nearest: the setting's value is unusable (see the notes, ASSUMPTION).
- **Fix:** an administrator saves a valid schedule in the settings page (the offsets are whole days from -60 to 0 and `overdueEveryDays`
  is a positive whole number or null), then runs the check now (step 2) and sees no new alert.

## 4. Rollback

1. If F-032's reminder reader has merged, revert it first. It reads the check's answer through `dueRemindersOn` and nothing else.
2. Revert the F-021 merge commits together with the ten change requests that came with them, each on a merged feature (plan.md,
   "Ten change requests"): CR-F021-01 on F-005, -02 on F-006, -03 on F-014, -04 on F-010, -05 on F-051, -06 on F-012 (only if
   DEC-F021-01 was taken), -07 on backend routing, -08 on F-023, -09 on F-050 and -10 on F-048. They are in the same merge, so one
   revert takes them out. **Inferred** from the plan.
3. Rebuild the local pack as it was before F-021: `npm run generate` rebuilds pack 2.14.0 (then `npm run validate`).
4. Run `npm test` and `npm run test:e2e` once to see the other features are as they were. The commitments page then answers "not
   built" and Home has no commitment hero line or card.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/021-commitments-and-obligations/plan.md` (rollback, §18) | as in the branch | not computed |
| `services/bff/src/job-control/relay.ts` | as in the branch | not computed |
