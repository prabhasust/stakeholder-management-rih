// The `commitment-reminders-check` job (F-021 FR-016, NFR-AVL-11; CR-F021-06): once a day, and when job control runs it now, it
// works out which reminders are due today and for whom, with `dueRemindersOn` from packages/commitment-rules.
//   - It SENDS NOTHING: no notification sink is given to it. F-032 delivers (OI-F021-07).
//   - Its result holds counts only: reminders and recipients. Never a title, a name or an id.
//   - An unreadable schedule raises one support alert and ends the run with no reminders (a run that ended that way is "done",
//     because the check ran; the alert is how support learns).
import { randomUUID } from "node:crypto";
import { canberraDateOf, dueRemindersOn } from "../../../../packages/commitment-rules";
import { StoreCallFailed } from "../adapters/dataverse-store-call";
import type { FailureCategory, ItemOutcome, Job, Schedule, WorkItem } from "../domain/job";
import type { CommitmentReminderSourceFactory } from "../domain/ports/commitment-reminder-source";
import type { SupportAlertSink } from "../domain/ports/support-alert-sink";

export const COMMITMENT_REMINDERS_CHECK_JOB_ID = "commitment-reminders-check";

/** The words the integration catalogue's CON-08 row holds for this one service use (DEC-F021-01). */
export const REMINDER_READ_LISTING = "the commitment reminder read";

export interface CommitmentRemindersCheckDependencies {
  sources: CommitmentReminderSourceFactory;
  alerts: SupportAlertSink;
  now: () => Date;
}

const FAILURE_CATEGORIES: readonly FailureCategory[] = [
  "unauthorised", "forbidden", "not_found", "conflict", "throttled", "unavailable", "timeout", "bad_data", "duplicate", "not_allowed", "log_unavailable", "refused", "outcome_unknown",
];
const categoryOf = (error: unknown): FailureCategory =>
  error instanceof StoreCallFailed && (FAILURE_CATEGORIES as readonly string[]).includes(error.category) ? (error.category as FailureCategory) : "unavailable";

const done = (result: unknown): ItemOutcome => ({ status: "done", result, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 });

export function createCommitmentRemindersCheckJob(dependencies: CommitmentRemindersCheckDependencies, schedule: Schedule): Job {
  const { sources, alerts, now } = dependencies;
  return {
    jobId: COMMITMENT_REMINDERS_CHECK_JOB_ID,
    schedule,
    connectors: ["CON-08"],
    identityByConnector: { "CON-08": "service" },
    listedServiceUseByConnector: { "CON-08": REMINDER_READ_LISTING },

    // One item for each run: the check works out today's answer afresh, so "run now" after a schedule change sees the change.
    // It stores and sends nothing, so asking twice in a day does no harm. The item names its day for `handleItem`.
    async collectItems(context): Promise<WorkItem[]> {
      return [{
        itemRef: `${COMMITMENT_REMINDERS_CHECK_JOB_ID}:${canberraDateOf(now())}:${context.runId}`, jobId: COMMITMENT_REMINDERS_CHECK_JOB_ID, state: "pending",
        scope: "hub-wide", sensitivity: "general", dataClass: "general", attempts: 0,
      }];
    },

    async handleItem(item, context): Promise<ItemOutcome> {
      const day = item.itemRef.split(":")[1];
      let answer;
      try {
        answer = await dueRemindersOn(day, await sources.openForRun());
      } catch (error) {
        return { status: "failed", category: categoryOf(error), retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 };
      }
      if (!answer.scheduleReadable) {
        // The schedule is a setting a person must fix, so support is told once and the run ends with no reminders.
        // ASSUMPTION: F-012's alert category list has no "configuration" (the F-012 contract is another feature's); "bad_data" is the
        // nearest it holds: the setting's value is unusable. See implementation-notes.md.
        await alerts.raise({ alertId: randomUUID(), jobId: COMMITMENT_REMINDERS_CHECK_JOB_ID, runId: context.runId, occurredAt: now().toISOString(), failureCategory: "bad_data" });
        return done({ day, scheduleReadable: false, reminders: 0, recipients: 0 });
      }
      const recipients = answer.reminders.reduce((total, reminder) => total + reminder.recipients.length, 0);
      return done({ day, scheduleReadable: true, reminders: answer.reminders.length, recipients, notReminded: answer.notRemindedCount });
    },
  };
}
