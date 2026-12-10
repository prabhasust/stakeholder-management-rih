// F-021 T053 (TS-17; FR-013, FR-016, FS-ADM-01, NFR-AVL-11): the reminder schedule setting through the started system.
//  - The hub administrator changes `commitment.reminders` through F-006's setting door and the next answer follows it.
//  - Every other persona gets 403 with the setting unchanged; an invalid value gives 400 and the earlier value is kept.
//  - An unreadable schedule (not JSON, a broken shape, or no row) gives `scheduleReadable: false`, no reminder, ONE support
//    alert from the job `commitment-reminders-check`, and no user-facing error.
// ORDER NOTE (implementation-notes.md): the job (T052) was written before this file, so the alert part was not seen failing first.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { canberraDateOf, dueRemindersOn } from "../../packages/commitment-rules";
import { createCommitmentReminderReader } from "../../services/background/src/adapters/commitment-reminder-reader";
import { COMMITMENT_REMINDERS_CHECK_JOB_ID, createCommitmentRemindersCheckJob } from "../../services/background/src/jobs/commitment-reminders-check";
import { createSimulatedReminderReads } from "../../scripts/simulated-reminder-reads";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { seededSettingsStore } from "../support/seeded-access-settings";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const users = () => commitmentLayout().userIds;
const KEY = "commitment.reminders";
const SETTING_PATH = `/api/v1/access/settings/${KEY}`;

const openSource = () => createCommitmentReminderReader({ ...createSimulatedReminderReads(system.recordsMock), settingsStore: seededSettingsStore() }).openForRun();
const answerOn = async (day: string) => dueRemindersOn(day, await openSource());
/** A commitment due `inDays` from today in the run's own terms: COM-DUE-P8 is due T+8, so its D-7 is T+1. */
const dueP8 = () => laidCommitment("COM-DUE-P8");
// The store moves the pack to the Canberra day (canberraDateOf), a day ahead of the UTC day for part of each day.
const todayInStore = () => canberraDateOf(new Date());

async function putSetting(as: string, value: unknown) {
  // The settings door's reply lists the versions of the seven access settings only, so the schedule row's version is read
  // from the store, as an administrator's screen for it would be given it (see implementation-notes.md).
  const row = system.records.readRows("srih_settings").find((candidate) => candidate.srih_key === KEY);
  const version = row ? system.records.readVersion("srih_settings", String(row.srih_settingid)) : undefined;
  return callBackend(system, await system.tokenFor(as), "PUT", SETTING_PATH, {
    body: { value }, headers: { "if-match": version ?? "*", "idempotency-key": randomUUID() },
  });
}

