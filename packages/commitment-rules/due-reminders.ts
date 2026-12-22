// Which reminders are due on a Canberra day, and to whom (F-021 FR-013 to FR-016; contracts/commitment-reminders.md). Pure:
// the inputs come through `ReminderSource`, nothing is stored and nothing is sent (F-032 sends). The same day with the same
// store state gives the same answer (FR-014, NFR-INT-03).
import { readReminderSchedule, type ReminderSchedule } from "./reminder-schedule";
import { isOpenStatus, type CommitmentStatusValue } from "./due-state";

/** One commitment as the rule needs it. Nothing else is read for a reminder. */
export interface ReminderCommitment {
  id: string;
  /** Read only when sensitivity is general (the two-step read, DEC-F021-01); null otherwise. */
  title: string | null;
  /** "YYYY-MM-DD". */
  dueDate: string;
  /** "YYYY-MM-DD". A reminder day before it is never made up. */
  dueDateSetOn: string;
  status: CommitmentStatusValue;
  removal: "archived" | "soft-deleted" | null;
  sensitivity: "general" | "sensitive" | "restricted";
  /** Hub user id of the responsible person. */
  owner: string;
  /** Hub user ids. */
  informed: readonly string[];
  /** Hub user ids. F-032 (CR-F032-03, FS-COM-02): from the overdue step on, a consulted user is reminded like an informed one. Left out means none. */
  consulted?: readonly string[];
  /** The commitment's scope, so the notification job can tell whether Teams may be told (F-032 R-06). */
  scope?: string;
}

/** Where the rule gets its inputs. The background adapter reads them under the one listed service use. */
export interface ReminderSource {
  /** The setting row's text, or undefined when there is no row or it could not be read. */
  scheduleText(): Promise<string | undefined>;
  /** Commitments whose due date is within 60 days either side of `day`. The rule drops the closed and removed ones. */
  commitmentsAround(day: string): Promise<readonly ReminderCommitment[]>;
  /** Whether this hub user, with their access now, may open the commitment. */
  mayOpen(hubUserId: string, commitment: ReminderCommitment): Promise<boolean>;
}

export type ReminderKind = "due-in-days" | "due-tomorrow" | "due-today" | "overdue";

export interface Reminder {
  commitmentId: string;
  /** "/my-commitments/<id>". */
  path: string;
  /** null unless the commitment is general (security lead, plan gate feedback 1). */
  kind: ReminderKind | null;
  /** Days before (positive) or after (negative) the due date; 0 on the day. null unless general. */
  days: number | null;
  /** null unless general. */
  title: string | null;
  /** null unless general. */
  dueDate: string | null;
  /** Hub user ids only: never names or emails. */
  recipients: readonly string[];
  /**
   * F-032 (CR-F032-03): the commitment's own sensitivity and scope, never null, so the notification job can set whether Teams may be told. They
   * are labels, not content. A sensitivity that is not one of the three levels is given as `restricted`, and a missing scope as an empty text.
   */
  sensitivity: "general" | "sensitive" | "restricted";
  scope: string;
}

export interface ReminderAnswer {
  /** The Canberra day asked. */
  day: string;
  scheduleReadable: boolean;
  reminders: readonly Reminder[];
  /** Named users left out of the whole answer because they may not open the commitment. Never says who or which. */
  notRemindedCount: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Whole days from `from` to `to`, both "YYYY-MM-DD". Worked out in UTC so no clock or zone is involved. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** The kind of reminder due `daysPast` days after the due date (negative: before it), or null when none is due. */
function kindOn(daysPast: number, schedule: ReminderSchedule): ReminderKind | null {
  if (daysPast <= 0 && schedule.offsetsDays.includes(daysPast)) {
    if (daysPast === 0) return "due-today";
    return daysPast === -1 ? "due-tomorrow" : "due-in-days";
  }
  const every = schedule.overdueEveryDays;
  return daysPast > 0 && every !== null && daysPast % every === 0 ? "overdue" : null;
}

/**
 * Who the reminder is for before access is checked: the owner, and the informed users and the consulted users once it is overdue (F-032 A-03:
 * a consulted user is treated as informed). Each once, in that order.
 */
const wantedRecipients = (commitment: ReminderCommitment, kind: ReminderKind): string[] =>
  [...new Set([commitment.owner, ...(kind === "overdue" ? [...commitment.informed, ...(commitment.consulted ?? [])] : [])])];

const SENSITIVITIES: readonly string[] = ["general", "sensitive", "restricted"];
/** The commitment's sensitivity as one of the three levels; anything else counts as the strictest. */
const levelOf = (value: string): "general" | "sensitive" | "restricted" => (SENSITIVITIES.includes(value) ? value as "general" | "sensitive" | "restricted" : "restricted");

const byDueDateThenIdThenKind = (first: { dueDate: string; reminder: Reminder; kind: ReminderKind }, second: typeof first) =>
  first.dueDate.localeCompare(second.dueDate) || first.reminder.commitmentId.localeCompare(second.reminder.commitmentId) || first.kind.localeCompare(second.kind);

/** The reminders due on `day`. An unreadable schedule gives `scheduleReadable: false` and no reminder (FR-016). */
export async function dueRemindersOn(day: string, source: ReminderSource): Promise<ReminderAnswer> {
  const schedule = readReminderSchedule(await source.scheduleText());
  if (schedule === null) return { day, scheduleReadable: false, reminders: [], notRemindedCount: 0 };

  const found: Array<{ dueDate: string; reminder: Reminder; kind: ReminderKind }> = [];
  let notRemindedCount = 0;
  for (const commitment of await source.commitmentsAround(day)) {
    if (!isOpenStatus(commitment.status) || commitment.removal !== null) continue;
    if (day < commitment.dueDateSetOn) continue;
    const kind = kindOn(daysBetween(commitment.dueDate, day), schedule);
    if (kind === null) continue;

    const recipients: string[] = [];
    for (const user of wantedRecipients(commitment, kind)) {
      if (await source.mayOpen(user, commitment)) recipients.push(user); else notRemindedCount += 1;
    }
    if (recipients.length === 0) continue;

    // Only a general commitment carries more than its reference and link; anything else, including a value that is not one of the three levels, is treated as above general.
    const general = commitment.sensitivity === "general";
    found.push({
      dueDate: commitment.dueDate, kind, reminder: {
        commitmentId: commitment.id, path: `/my-commitments/${commitment.id}`,
        kind: general ? kind : null, days: general ? daysBetween(day, commitment.dueDate) : null,
        title: general ? commitment.title : null, dueDate: general ? commitment.dueDate : null, recipients,
        sensitivity: levelOf(commitment.sensitivity), scope: commitment.scope ?? "",
      },
    });
  }
  return { day, scheduleReadable: true, reminders: found.sort(byDueDateThenIdThenKind).map((one) => one.reminder), notRemindedCount };
}
