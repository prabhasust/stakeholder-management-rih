// F-021 T046 (TS-15; FR-014, NFR-INT-03, SYN-KEY-04): the reminder rule against the answer key. For every commitment the key
// lists reminders for, under the default and the changed schedule, on every day from T-1 to T+21, the reminders the rule gives
// are those the key gives, and a day the key lists nothing for gives nothing. The key was worked out from the commitment plan
// with its own copy of the rules (data/synthetic/commitment-answer-key.ts), never from the hub's code.
import { describe, expect, it } from "vitest";
import { dueRemindersOn, type ReminderCommitment } from "../../packages/commitment-rules";
import { commitmentKey, commitmentLayout } from "../support/commitment-doors";

const key = commitmentKey();
const layout = commitmentLayout();
const dayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString().slice(0, 10);
const WINDOW = Array.from({ length: 23 }, (_, index) => dayOf(index - 1));

/** The cases the key gives reminders for, each with the schedule's answers. */
const casesWithReminders = [...new Set(key.entries.filter((entry) => entry.reminders !== undefined && !entry.caseId.startsWith("COM-SCHED-")).map((entry) => entry.caseId))];

function reminderCommitmentOf(caseId: string): ReminderCommitment {
  const laid = layout.commitments.find((candidate) => candidate.caseId === caseId)!;
  return {
    id: laid.id, title: laid.sensitivity === "general" ? laid.title : null, dueDate: laid.dueDate, dueDateSetOn: laid.dueSetOn, status: laid.status,
    removal: laid.removal, sensitivity: laid.sensitivity, owner: laid.ownerId, informed: laid.informedIds,
    // F-032 CR-F032-03: the consulted users the key now counts among the overdue recipients, and the commitment's scope.
    consulted: laid.consultedIds, scope: laid.scope,
  };
}

/** Whether the key says this user opens this commitment: its page entry for that user. */
function keyOpens(caseId: string, userId: string): boolean {
  const entry = key.entries.find((candidate) => candidate.caseId === caseId && candidate.seededUser === userId);
  return entry !== undefined && (entry.page as { opens?: boolean } | undefined)?.opens !== false;
}

describe("TS-15 the reminder rule against the answer key", () => {
  it("fr_014 the key gives reminders for the thirteen named cases", () => {
    expect(casesWithReminders).toHaveLength(13);
  });

  for (const schedule of ["default", "changed"] as const) {
    it(`fr_014 under the ${schedule} schedule every day T-1 to T+21 equals the key`, async () => {
      const scheduleText = key.schedules[schedule];
      for (const caseId of casesWithReminders) {
        const commitment = reminderCommitmentOf(caseId);
        const expected = key.entries.find((entry) => entry.caseId === caseId && entry.reminders !== undefined)!.reminders!.filter((reminder) => reminder.schedule === schedule);
        for (const day of WINDOW) {
          const answer = await dueRemindersOn(day, {
            scheduleText: async () => scheduleText, commitmentsAround: async () => [commitment], mayOpen: async (userId) => keyOpens(caseId, userId),
          });
          const given = answer.reminders.map((reminder) => ({ kind: reminder.kind, days: reminder.days, recipients: [...reminder.recipients], titleShown: reminder.title !== null }));
          const wanted = expected.filter((reminder) => reminder.day === day).map((reminder) => ({ kind: reminder.kind, days: reminder.days, recipients: reminder.recipients, titleShown: reminder.titleShown }));
          expect(given, `${caseId} on ${day} under ${schedule}`).toEqual(wanted);
        }
      }
    });
  }

  it("fr_016 the key's unreadable schedule gives no reminder on any day", async () => {
    for (const day of WINDOW) {
      const answer = await dueRemindersOn(day, {
        scheduleText: async () => key.schedules.unreadable, commitmentsAround: async () => casesWithReminders.map(reminderCommitmentOf), mayOpen: async () => true,
      });
      expect([answer.scheduleReadable, answer.reminders]).toEqual([false, []]);
    }
  });
});
