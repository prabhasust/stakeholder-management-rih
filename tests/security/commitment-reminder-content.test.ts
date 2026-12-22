// F-021 T047 (TS-16; FR-015, FS-NOT-01, G2 condition 1): what a reminder holds. Written first: it fails until T048 builds the
// rule. A reminder carries `commitmentId`, `path`, `kind`, `days`, `recipients`, `title`, `dueDate` and nothing else; the answer
// carries `day`, `scheduleReadable`, `reminders` and `notRemindedCount`. For a commitment above general, kind, days, title and
// due date are all null. Recipients are hub user ids only. Nothing a person wrote reaches a reminder.
import { describe, expect, it } from "vitest";
import { dueRemindersOn, type ReminderCommitment, type ReminderSource } from "../../packages/commitment-rules";
import { commitmentKey, commitmentLayout } from "../support/commitment-doors";

const key = commitmentKey();
const layout = commitmentLayout();
const DEFAULT = key.schedules.default;
const dayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString().slice(0, 10);
const WINDOW = Array.from({ length: 23 }, (_, index) => dayOf(index - 1));

const reminderCases = [...new Set(key.entries.filter((entry) => entry.reminders !== undefined && !entry.caseId.startsWith("COM-SCHED-")).map((entry) => entry.caseId))];

/** The commitment as the background read gives it: the title only for a general commitment (the two-step read). */
function readOf(caseId: string): ReminderCommitment {
  const laid = layout.commitments.find((candidate) => candidate.caseId === caseId)!;
  return {
    id: laid.id, title: laid.sensitivity === "general" ? laid.title : null, dueDate: laid.dueDate, dueDateSetOn: laid.dueSetOn, status: laid.status,
    removal: laid.removal, sensitivity: laid.sensitivity, owner: laid.ownerId, informed: laid.informedIds,
    // F-032 CR-F032-03: the contract now also carries the consulted users and the scope.
    consulted: laid.consultedIds, scope: laid.scope,
  };
}

const sourceOf = (commitments: ReminderCommitment[], mayOpen: ReminderSource["mayOpen"] = async () => true): ReminderSource => ({
  scheduleText: async () => DEFAULT, commitmentsAround: async () => commitments, mayOpen,
});

async function everyReminder(mayOpen?: ReminderSource["mayOpen"]) {
  const found = [] as Array<{ caseId: string; reminder: Awaited<ReturnType<typeof dueRemindersOn>>["reminders"][number] }>;
  for (const caseId of reminderCases) {
    for (const day of WINDOW) found.push(...(await dueRemindersOn(day, sourceOf([readOf(caseId)], mayOpen))).reminders.map((reminder) => ({ caseId, reminder })));
  }
  return found;
}

describe("TS-16 what a reminder holds (FR-015)", () => {
  it("fr_015 each reminder holds exactly the nine listed fields, and the answer exactly its four", async () => {
    const answer = await dueRemindersOn(dayOf(7), sourceOf(reminderCases.map(readOf)));
    expect(Object.keys(answer).sort()).toEqual(["day", "notRemindedCount", "reminders", "scheduleReadable"]);
    const found = await everyReminder();
    expect(found.length).toBeGreaterThan(0);
    // F-032 CR-F032-03 adds `sensitivity` and `scope` (the two words the notification job needs to decide whether Teams may be told); nothing else.
    for (const { caseId, reminder } of found) {
      expect(Object.keys(reminder).sort(), caseId).toEqual(["commitmentId", "days", "dueDate", "kind", "path", "recipients", "scope", "sensitivity", "title"]);
    }
  });

  it("fr_015 sensitivity and scope are the commitment's own, and never null whatever the sensitivity", async () => {
    const found = await everyReminder();
    for (const { caseId, reminder } of found) {
      const laid = layout.commitments.find((candidate) => candidate.caseId === caseId)!;
      expect([reminder.sensitivity, reminder.scope], caseId).toEqual([laid.sensitivity, laid.scope]);
    }
  });

  it("fr_015 the answer's notRemindedCount is a count for the whole answer, and no reminder carries it", async () => {
    const answer = await dueRemindersOn(dayOf(8), sourceOf(reminderCases.map(readOf), async (userId) => userId === layout.userIds.lead));
    expect(typeof answer.notRemindedCount).toBe("number");
    expect(answer.notRemindedCount).toBeGreaterThan(0);
    for (const reminder of answer.reminders) expect(reminder).not.toHaveProperty("notRemindedCount");
  });

  it("fs_not_01 kind, days, title and due date are null for COM-REM-SENSITIVE, COM-REM-RESTRICTED and COM-RESTRICTED, and set for general ones", async () => {
    const above = new Set(["COM-REM-SENSITIVE", "COM-REM-RESTRICTED", "COM-RESTRICTED"]);
    const cases = [...new Set([...reminderCases, "COM-RESTRICTED"])];
    let sawAbove = 0;
    let sawGeneral = 0;
    for (const caseId of cases) {
      const commitment = readOf(caseId);
      for (const day of WINDOW) {
        for (const reminder of (await dueRemindersOn(day, sourceOf([commitment]))).reminders) {
          if (above.has(caseId)) {
            sawAbove += 1;
            expect([reminder.kind, reminder.days, reminder.title, reminder.dueDate], `${caseId} ${day}`).toEqual([null, null, null, null]);
            expect(reminder.path).toBe(`/my-commitments/${commitment.id}`);
          } else {
            sawGeneral += 1;
            expect([reminder.kind, reminder.days, reminder.title, reminder.dueDate].includes(null), `${caseId} ${day}`).toBe(false);
          }
        }
      }
    }
    expect(sawAbove).toBeGreaterThan(0);
    expect(sawGeneral).toBeGreaterThan(0);
  });

  it("fr_015 a missing or unknown sensitivity counts as restricted", async () => {
    const odd = { ...readOf("COM-DUE-P8"), sensitivity: undefined as unknown as "general" };
    const answer = await dueRemindersOn(dayOf(7), sourceOf([odd]));
    expect(answer.reminders).toHaveLength(1);
    expect([answer.reminders[0].kind, answer.reminders[0].days, answer.reminders[0].title, answer.reminders[0].dueDate]).toEqual([null, null, null, null]);
  });

  it("fr_015 recipients are hub user ids only: no name, no email", async () => {
    const known = new Set(Object.values(layout.userIds));
    for (const { reminder } of await everyReminder()) {
      for (const recipient of reminder.recipients) {
        expect(known.has(recipient), recipient).toBe(true);
        expect(recipient).not.toMatch(/@|\s/);
      }
    }
  });

  it("fr_015 a recipient who may not open the commitment is left out, and only counted", async () => {
    const informedOnly = layout.userIds.internalNetwork;
    const answer = await dueRemindersOn(dayOf(21), sourceOf(reminderCases.map(readOf), async (userId) => userId !== informedOnly));
    for (const reminder of answer.reminders) expect(reminder.recipients).not.toContain(informedOnly);
    expect(JSON.stringify(answer.reminders)).not.toContain(informedOnly);
  });

  it("fr_015 no text holds a description, closure note, person or stakeholder name", async () => {
    const words = layout.commitments.flatMap((laid) => [laid.description, laid.closureNote].filter((text): text is string => text !== null && text.length > 12));
    const text = JSON.stringify((await everyReminder()).map((found) => found.reminder));
    for (const word of words) expect(text.includes(word), word).toBe(false);
    expect(text).not.toContain(layout.plan.canaryPhrase);
  });
});
