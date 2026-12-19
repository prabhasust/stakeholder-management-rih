// F-021 T046 (TS-15; FR-013, FR-014, FS-COM-03, FS-NOT-01, NFR-INT-03). Written first: it fails until T048 builds
// `packages/commitment-rules/{reminder-schedule,due-reminders}.ts`. The rule answers "which reminders are due on Canberra day X,
// and to whom", from the schedule text and the commitments around that day. Expectations are written from
// `contracts/commitment-reminders.md` (R-1 to R-7); the same rule is checked against the answer key in
// tests/integration/commitment-reminders-key.test.ts.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import {
  dueRemindersOn, readReminderSchedule, type ReminderCommitment, type ReminderSource,
} from "../../packages/commitment-rules";

const T = "2026-12-01";
const addDays = (date: string, days: number) => {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
};

const DEFAULT = JSON.stringify({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });

function commitment(changes: Partial<ReminderCommitment> = {}): ReminderCommitment {
  return {
    id: "c1", title: "Send the draft", dueDate: addDays(T, 10), dueDateSetOn: addDays(T, -30), status: "open", removal: null,
    sensitivity: "general", owner: "owner", informed: ["informed"], ...changes,
  };
}

function sourceOf(commitments: ReminderCommitment[], scheduleText: string | undefined = DEFAULT, mayOpen: (user: string) => boolean = () => true): ReminderSource {
  return { scheduleText: async () => scheduleText, commitmentsAround: async () => commitments, mayOpen: async (user) => mayOpen(user) };
}

const answerOn = (day: string, commitments: ReminderCommitment[], scheduleText?: string, mayOpen?: (user: string) => boolean) =>
  dueRemindersOn(day, sourceOf(commitments, scheduleText, mayOpen));