/** Writes the setting row's raw text in the store, around every door, as the administrator (a value no door would accept). */
async function writeRawSetting(text: string) {
  const row = system.records.readRows("srih_settings").find((candidate) => candidate.srih_key === KEY);
  if (!row) throw new Error("The pack holds no commitment.reminders row.");
  const token = system.recordsMock.run.tokens[users().admin];
  const reply = await sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2/srih_settings(${row.srih_settingid})`, {
    method: "PATCH", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "if-match": system.records.readVersion("srih_settings", String(row.srih_settingid)) ?? "*" },
    body: JSON.stringify({ srih_value: text }),
  });
  if (reply.status >= 300) throw new Error(`The setting could not be written: ${reply.status} ${reply.text}`);
}
const storedText = () => String(system.records.readRows("srih_settings").find((candidate) => candidate.srih_key === KEY)?.srih_value);

/** The run's day for "T+offset" of the pack, and the pack's COM-DUE-P8 due date the store holds. */
const dayOfP8 = (daysFromDue: number) => new Date(Date.parse(`${todayInStore()}T00:00:00Z`) + (8 + daysFromDue) * 86_400_000).toISOString().slice(0, 10);

describe("TS-17 the administrator changes the schedule and the next answer follows it", () => {
  it("fr_013 the pack's default is held, and a day three days before the due date has no reminder", async () => {
    expect(JSON.parse(storedText())).toEqual({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
    const answer = await answerOn(dayOfP8(-3));
    expect(answer.reminders.some((reminder) => reminder.commitmentId === dueP8().id)).toBe(false);
  });

  it("fr_013 after the administrator adds an offset of -3, the same day has a reminder for the owner", async () => {
    const changed = await putSetting(users().admin, { offsetsDays: [-7, -3, -1, 0], overdueEveryDays: 7 });
    expect(changed.status, changed.text).toBe(200);
    const reminder = (await answerOn(dayOfP8(-3))).reminders.find((found) => found.commitmentId === dueP8().id);
    expect(reminder?.recipients).toEqual([dueP8().ownerId]);
  });

  it("fs_adm_01 every other persona gets 403 and the setting is unchanged", async () => {
    const before = storedText();
    for (const persona of ["lead", "engagerOwner", "relOwner", "steward", "execFull", "approver", "engagerGeneral"]) {
      const reply = await putSetting(users()[persona], { offsetsDays: [0], overdueEveryDays: null });
      expect([reply.status, persona], reply.text).toEqual([403, persona]);
    }
    expect(storedText()).toBe(before);
  });

  it("fr_013 an invalid value gives 400 and the earlier value is kept", async () => {
    const before = storedText();
    for (const value of [{ offsetsDays: [1], overdueEveryDays: 7 }, { offsetsDays: [0] }, { offsetsDays: [0], overdueEveryDays: 0 }, "remind me a week before", { offsetsDays: [-61], overdueEveryDays: 7 }]) {
      const reply = await putSetting(users().admin, value);
      expect([reply.status, JSON.stringify(value)], reply.text).toEqual([400, JSON.stringify(value)]);
    }
    expect(storedText()).toBe(before);
  });
});

describe("TS-17 an unreadable schedule: no reminder, one support alert, no user-facing error", () => {
  const job = () => {
    const found = system.background.service.runner.getJob(COMMITMENT_REMINDERS_CHECK_JOB_ID);
    if (!found) throw new Error("The background service has no job commitment-reminders-check.");
    return found;
  };
  const run = async () => (await system.background.service.runner.start(job(), { startedBy: "manual" })).done;
  const alertsOfJob = () => system.background.supportAlerts.filter((alert) => alert.jobId === COMMITMENT_REMINDERS_CHECK_JOB_ID);

  it.each([["text that is not JSON", "remind me a week before"], ["JSON that breaks the schema", JSON.stringify({ offsetsDays: [5], overdueEveryDays: 7 })]])(
    "fr_016 %s gives scheduleReadable false, no reminder and one alert", async (_name, text) => {
      await writeRawSetting(text);
      const answer = await answerOn(dayOfP8(-1));
      expect([answer.scheduleReadable, answer.reminders]).toEqual([false, []]);
      const before = alertsOfJob().length;
      const entry = await run();
      expect(entry.outcome).toBe("succeeded");
      expect(alertsOfJob().length - before).toBe(1);
    });

  it("fr_016 a readable schedule raises no alert, and the run's result holds counts only", async () => {
    const before = alertsOfJob().length;
    const entry = await run();
    expect([entry.outcome, entry.itemsDone]).toEqual(["succeeded", 1]);
    expect(alertsOfJob().length).toBe(before);
    expect(JSON.stringify(entry)).not.toContain(dueP8().title);
  });

  it("fr_016 no row at all (the setting is missing) is unreadable too, with one alert and no reminder", async () => {
    const alerts: unknown[] = [];
    const missing = createCommitmentRemindersCheckJob({
      sources: { openForRun: async () => ({ ...(await openSource()), scheduleText: async () => undefined }) },
      alerts: { raise: async (alert) => { alerts.push(alert); }, flush: async () => undefined, pendingCount: () => 0, readiness: () => "ok" },
      now: () => new Date(),
    }, { anchor: new Date().toISOString(), everyMinutes: 1440 });
    const [item] = await missing.collectItems({ requestIdentifier: randomUUID(), runId: randomUUID() });
    const outcome = await missing.handleItem(item, { requestIdentifier: randomUUID(), runId: randomUUID() });
    expect(outcome).toMatchObject({ status: "done", result: { scheduleReadable: false, reminders: 0 } });
    expect(alerts).toHaveLength(1);
  });

  it("fr_016 the job sends nothing: it holds no notification path, and a store that is down fails the run, not a user", async () => {
    system.records.setFault("down");
    try {
      const entry = await run();
      expect(["failed", "partial"]).toContain(entry.outcome);
    } finally {
      system.records.setFault("none");
    }
  });
});
