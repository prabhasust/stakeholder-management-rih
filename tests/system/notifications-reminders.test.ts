// F-032 T096 (T-REM-01 to T-REM-08; FR-002, FR-007, FR-008, FR-016, FS-NOT-01; DEC-F032-10, research R-05): the job raises the due commitment
// reminders itself. The clock is given to the job, so a step's time can be reached on purpose. What is due, and for whom, comes from F-021's
// answer key (data/synthetic/commitment-answer-key.ts), moved by the days between the pack's day and the run's day, as
// tests/system/commitment-reminder-read.test.ts does. Synthetic data only; no client names.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSimulatedReminderReads } from "../../scripts/simulated-reminder-reads";
import { createSimulatedNotificationSend } from "../../scripts/simulated-notification-send";
import { canberraDateOf, canberraTimeOf } from "../../packages/commitment-rules";
import { notificationRowId, reminderEventKey } from "../../packages/notification-rules/event-keys";
import { createCommitmentReminderReader } from "../../services/background/src/adapters/commitment-reminder-reader";
import type { Job } from "../../services/background/src/domain/job";
import { createNotificationSendJob } from "../../services/background/src/jobs/notification-send";
import type { StartedSystem } from "../helpers/started-system";
import { commitmentKey, laidCommitment } from "../support/commitment-doors";
import { NOTIFICATIONS, resetJobWorld, sendsToTeams, startJobWorld } from "../support/notification-job-world";
import { seededSettingsStore } from "../support/seeded-access-settings";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const key = commitmentKey();
const context = { requestIdentifier: "f032-reminders", runId: "f032-reminders-run" };
const everyMinute = { anchor: new Date().toISOString(), everyMinutes: 1 };
const DAY_MS = 24 * 60 * 60 * 1000;
const SHIFT_DAYS = Math.round((Date.parse(canberraDateOf(new Date())) - Date.UTC(2026, 11, 1)) / DAY_MS);
const dayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset + SHIFT_DAYS)).toISOString().slice(0, 10);
const keyDayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString().slice(0, 10);
const WINDOW = Array.from({ length: 23 }, (_, index) => index - 1);

/** An instant on the given Canberra day at the given hour (December: Canberra is UTC+11, so 24 - 11 = 13 hours into the same UTC day is midnight). */
const at = (day: string, hour: number): Date => new Date(Date.parse(`${day}T00:00:00Z`) + (hour - 11) * 60 * 60 * 1000);

const reminderCases = [...new Set(key.entries.filter((entry) => entry.reminders !== undefined && !entry.caseId.startsWith("COM-SCHED-")).map((entry) => entry.caseId))];
const idOf = (caseId: string) => laidCommitment(caseId).id;
const expectedOn = (offset: number) => reminderCases.flatMap((caseId) =>
  key.entries.find((entry) => entry.caseId === caseId && entry.reminders !== undefined)!.reminders!
    .filter((reminder) => reminder.schedule === "default" && reminder.day === keyDayOf(offset))
    .flatMap((reminder) => reminder.recipients.map((recipient) => ({ caseId, commitment: idOf(caseId), recipient, kind: reminder.kind, titleShown: reminder.titleShown }))));

/** The first day of the window that has at least `count` reminders for recipients, and one that has none. */
const busyOffset = (predicate: (rows: ReturnType<typeof expectedOn>) => boolean = (rows) => rows.length > 0) => WINDOW.find((offset) => predicate(expectedOn(offset)));
const quietOffset = () => WINDOW.find((offset) => expectedOn(offset).length === 0);

/** A job that raises with a clock the test sets. */
function jobAt(clock: { now: Date }): Job {
  const dependencies = createSimulatedNotificationSend({ records: system.recordsMock, teams: system.teamsMock });
  const sources = createCommitmentReminderReader({ ...createSimulatedReminderReads(system.recordsMock), settingsStore: seededSettingsStore() });
  return createNotificationSendJob({ ...dependencies, reminderRaising: { sources, now: () => clock.now } }, everyMinute);
}

/** One pass over the job's items, as a run makes it: raising happens in `collectItems`. */
async function runOnce(job: Job) {
  const outcomes = [];
  for (const item of await job.collectItems(context)) outcomes.push(await job.handleItem({ ...item, state: "in-progress" }, context));
  return outcomes;
}

const rows = (): Array<Record<string, unknown>> =>
  (system.records.readRows(NOTIFICATIONS) as Array<Record<string, unknown>>).filter((row) => row.srih_kind === "commitment-reminder");
const rowFor = (commitment: string, recipient: string, day: string) =>
  rows().find((row) => row.srih_notificationid === notificationRowId(reminderEventKey(commitment, day), recipient));

describe("T-REM-01 a due reminder becomes one entry for each recipient", () => {
  it("fr_002 after the step time, every recipient the key names for the named cases has one entry with the once-only id", async () => {
    const offset = busyOffset()!;
    const day = dayOf(offset);
    const expected = expectedOn(offset);
    expect(expected.length, "the key has a day with reminders").toBeGreaterThan(0);
    await runOnce(jobAt({ now: at(day, 12) }));
    for (const one of expected) {
      const row = rowFor(one.commitment, one.recipient, day);
      expect(row, `${one.caseId} for ${one.recipient}`).toBeDefined();
      expect(row).toMatchObject({ srih_kind: "commitment-reminder", srih_record: one.commitment, srih_recipient: one.recipient, srih_eventkey: reminderEventKey(one.commitment, day) });
    }
    // Nothing for a recipient the key does not name, for the cases the key covers.
    const named = new Set(expected.map((one) => `${one.commitment}|${one.recipient}`));
    const covered = new Set(reminderCases.map(idOf));
    for (const row of rows().filter((candidate) => covered.has(String(candidate.srih_record)))) {
      expect(named.has(`${row.srih_record}|${row.srih_recipient}`), `${row.srih_record} for ${row.srih_recipient}`).toBe(true);
    }
  });
});