describe("TS-15 readReminderSchedule (R-1)", () => {
  it("fr_013 the default schedule is read", () => {
    expect(readReminderSchedule(DEFAULT)).toEqual({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
  });

  it("fr_013 no overdue reminders is allowed with null, and no offsets with an empty list", () => {
    expect(readReminderSchedule(JSON.stringify({ offsetsDays: [], overdueEveryDays: null }))).toEqual({ offsetsDays: [], overdueEveryDays: null });
  });

  it.each([
    ["no row", undefined],
    ["text that is not JSON", "remind me a week before"],
    ["JSON that is not an object", "[1,2]"],
    ["a missing field", JSON.stringify({ offsetsDays: [0] })],
    ["an extra field", JSON.stringify({ offsetsDays: [0], overdueEveryDays: 7, more: 1 })],
    ["an offset after the due date", JSON.stringify({ offsetsDays: [1], overdueEveryDays: 7 })],
    ["an offset below -60", JSON.stringify({ offsetsDays: [-61], overdueEveryDays: 7 })],
    ["a repeated offset", JSON.stringify({ offsetsDays: [-1, -1], overdueEveryDays: 7 })],
    ["more than ten offsets", JSON.stringify({ offsetsDays: [0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10], overdueEveryDays: 7 })],
    ["a fraction", JSON.stringify({ offsetsDays: [-0.5], overdueEveryDays: 7 })],
    ["an overdue step of 0", JSON.stringify({ offsetsDays: [0], overdueEveryDays: 0 })],
    ["an overdue step over 28", JSON.stringify({ offsetsDays: [0], overdueEveryDays: 29 })],
  ])("fr_016 %s is unreadable", (_name, text) => {
    expect(readReminderSchedule(text)).toBeNull();
  });

  it("fr_013 agrees with the contract's JSON schema on every value above and the two readable ones", () => {
    const schema = JSON.parse(readFileSync("specs/021-commitments-and-obligations/contracts/reminder-schedule.schema.json", "utf8"));
    const validate = new Ajv2020({ strict: false }).compile(schema);
    const values: unknown[] = [
      { offsetsDays: [-7, -1, 0], overdueEveryDays: 7 }, { offsetsDays: [], overdueEveryDays: null }, { offsetsDays: [1], overdueEveryDays: 7 },
      { offsetsDays: [-61], overdueEveryDays: 7 }, { offsetsDays: [-1, -1], overdueEveryDays: 7 }, { offsetsDays: [0], overdueEveryDays: 0 },
      { offsetsDays: [0], overdueEveryDays: 29 }, { offsetsDays: [0] }, { offsetsDays: [0], overdueEveryDays: 7, more: 1 }, { offsetsDays: [-0.5], overdueEveryDays: 7 },
    ];
    for (const value of values) expect(readReminderSchedule(JSON.stringify(value)) !== null, JSON.stringify(value)).toBe(validate(value));
  });
});

describe("TS-15 dueRemindersOn: which day (R-3)", () => {
  const due = addDays(T, 10);
  it.each([
    [-7, "due-in-days", 7], [-1, "due-tomorrow", 1], [0, "due-today", 0], [7, "overdue", -7], [14, "overdue", -14], [21, "overdue", -21],
  ] as const)("fr_014 %i days from the due date gives %s", async (k, kind, days) => {
    const answer = await answerOn(addDays(due, k), [commitment({ dueDate: due })]);
    expect(answer.reminders.map((reminder) => [reminder.kind, reminder.days])).toEqual([[kind, days]]);
  });

  it.each([-8, -6, -5, -2, 1, 6, 8])("fr_014 %i days from the due date gives no reminder", async (k) => {
    expect((await answerOn(addDays(due, k), [commitment({ dueDate: due })])).reminders).toEqual([]);
  });

  it("fr_013 a changed schedule (one offset added, one removed) is followed", async () => {
    const changed = JSON.stringify({ offsetsDays: [-7, -3, 0], overdueEveryDays: 7 });
    expect((await answerOn(addDays(due, -3), [commitment({ dueDate: due })], changed)).reminders).toHaveLength(1);
    expect((await answerOn(addDays(due, -1), [commitment({ dueDate: due })], changed)).reminders).toEqual([]);
  });

  it("fr_013 no overdue step means no overdue reminder", async () => {
    const none = JSON.stringify({ offsetsDays: [0], overdueEveryDays: null });
    expect((await answerOn(addDays(due, 7), [commitment({ dueDate: due })], none)).reminders).toEqual([]);
  });

  it("fr_014 a day before the due date was set is never made up (COM-SLIPPED)", async () => {
    const slipped = commitment({ dueDate: addDays(T, 5), dueDateSetOn: addDays(T, 4) });
    expect((await answerOn(addDays(T, -2), [slipped])).reminders, "D-7 is before the date was set").toEqual([]);
    expect((await answerOn(addDays(T, 4), [slipped])).reminders, "D-1 is the day it was set").toHaveLength(1);
  });

  it("fr_014 the same day asked twice gives deep-equal answers", async () => {
    const source = sourceOf([commitment({ dueDate: due })]);
    expect(await dueRemindersOn(addDays(due, -1), source)).toEqual(await dueRemindersOn(addDays(due, -1), source));
  });
});

describe("TS-15 dueRemindersOn: which commitments (R-2)", () => {
  it.each([
    ["done", { status: "done" }], ["cancelled", { status: "cancelled" }], ["soft-deleted", { removal: "soft-deleted" }], ["archived", { removal: "archived" }],
  ] as const)("fr_014 a %s commitment never has a reminder", async (_name, changes) => {
    expect((await answerOn(addDays(T, 10), [commitment({ dueDate: addDays(T, 10), ...changes })])).reminders).toEqual([]);
  });

  it("fr_014 an in-progress commitment has reminders like an open one", async () => {
    expect((await answerOn(addDays(T, 10), [commitment({ dueDate: addDays(T, 10), status: "in-progress" })])).reminders).toHaveLength(1);
  });
});

describe("TS-15 dueRemindersOn: who (R-4)", () => {
  const due = addDays(T, 10);
  it("fr_014 before the due date only the owner is reminded", async () => {
    expect((await answerOn(addDays(due, -1), [commitment({ dueDate: due })])).reminders[0].recipients).toEqual(["owner"]);
  });

  it("fr_014 after the due date the owner and each informed user are reminded, and consulted users never", async () => {
    const answer = await answerOn(addDays(due, 7), [commitment({ dueDate: due, informed: ["informed", "second"] })]);
    expect(answer.reminders[0].recipients).toEqual(["owner", "informed", "second"]);
  });

  it("fr_014 an owner who is also informed gets one entry", async () => {
    const answer = await answerOn(addDays(due, 7), [commitment({ dueDate: due, informed: ["owner", "informed"] })]);
    expect(answer.reminders[0].recipients).toEqual(["owner", "informed"]);
  });

  // F-032 CR-F032-03 (FS-COM-02, A-03): from the overdue step on, a consulted user is treated as informed. The tests above are unchanged: they name no consulted user.
  it("fr_014 after the due date a consulted user is reminded like an informed one, and before it never", async () => {
    const consulted = commitment({ dueDate: due, informed: ["informed"], consulted: ["advisor"] });
    expect((await answerOn(addDays(due, 7), [consulted])).reminders[0].recipients).toEqual(["owner", "informed", "advisor"]);
    expect((await answerOn(addDays(due, -1), [consulted])).reminders[0].recipients).toEqual(["owner"]);
  });

  it("fr_014 an owner who is also consulted, or a user both informed and consulted, gets one entry", async () => {
    const both = commitment({ dueDate: due, informed: ["informed", "advisor"], consulted: ["owner", "advisor"] });
    expect((await answerOn(addDays(due, 7), [both])).reminders[0].recipients).toEqual(["owner", "informed", "advisor"]);
  });

  it("fr_015 a consulted user who may not open the commitment is left out and only counted", async () => {
    const consulted = commitment({ dueDate: due, informed: [], consulted: ["advisor"] });
    const answer = await answerOn(addDays(due, 7), [consulted], DEFAULT, (user) => user !== "advisor");
    expect(answer.reminders[0].recipients).toEqual(["owner"]);
    expect(answer.notRemindedCount).toBe(1);
  });

  it("fr_015 a reminder carries its commitment's sensitivity and scope, whatever the sensitivity", async () => {
    const restricted = commitment({ dueDate: due, sensitivity: "restricted", scope: "network" });
    const [reminder] = (await answerOn(addDays(due, -1), [restricted])).reminders;
    expect([reminder.sensitivity, reminder.scope, reminder.kind, reminder.title]).toEqual(["restricted", "network", null, null]);
  });

  it("fr_015 a recipient who may not open the commitment is left out and only counted", async () => {
    const answer = await answerOn(addDays(due, 7), [commitment({ dueDate: due })], DEFAULT, (user) => user !== "informed");
    expect(answer.reminders[0].recipients).toEqual(["owner"]);
    expect(answer.notRemindedCount).toBe(1);
    expect(answer.reminders[0]).not.toHaveProperty("notRemindedCount");
  });

  it("fr_015 a reminder left with no recipient is not returned", async () => {
    const answer = await answerOn(addDays(due, -1), [commitment({ dueDate: due })], DEFAULT, () => false);
    expect(answer.reminders).toEqual([]);
  });
});

describe("TS-15 dueRemindersOn: an unreadable schedule (R-1)", () => {
  it.each([["no row", undefined], ["text", "remind me a week before"]])("fr_016 %s gives scheduleReadable false and no reminder", async (_name, text) => {
    const answer = await dueRemindersOn(addDays(T, 10), { ...sourceOf([commitment({ dueDate: addDays(T, 10) })]), scheduleText: async () => text });
    expect([answer.day, answer.scheduleReadable, answer.reminders]).toEqual([addDays(T, 10), false, []]);
  });
});

describe("TS-15 dueRemindersOn: order (R-6)", () => {
  it("fr_014 reminders are in due-date order, then commitment id", async () => {
    const day = addDays(T, 7);
    const answer = await answerOn(day, [
      commitment({ id: "b", dueDate: day }), commitment({ id: "a", dueDate: day }), commitment({ id: "early", dueDate: addDays(day, -7), status: "open" }),
    ]);
    expect(answer.reminders.map((reminder) => reminder.commitmentId)).toEqual(["early", "a", "b"]);
  });
});
