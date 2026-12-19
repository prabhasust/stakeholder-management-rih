// The reminder step of the `notification-send` job (F-032 T101; FR-002, FR-007, FR-008, FR-016; DEC-F032-10, research R-05).
// Every run it asks F-021's one rule, `dueRemindersOn`, which reminders are due on today's Canberra day, through the listed two-step read, and
// writes one notification row for each recipient whose step time has come. The same rule gives the same answer all day, and a row's id is made
// from the commitment, the day and the person, so a rerun, a restart or a second minute of the same day creates no second row: the store refuses
// the repeat (`conflict`) and that is read as "already raised" (FR-008).
//
// What it reads and writes is only what the catalogue lists for the notification delivery use: the commitment facts of the reminder read, and
// srih_notification rows for commitment reminders. It never reads a description, a closure note, a link or a history, and a title only for a
// general commitment (the reader's step 2). The row it writes holds the commitment's id, never its title; the store works out `teamsAllowed`
// from the commitment itself (RS-45), so nothing about sensitivity or scope is sent from here.
import { canberraDateOf, canberraTimeOf, dueRemindersOn } from "../../../../packages/commitment-rules";
import { readReminderTimes, type ReminderTimes } from "../../../../packages/access-model/setting-validators";
import { notificationRowId, reminderEventKey } from "../../../../packages/notification-rules/event-keys";
import type { ReminderKind } from "../../../../packages/commitment-rules";
import type { CommitmentReminderSourceFactory } from "../domain/ports/commitment-reminder-source";
import type { NewReminderRow, NotificationRowStore } from "../domain/ports/notification-delivery";
import type { SafeLogger } from "../domain/safe-log";

/** What the reminder step needs besides the row store. */
export interface ReminderRaisingDependencies {
  /** The listed reminder read, made afresh for each run so an administrator's change of access applies to the next one. */
  sources: CommitmentReminderSourceFactory;
  /** The clock. A test gives a fixed one so a step's time can be reached on purpose. */
  now: () => Date;
  /**
   * The text of `notification.reminderTimes`, or undefined for the catalogue default. ASSUMPTION: the notification delivery use lists no read of
   * the settings, so the job takes the default; an administrator's changed time is seen once that read is listed (recorded as an open question).
   */
  timesText?: () => string | undefined;
}

const STEP_OF_KIND: Record<ReminderKind, keyof ReminderTimes> = {
  "due-in-days": "dueInDays", "due-tomorrow": "dueTomorrow", "due-today": "dueToday", overdue: "overdue",
};

/** The earliest of the four step times, "HH:MM" strings compared as text (they are zero-padded). */
const earliestOf = (times: ReminderTimes): string => [times.dueInDays, times.dueTomorrow, times.dueToday, times.overdue].sort()[0];

export interface RaiseSummary {
  /** Rows made in this call. */
  created: number;
  /** Rows the store already held (a rerun, a restart). */
  alreadyRaised: number;
  /** Rows the store would not take for any other reason. Logged by category only. */
  failed: number;
}

/**
 * Raises today's due reminders whose step time has come. An unreadable schedule or an unreadable times setting raises nothing (fail closed,
 * FR-016). A reminder whose kind is hidden (a commitment above general) uses the earliest step time, as research R-05 says.
 */
export async function raiseDueReminders(
  dependencies: ReminderRaisingDependencies, rows: NotificationRowStore, log: SafeLogger,
): Promise<RaiseSummary> {
  const summary: RaiseSummary = { created: 0, alreadyRaised: 0, failed: 0 };
  if (rows.createReminder === undefined) return summary;
  const now = dependencies.now();
  const times = readReminderTimes(dependencies.timesText?.());
  if (times === null) return summary;
  const day = canberraDateOf(now);
  const time = canberraTimeOf(now);
  // No step time has come yet today: nothing can be raised, so the store is not read at all (the job runs every minute).
  if (time < earliestOf(times)) return summary;

  const answer = await dueRemindersOn(day, await dependencies.sources.openForRun());
  if (!answer.scheduleReadable) return summary;
  for (const reminder of answer.reminders) {
    const stepTime = reminder.kind === null ? earliestOf(times) : times[STEP_OF_KIND[reminder.kind]];
    if (time < stepTime) continue;
    const eventKey = reminderEventKey(reminder.commitmentId, day);
    for (const recipient of reminder.recipients) {
      const row: NewReminderRow = { id: notificationRowId(eventKey, recipient), eventKey, record: reminder.commitmentId, recipient, raisedOn: now.toISOString() };
      const made = await rows.createReminder(row);
      if (made.created) summary.created += 1;
      else if (made.category === undefined) summary.alreadyRaised += 1;
      else {
        summary.failed += 1;
        log.info("notification.reminder-not-raised", { outcome: made.category });
      }
    }
  }
  return summary;
}