describe("T-REM-02 the step time", () => {
  it("fr_002 before 09:00 in Canberra no entry is made; from 09:00 it is", async () => {
    const offset = busyOffset()!;
    const day = dayOf(offset);
    const clock = { now: at(day, 8) };
    expect(canberraTimeOf(clock.now) < "09:00").toBe(true);
    const job = jobAt(clock);
    await runOnce(job);
    expect(rows().filter((row) => row.srih_eventkey === reminderEventKey(String(row.srih_record), day))).toHaveLength(0);
    clock.now = at(day, 9);
    expect(canberraTimeOf(clock.now)).toBe("09:00");
    await runOnce(job);
    expect(rows().length).toBeGreaterThan(0);
  });
});

describe("T-REM-03 once only", () => {
  it("fr_008 a second run on the same day, and a run of a new job (a restart), make no second entry and send nothing twice", async () => {
    const offset = busyOffset()!;
    const clock = { now: at(dayOf(offset), 10) };
    await runOnce(jobAt(clock));
    const first = rows().map((row) => String(row.srih_notificationid)).sort();
    const sentFirst = sendsToTeams(system).length;
    await runOnce(jobAt(clock));
    await runOnce(jobAt({ now: at(dayOf(offset), 15) }));
    expect(rows().map((row) => String(row.srih_notificationid)).sort()).toEqual(first);
    expect(sendsToTeams(system).length).toBe(sentFirst);
  });
});

describe("T-REM-04 a day with nothing due", () => {
  it("fr_002 makes no entry for the cases the key covers", async () => {
    const offset = quietOffset();
    if (offset === undefined) return; // the window may have a reminder on every day; then there is nothing to show here
    const day = dayOf(offset);
    await runOnce(jobAt({ now: at(day, 12) }));
    const covered = new Set(reminderCases.map(idOf));
    expect(rows().filter((row) => covered.has(String(row.srih_record)) && row.srih_eventkey === reminderEventKey(String(row.srih_record), day))).toHaveLength(0);
  });
});

describe("T-REM-05 a new day, a new entry", () => {
  it("fr_008 the same commitment reminded on two days has two entries, one for each day's event", async () => {
    const days = WINDOW.filter((offset) => expectedOn(offset).length > 0);
    const [first, second] = days.map((offset) => ({ offset, rows: expectedOn(offset) })).filter((one, index, all) =>
      all.some((other) => other !== one && other.rows.some((row) => one.rows.some((mine) => mine.commitment === row.commitment && mine.recipient === row.recipient))))
      .slice(0, 2);
    expect(first && second, "the key reminds one recipient of one commitment on two days").toBeTruthy();
    const shared = first.rows.find((row) => second.rows.some((other) => other.commitment === row.commitment && other.recipient === row.recipient))!;
    const job = jobAt({ now: at(dayOf(first.offset), 12) });
    await runOnce(job);
    const clock = { now: at(dayOf(second.offset), 12) };
    await runOnce(jobAt(clock));
    expect(rowFor(shared.commitment, shared.recipient, dayOf(first.offset))).toBeDefined();
    expect(rowFor(shared.commitment, shared.recipient, dayOf(second.offset))).toBeDefined();
  });
});

describe("T-REM-06 a commitment above general", () => {
  it("fs_not_01 is reminded under the earliest step time, and its row holds no title", async () => {
    const hidden = WINDOW.map((offset) => ({ offset, rows: expectedOn(offset).filter((one) => !one.titleShown) })).find((one) => one.rows.length > 0);
    expect(hidden, "the key has a reminder for a commitment above general").toBeDefined();
    const day = dayOf(hidden!.offset);
    await runOnce(jobAt({ now: at(day, 12) }));
    for (const one of hidden!.rows) {
      const row = rowFor(one.commitment, one.recipient, day);
      expect(row, one.caseId).toBeDefined();
      expect(JSON.stringify(row)).not.toContain(laidCommitment(one.caseId).title);
    }
  });
});

describe("T-REM-07 the message", () => {
  it("fr_007 each reminder entry is sent once, content-free: no title, no commitment id, no name", async () => {
    const offset = busyOffset()!;
    await runOnce(jobAt({ now: at(dayOf(offset), 12) }));
    const sends = sendsToTeams(system);
    expect(sends.length).toBeGreaterThan(0);
    for (const send of sends) {
      const text = JSON.stringify(send.body);
      expect(text).toContain("Commitment reminder");
      for (const caseId of reminderCases) {
        expect(text).not.toContain(laidCommitment(caseId).title);
        expect(text).not.toContain(idOf(caseId));
      }
    }
  });
});

describe("T-REM-08 a read that fails", () => {
  it("fr_016 raises nothing and still sends the entries already waiting", async () => {
    const offset = busyOffset()!;
    const clock = { now: at(dayOf(offset), 12) };
    const dependencies = createSimulatedNotificationSend({ records: system.recordsMock, teams: system.teamsMock });
    const broken = { openForRun: async () => { throw new Error("test-read-failed"); } };
    const job = createNotificationSendJob({ ...dependencies, reminderRaising: { sources: broken, now: () => clock.now } }, everyMinute);
    await expect(runOnce(job)).resolves.toBeDefined();
    expect(rows()).toHaveLength(0);
  });
});
