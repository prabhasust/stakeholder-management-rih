// F-032 T054 (T-RACE-01; FR-043, FR-010): a scope change that races the job. If it lands before the job claims the row, no call is made
// and the row is `not-sent` with the reason `teams-not-allowed`. If it lands after the claim, exactly one content-free message goes, the
// row is `sent`, and `teamsAllowed` is `no` (the change reaches the row, never the message already on its way). The change is made on
// the stored row the way RS-50 does it in its own step (tests/system/notifications-scope-change.test.ts proves that hook through the
// backend's scope-change port); here the job is driven item by item so the change can land at the exact moment.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createNotificationSendJob, NOTIFICATION_SEND_JOB_ID } from "../../services/background/src/jobs/notification-send";
import { createSimulatedNotificationSend } from "../../scripts/simulated-notification-send";
import type { Job } from "../../services/background/src/domain/job";
import type { StartedSystem } from "../helpers/started-system";
import { NOTIFICATIONS, raiseReminder, resetJobWorld, rowOf, sendsToTeams, startJobWorld } from "../support/notification-job-world";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const context = { requestIdentifier: "f032-race", runId: "f032-race-run" };
const everyMinute = { anchor: new Date().toISOString(), everyMinutes: 1 };

/** A job whose sender first runs `beforeSend`, so a test can change the row after the claim and before the call. */
function jobWith(beforeSend?: () => void): Job {
  const dependencies = createSimulatedNotificationSend({ records: system.recordsMock, teams: system.teamsMock });
  const sender = { send: async (requestId: string, input: { recipient: string; kind: string }) => { beforeSend?.(); return dependencies.sender.send(requestId, input); } };
  return createNotificationSendJob({ ...dependencies, sender }, everyMinute);
}

/** One pass over the job's items, as a run would make it. */
async function runOnce(job: Job) {
  const outcomes = [];
  for (const item of await job.collectItems(context)) outcomes.push(await job.handleItem({ ...item, state: "in-progress" }, context));
  return outcomes;
}

describe("T-RACE-01", () => {
  it("fr_043 a change before the claim gives no call and `not-sent` with the reason `teams-not-allowed`", async () => {
    const raised = await raiseReminder(system);
    const job = jobWith();
    const items = await job.collectItems(context);
    expect(items).toHaveLength(1);
    // The change lands after the job read the row and before it claims it.
    system.records.changeRow(NOTIFICATIONS, raised.id, { srih_teamsallowed: "no" });
    const outcome = await job.handleItem({ ...items[0], state: "in-progress" }, context);
    // The row held `yes` when it was read, so the claim to `sending` is refused by the store (RS-49: sending needs `yes`).
    expect(sendsToTeams(system)).toHaveLength(0);
    expect(outcome.status).not.toBe("done");

    // The next pass reads the row as `no`, and settles it without a call.
    const second = await runOnce(job);
    expect(second).toHaveLength(1);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "not-sent", srih_notsentreason: "teams-not-allowed" });
    expect(sendsToTeams(system)).toHaveLength(0);
  });

  it("fr_043 a change after the claim gives exactly one content-free message, row `sent`, `teamsAllowed` `no`", async () => {
    const raised = await raiseReminder(system);
    const job = jobWith(() => system.records.changeRow(NOTIFICATIONS, raised.id, { srih_teamsallowed: "no" }));
    const outcomes = await runOnce(job);
    expect(outcomes).toEqual([expect.objectContaining({ status: "done", result: expect.objectContaining({ delivery: "sent" }) })]);
    expect(sendsToTeams(system)).toHaveLength(1);
    expect(sendsToTeams(system)[0].body).toMatchObject({ previewText: { content: "Commitment reminder" } });
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "sent", srih_teamsallowed: "no" });
    expect(NOTIFICATION_SEND_JOB_ID).toBe("notification-send");
  });
});
