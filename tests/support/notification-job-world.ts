// F-032 test support: the `notification-send` job in the started system (Phase 5). A test starts the system, stops the background
// timer so it alone decides when the job runs, raises reminder rows through CON-08 as the job's own identity, runs the job, and
// reads the rows, the Teams mock's log and the job's work items. Synthetic data only.
import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { createNotificationJobCallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { notificationRowId, reminderEventKey } from "../../packages/notification-rules/event-keys";
import { NOTIFICATION_SEND_JOB_ID } from "../../services/background/src/jobs/notification-send";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import type { WorkItem } from "../../services/background/src/domain/job";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "./register-doors";
import { seedTable, userMayOpen, type SeedRow } from "./seed-rows";

export const NOTIFICATIONS = "srih_notifications";

/** An instant whose Canberra time is 07:00 (20:00 UTC in summer). The step raises only from its step time of the day, so whatever the day, nothing is raised. */
const beforeEveryStep = (): Date => new Date("2026-12-01T20:00:00Z");

/** Starts the system with the background timer stopped, so the job runs only when a test says so. */
export async function startJobWorld(): Promise<StartedSystem> {
  // The job's own reminder step must raise nothing here (these tests count rows one by one): its clock stands at 08:00 Canberra, before every step time.
  // The tests of the step itself (notifications-reminders*.test.ts) build their own job with a clock they set.
  const system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined, reminderClock: () => beforeEveryStep() });
  system.background.service.scheduler.stopTimer();
  return system;
}

/** Puts the records mock and the Teams mock back to their seeded state, and forgets the job's work items. */
export async function resetJobWorld(system: StartedSystem): Promise<void> {
  system.records.reset();
  system.teamsMock.mock.resetRun(system.teamsMock.runId);
  system.setMockFault(system.teamsMock.runId, "none");
  for (const item of await system.background.service.items.listForJob(NOTIFICATION_SEND_JOB_ID)) {
    await system.background.service.items.put({ ...item, state: "discarded", discarded: true });
  }
}

export interface RaisedReminder { id: string; recipient: string; record: SeedRow }

/** A general Network commitment, and the hub user who owns it (the one recipient it names). */
export function aCommitment(system: StartedSystem): { record: SeedRow; owner: string } {
  const users = Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));
  const record = seedTable("srih_commitments").find((candidate) =>
    candidate.record.scope === "network" && candidate.record.sensitivity === "general" && users.includes(String(candidate.row._srih_responsibleperson_value)));
  if (!record || !userMayOpen(String(record.row._srih_responsibleperson_value), record)) throw new Error("The seed holds no general Network commitment with a seeded owner.");
  return { record, owner: String(record.row._srih_responsibleperson_value) };
}

const jobContext = (system: StartedSystem) =>
  createNotificationJobCallContext("notification-job-test", system.recordsMock.run.notificationJobToken, createRequestContext());
const store = (system: StartedSystem) =>
  new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });

/** Raises one reminder row the way the job's own reminder step will: once-only id, state `pending`. `dayPart` makes the event unique to a test. */
export async function raiseReminder(system: StartedSystem, dayPart: string = randomUUID()): Promise<RaisedReminder> {
  return raiseReminderFor(system, aCommitment(system).record, dayPart);
}

/** The same, for a chosen seeded commitment (T104's pack raises one for each scope and level). Its owner is the one recipient. */
export async function raiseReminderFor(system: StartedSystem, record: SeedRow, dayPart: string = randomUUID()): Promise<RaisedReminder> {
  const owner = String(record.row._srih_responsibleperson_value);
  const eventKey = reminderEventKey(record.id, dayPart);
  const id = notificationRowId(eventKey, owner);
  const created = await store(system).createReminderNotification(jobContext(system), { id, eventKey, record: record.id, recipient: owner, raisedOn: new Date().toISOString() });
  expect(created.status, JSON.stringify(created)).toBe("success");
  return { id, recipient: owner, record };
}

/** Raises the same reminder again; the store refuses the second create (RS-47), which is the once-only rule. */
export async function raiseReminderAgain(system: StartedSystem, raised: RaisedReminder, dayPart: string) {
  const eventKey = reminderEventKey(raised.record.id, dayPart);
  return store(system).createReminderNotification(jobContext(system), {
    id: notificationRowId(eventKey, raised.recipient), eventKey, record: raised.record.id, recipient: raised.recipient, raisedOn: new Date().toISOString(),
  });
}

/** One run of the `notification-send` job, now, as a manual trigger would start it. It resolves when the run has ended. */
export async function runSendJob(system: StartedSystem, startedBy: "manual" | "send-back" = "manual"): Promise<RunHistoryEntry> {
  const { runner } = system.background.service;
  const job = runner.getJob(NOTIFICATION_SEND_JOB_ID);
  if (!job) throw new Error("The background service has no notification-send job.");
  return (await runner.start(job, { startedBy })).done;
}

export const rowOf = (system: StartedSystem, id: string): Record<string, unknown> => system.records.readRow(NOTIFICATIONS, id) as Record<string, unknown>;

export async function itemOf(system: StartedSystem, id: string): Promise<WorkItem | undefined> {
  return system.background.service.items.get(`${NOTIFICATION_SEND_JOB_ID}:${id}`);
}

const postsToTeams = (system: StartedSystem) => system.teamsMock.mock.requestLog(system.teamsMock.runId).filter((entry) => entry.method === "POST");

/** The messages the Teams mock accepted (204): one for each message sent, whatever failed attempts came before it. */
export const sendsToTeams = (system: StartedSystem) => postsToTeams(system).filter((entry) => entry.outcome === "204");

/** Every send request that reached the mock, failed ones too: what a run costs the mock, and what "no retry" is measured by. */
export const attemptsAtTeams = (system: StartedSystem) => postsToTeams(system);

/** Sends an item back as an administrator would: the item goes `pending` again and a send-back run starts (F-012 audits the real action). */
export async function sendBackItem(system: StartedSystem, id: string): Promise<RunHistoryEntry> {
  const { items } = system.background.service;
  const item = await itemOf(system, id);
  if (!item || item.state !== "held-aside") throw new Error("The item is not held aside.");
  const { heldAsideAt, heldAsideRunId, ...rest } = item;
  void heldAsideAt; void heldAsideRunId;
  await items.put({ ...rest, state: "pending" });
  return runSendJob(system, "send-back");
}
