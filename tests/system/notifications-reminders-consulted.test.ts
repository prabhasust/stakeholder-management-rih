// F-032 T097 (T-REM-09, T-REM-10; FS-COM-02, A-03, CR-F032-03): once a commitment is overdue, a consulted user who may see it is treated as
// informed; before it is overdue, and for a consulted user outside the scope, the job raises nothing for them. Expected recipients come from
// the answer key. OI-F032-CONSULTED is closed (coordinator feedback #2). Synthetic data only.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSimulatedReminderReads } from "../../scripts/simulated-reminder-reads";
import { createSimulatedNotificationSend } from "../../scripts/simulated-notification-send";
import { canberraDateOf } from "../../packages/commitment-rules";
import { notificationRowId, reminderEventKey } from "../../packages/notification-rules/event-keys";
import { createCommitmentReminderReader } from "../../services/background/src/adapters/commitment-reminder-reader";
import { createNotificationSendJob } from "../../services/background/src/jobs/notification-send";
import type { StartedSystem } from "../helpers/started-system";
import { commitmentKey, laidCommitment } from "../support/commitment-doors";
import { NOTIFICATIONS, resetJobWorld, startJobWorld } from "../support/notification-job-world";
import { seededSettingsStore } from "../support/seeded-access-settings";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const key = commitmentKey();
const DAY_MS = 24 * 60 * 60 * 1000;
const SHIFT_DAYS = Math.round((Date.parse(canberraDateOf(new Date())) - Date.UTC(2026, 11, 1)) / DAY_MS);
const shiftedDay = (keyDay: string) => new Date(Date.parse(keyDay) + SHIFT_DAYS * DAY_MS).toISOString().slice(0, 10);
/** 12:00 in Canberra in December (UTC+11) on the given day: after every step time. */
const noonOn = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 1 * 60 * 60 * 1000);
const context = { requestIdentifier: "f032-consulted", runId: "f032-consulted-run" };

async function raiseOn(day: string) {
  const dependencies = createSimulatedNotificationSend({ records: system.recordsMock, teams: system.teamsMock });
  const sources = createCommitmentReminderReader({ ...createSimulatedReminderReads(system.recordsMock), settingsStore: seededSettingsStore() });
  const job = createNotificationSendJob({ ...dependencies, reminderRaising: { sources, now: () => noonOn(day) } }, { anchor: new Date().toISOString(), everyMinutes: 1 });
  await job.collectItems(context);
}
const hasRow = (commitment: string, recipient: string, day: string) =>
  (system.records.readRows(NOTIFICATIONS) as Array<Record<string, unknown>>).some((row) => row.srih_notificationid === notificationRowId(reminderEventKey(commitment, day), recipient));

/** Every default-schedule reminder of the cases that have a consulted user the owner is not. */
const withConsulted = key.entries.filter((entry) => entry.reminders !== undefined && !entry.caseId.startsWith("COM-SCHED-"))
  .map((entry) => ({ entry, laid: laidCommitment(entry.caseId) }))
  .filter(({ laid }) => laid.consultedIds.some((id) => id !== laid.ownerId));

describe("T-REM-09 overdue: the job raises for the recipients the key names, and for no consulted user the key leaves out", () => {
  // FINDING (recorded in implementation-notes.md): in the seed every consulted user is the retail-facing record owner and every such
  // commitment is Network, so no consulted user may see a seeded commitment. The key names the owner and the informed user only, and the
  // ring-fence rule keeps the consulted user out. The positive case (a consulted user who may see it is told once overdue) is shown by
  // tests/unit/commitment-due-reminders.test.ts and tests/integration/record-store-reminder-consulted.test.ts.
  it("fs_com_02 on an overdue day the entries are the key's recipients, and a consulted user outside the scope has none", async () => {
    const overdue = withConsulted.flatMap(({ entry, laid }) => entry.reminders!
      .filter((reminder) => reminder.schedule === "default" && reminder.recipients.length > 1)
      .map((reminder) => ({ laid, reminder })));
    expect(overdue.length, "the key has an overdue day for a commitment with a consulted user").toBeGreaterThan(0);
    const one = overdue[0];
    const day = shiftedDay(one.reminder.day);
    await raiseOn(day);
    for (const id of one.reminder.recipients) expect(hasRow(one.laid.id, id, day), `${one.laid.caseId} for ${id}`).toBe(true);
    const left = one.laid.consultedIds.filter((id) => !one.reminder.recipients.includes(id));
    expect(left.length, "a consulted user the key leaves out").toBeGreaterThan(0);
    for (const id of left) expect(hasRow(one.laid.id, id, day), `${one.laid.caseId} for ${id}`).toBe(false);
  });
});

describe("T-REM-10 before overdue: a consulted user who is not the owner or informed gets nothing", () => {
  it("fs_com_02 on a due-in-days, due-tomorrow or due-today day the key names no such user, and the job makes no entry for them", async () => {
    const before = withConsulted.flatMap(({ entry, laid }) => entry.reminders!
      .filter((reminder) => reminder.schedule === "default" && reminder.days !== null && reminder.kind !== "overdue")
      .map((reminder) => ({ laid, reminder })));
    expect(before.length, "the key has a not-yet-overdue day for such a commitment").toBeGreaterThan(0);
    const one = before[0];
    const onlyConsulted = one.laid.consultedIds.filter((id) => id !== one.laid.ownerId && !one.laid.informedIds.includes(id));
    expect(onlyConsulted.length).toBeGreaterThan(0);
    for (const id of onlyConsulted) expect(one.reminder.recipients).not.toContain(id);
    const day = shiftedDay(one.reminder.day);
    await raiseOn(day);
    for (const id of onlyConsulted) expect(hasRow(one.laid.id, id, day), `${one.laid.caseId} for ${id}`).toBe(false);
  });
});
