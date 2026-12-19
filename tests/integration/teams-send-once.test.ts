// F-032 T051 (T-CON-08 and the duplicate-mode part of T-MCK-20; FR-008, FR-042, SIM-CON-05, NFR-INT-03): nothing de-duplicates at the
// connector or the mock, so once-only is the job's. The same notification passed to the connector twice gives two copies at the
// mock; the mock in duplicate mode holds two copies of one send; but the same event raised twice gives one send by the job and one
// row in the job's sent record. The SYS-006 notification delivery line is on this branch (owner commit ea234179), so this file is
// not expected-blocked.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startJobWorld, raiseReminder, raiseReminderAgain, resetJobWorld, rowOf, runSendJob, sendsToTeams } from "../support/notification-job-world";
import { startTeamsHarness } from "../support/teams-connector-harness";
import type { StartedSystem } from "../helpers/started-system";

vi.setConfig({ testTimeout: 120_000 });

describe("T-CON-08 and T-MCK-20 the connector and the mock never de-duplicate", () => {
  it("passes the same notification twice and the mock holds two copies", async () => {
    const h = await startTeamsHarness();
    try {
      const call = { recipient: h.hubUsers[0], kind: "commitment-reminder" as const };
      expect((await h.connector.sendNotification({ requestId: "f032-dup-1" }, call)).status).toBe("success");
      expect((await h.connector.sendNotification({ requestId: "f032-dup-1" }, call)).status).toBe("success");
      expect(h.mock.messagesOf(h.runId, h.hubUsers[0]).filter((message) => message.origin === "hub")).toHaveLength(2);
    } finally {
      await h.close();
    }
  });

  it("holds two copies of one send when the mock is in duplicate mode", async () => {
    const h = await startTeamsHarness();
    try {
      h.manager.setFault(h.runId, "duplicate");
      const result = await h.connector.sendNotification({ requestId: "f032-dup-2" }, { recipient: h.hubUsers[0], kind: "risk-escalated" });
      expect(result.status).toBe("success");
      expect(h.mock.messagesOf(h.runId, h.hubUsers[0]).filter((message) => message.origin === "hub")).toHaveLength(2);
    } finally {
      await h.close();
    }
  });
});

describe("the same event raised twice gives one job send and one sent record", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startJobWorld(); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);
  beforeEach(async () => { await resetJobWorld(system); });

  it("fr_008 the second raise is refused by the store, and a run sends the one row once", async () => {
    const raised = await raiseReminder(system, "once-1");
    const again = await raiseReminderAgain(system, raised, "once-1");
    expect(again).toMatchObject({ status: "failure", error: { category: "conflict" } });
    expect(system.records.readRows("srih_notifications")).toHaveLength(1);

    await runSendJob(system);
    expect(sendsToTeams(system)).toHaveLength(1);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "sent" });
  });

  it("fr_042 a second run finds nothing to send: the row is the sent record", async () => {
    const raised = await raiseReminder(system, "once-2");
    await runSendJob(system);
    await runSendJob(system);
    await runSendJob(system);
    expect(sendsToTeams(system)).toHaveLength(1);
    expect(rowOf(system, raised.id).srih_teamssenton, "the delivery time is written once").toBeTruthy();
  });
});
