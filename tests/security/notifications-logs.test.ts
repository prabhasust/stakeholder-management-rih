// F-032 T052 (T-CON-10, T-LOG-01; FR-021, FR-042, NFR-INT-13): the records a notification leaves behind hold the operation, the outcome,
// the duration and the retry count, and no notification text and no recipient id. Looked at: the connector's diagnostics, the job's
// run history, its work items and the support alerts it raised, after a send, a failure and a mute.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { KIND_WORDS } from "../../packages/notification-rules/words";
import type { StartedSystem } from "../helpers/started-system";
import { NOTIFICATION_SEND_JOB_ID } from "../../services/background/src/jobs/notification-send";
import { raiseReminder, resetJobWorld, runSendJob, startJobWorld } from "../support/notification-job-world";
import { startTeamsHarness } from "../support/teams-connector-harness";

vi.setConfig({ testTimeout: 120_000 });

describe("T-CON-10 the connector's diagnostics", () => {
  it("fr_021 hold the operation, outcome, duration, retry count and request id, and nothing else", async () => {
    const h = await startTeamsHarness({ connector: { lowerLimits: { backOffMilliseconds: 5 } } });
    try {
      await h.connector.sendNotification({ requestId: "f032-log-1" }, { recipient: h.hubUsers[0], kind: "owner-changed" });
      h.manager.setFault(h.runId, "down");
      await h.connector.sendNotification({ requestId: "f032-log-2" }, { recipient: h.hubUsers[0], kind: "owner-changed" });
      expect(h.diagnostics).toHaveLength(2);
      for (const diagnostic of h.diagnostics) {
        expect(Object.keys(diagnostic).sort()).toEqual(["correlationIdentifier", "durationMilliseconds", "omittedFieldNames", "operation", "outcome", "requestIdentifier", "retryCount", "target"]);
      }
      expect(h.diagnostics.map((diagnostic) => diagnostic.outcome)).toEqual(["success", "unavailable"]);
      const text = JSON.stringify(h.diagnostics);
      expect(text).not.toContain(h.hubUsers[0]);
      for (const words of Object.values(KIND_WORDS)) expect(text).not.toContain(words);
    } finally {
      await h.close();
    }
  });
});

describe("T-LOG-01 the job's run history, work items and alerts", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startJobWorld(); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);
  beforeEach(async () => { await resetJobWorld(system); });

  it("fr_042 hold no recipient id and no notification words after a send and after a failure", async () => {
    const sent = await raiseReminder(system);
    await runSendJob(system);
    const failing = await raiseReminder(system);
    system.setMockFault(system.teamsMock.runId, "down");
    await runSendJob(system);
    system.setMockFault(system.teamsMock.runId, "none");

    const { history, items } = system.background.service;
    const everything = JSON.stringify({
      runs: await history.listForJob(NOTIFICATION_SEND_JOB_ID),
      items: await items.listForJob(NOTIFICATION_SEND_JOB_ID),
      alerts: system.background.supportAlerts,
    });
    expect(everything).toContain(sent.id);
    expect(everything).toContain(failing.id);
    expect(everything).not.toContain(sent.recipient);
    for (const words of Object.values(KIND_WORDS)) expect(everything).not.toContain(words);
    expect(everything).not.toContain(sent.record.id);
  });
});
