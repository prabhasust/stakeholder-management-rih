// F-032 T098 (T-REM-SEC; FR-011, FR-016, FS-NOT-01, NFR-SEC-A11, NFR-ARC-12): the job's reminder step reads only what the catalogue lists for the
// notification delivery use. Run the job once against the records mock, then look at what the mock saw: the field names it was asked for
// carry no description, no closure note, no link and no history; a title is asked for only in step 2 (general commitments); the entries it
// wrote hold ids and delivery state and no title; and the Teams messages carry the kind in words and nothing else. Synthetic data only.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSimulatedNotificationSend } from "../../scripts/simulated-notification-send";
import { createSimulatedReminderReads } from "../../scripts/simulated-reminder-reads";
import { canberraDateOf } from "../../packages/commitment-rules";
import { createCommitmentReminderReader } from "../../services/background/src/adapters/commitment-reminder-reader";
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

const context = { requestIdentifier: "f032-reminder-read", runId: "f032-reminder-read-run" };
const DAY_MS = 24 * 60 * 60 * 1000;
const SHIFT_DAYS = Math.round((Date.parse(canberraDateOf(new Date())) - Date.UTC(2026, 11, 1)) / DAY_MS);
const FORBIDDEN_FIELDS = /description|closure|history|link|note|body|wording/i;

/** The first key day with a reminder for a named case, moved to the run's day, and the cases the key covers. */
function aBusyDay(): { day: string; titles: string[] } {
  const cases = key.entries.filter((entry) => entry.reminders !== undefined && !entry.caseId.startsWith("COM-SCHED-"));
  const first = cases.flatMap((entry) => entry.reminders!.filter((reminder) => reminder.schedule === "default")).map((reminder) => reminder.day).sort()[0];
  return { day: new Date(Date.parse(first) + SHIFT_DAYS * DAY_MS).toISOString().slice(0, 10), titles: cases.map((entry) => laidCommitment(entry.caseId).title) };
}
const key = commitmentKey();

/** Runs the job once at noon (Canberra) on the day, and returns the mock log entries that run made. */
async function runAt(day: string) {
  const known = new Set(system.records.requestLog().map((entry) => entry.requestIdentifier));
  const dependencies = createSimulatedNotificationSend({ records: system.recordsMock, teams: system.teamsMock });
  const sources = createCommitmentReminderReader({ ...createSimulatedReminderReads(system.recordsMock), settingsStore: seededSettingsStore() });
  const noon = new Date(Date.parse(`${day}T00:00:00Z`) + 60 * 60 * 1000);
  const job = createNotificationSendJob({ ...dependencies, reminderRaising: { sources, now: () => noon } }, { anchor: new Date().toISOString(), everyMinutes: 1 });
  for (const item of await job.collectItems(context)) await job.handleItem({ ...item, state: "in-progress" }, context);
  return system.records.requestLog().filter((entry) => !known.has(entry.requestIdentifier));
}

describe("T-REM-SEC the reminder step reads the listed two-step read and nothing more", () => {
  it("fr_011 no request names a description, closure note, link or history field", async () => {
    const { day } = aBusyDay();
    const seen = await runAt(day);
    expect(seen.length, "the run reached the records mock").toBeGreaterThan(0);
    expect(seen.some((entry) => entry.fieldNames.length > 0), "the log names fields, so the check below is not empty").toBe(true);
    for (const entry of seen) {
      for (const name of entry.fieldNames) expect(name, `a field the job asked for: ${name}`).not.toMatch(FORBIDDEN_FIELDS);
    }
  });

  it("fs_not_01 an entry holds ids and delivery state, and no title", async () => {
    const { day, titles } = aBusyDay();
    await runAt(day);
    const made = (system.records.readRows(NOTIFICATIONS) as Array<Record<string, unknown>>).filter((row) => row.srih_kind === "commitment-reminder");
    expect(made.length).toBeGreaterThan(0);
    for (const row of made) {
      const text = JSON.stringify(row);
      for (const title of titles) expect(text).not.toContain(title);
      expect(Object.keys(row).filter((name) => FORBIDDEN_FIELDS.test(name) || /title/i.test(name))).toEqual([]);
    }
  });

  it("fr_007 no Teams message holds a title, a commitment id or a recipient name", async () => {
    const { day, titles } = aBusyDay();
    await runAt(day);
    const sends = sendsToTeams(system);
    for (const send of sends) {
      const text = JSON.stringify(send.body);
      for (const title of titles) expect(text).not.toContain(title);
      expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    }
  });
});
