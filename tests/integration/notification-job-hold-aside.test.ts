// F-032 T053 (T-CON-06, T-CON-11, T-CON-12; FR-007, FR-042, FR-045, NFR-AVL-11): what the `notification-send` job does when a send does
// not go through. When the mock is down the row is held aside with its reason, no run tries it again by itself, and the in-hub entry
// is there. A timeout after Teams may have accepted it is `outcome-unknown`: held aside, never sent again. A row found `sending` at
// the start of a run becomes `outcome-unknown`. On send-back the checks run again: a stored `no` stays `no`, a reminder whose
// commitment is gone is discarded as `source-record-withdrawn`. The SYS-006 notification delivery line is on this branch.
// Send-back is made by putting the held-aside item back to pending and starting a `send-back` run, which is what F-012's action does
// after it has audited the caller; the audit and the caller check are F-012's own tests.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NOTIFICATIONS, attemptsAtTeams, itemOf, raiseReminder, resetJobWorld, rowOf, runSendJob, sendBackItem, sendsToTeams, startJobWorld,
} from "../support/notification-job-world";
import type { StartedSystem } from "../helpers/started-system";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

describe("T-CON-06 the mock is down", () => {
  it("fr_007 the row is held aside with its reason, one alert is raised, and no run tries it again by itself", async () => {
    const raised = await raiseReminder(system);
    system.setMockFault(system.teamsMock.runId, "down");
    const run = await runSendJob(system);
    expect(run).toMatchObject({ itemsHandled: 1, itemsHeldAside: 1, failureCategory: "unavailable" });
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "held-aside" });
    expect(await itemOf(system, raised.id)).toMatchObject({ state: "held-aside", lastFailureCategory: "unavailable" });
    expect(system.background.supportAlerts.filter((alert) => alert.failureCategory === "unavailable")).toHaveLength(1);

    // The in-hub entry is the row itself: it is still there for the recipient, whatever happened to Teams.
    expect(system.records.readRows(NOTIFICATIONS)).toHaveLength(1);

    // Later, with the mock well again, a run does not send it: only an administrator's send-back moves it.
    system.setMockFault(system.teamsMock.runId, "none");
    const before = attemptsAtTeams(system).length;
    expect(before, "the failed send was tried within its call limits, and no message was taken").toBeGreaterThan(0);
    expect(sendsToTeams(system)).toHaveLength(0);
    await runSendJob(system);
    await runSendJob(system);
    expect(attemptsAtTeams(system)).toHaveLength(before);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "held-aside" });
  });
});

describe("T-CON-11 a timeout after Teams may have accepted the message", () => {
  it("fr_042 the row is `outcome-unknown`, held aside, and never sent again by a run", async () => {
    const raised = await raiseReminder(system);
    system.setMockFault(system.teamsMock.runId, "slow");
    const run = await runSendJob(system);
    expect(run).toMatchObject({ itemsHeldAside: 1, failureCategory: "outcome_unknown" });
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "outcome-unknown" });
    expect(await itemOf(system, raised.id)).toMatchObject({ state: "held-aside", lastFailureCategory: "outcome_unknown" });

    // Only one attempt was made: a timed-out send is not repeated inside the call either.
    system.setMockFault(system.teamsMock.runId, "none");
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const settled = attemptsAtTeams(system).length;
    await runSendJob(system);
    await runSendJob(system);
    expect(attemptsAtTeams(system)).toHaveLength(settled);
    expect(settled).toBe(1);
  }, 120_000);
});

describe("T-CON-12 a claimed row found at start-up", () => {
  it("fr_045 becomes `outcome-unknown` and is held aside, with no call to Teams", async () => {
    const raised = await raiseReminder(system);
    // The run that claimed it was cut off before it wrote a result.
    system.records.changeRow(NOTIFICATIONS, raised.id, { srih_teamsstate: "sending" });
    const run = await runSendJob(system);
    expect(run).toMatchObject({ itemsHandled: 1, itemsHeldAside: 1, failureCategory: "outcome_unknown" });
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "outcome-unknown" });
    expect(sendsToTeams(system)).toHaveLength(0);
  });
});

describe("FR-045 send-back runs the checks again", () => {
  it("a held-aside reminder that is still wanted is sent once, as one content-free message", async () => {
    const raised = await raiseReminder(system);
    system.setMockFault(system.teamsMock.runId, "down");
    await runSendJob(system);
    system.setMockFault(system.teamsMock.runId, "none");

    await sendBackItem(system, raised.id);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "sent" });
    expect(sendsToTeams(system)).toHaveLength(1);
    expect(await itemOf(system, raised.id)).toMatchObject({ state: "done" });
  });

  it("a stored `no` stays `no`: the item is discarded and nothing is sent", async () => {
    const raised = await raiseReminder(system);
    system.setMockFault(system.teamsMock.runId, "down");
    await runSendJob(system);
    system.setMockFault(system.teamsMock.runId, "none");
    // A scope change made while it was held aside (RS-50 does this in the same step; changeRow stands in for it).
    system.records.changeRow(NOTIFICATIONS, raised.id, { srih_teamsallowed: "no" });

    await sendBackItem(system, raised.id);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "discarded" });
    expect(sendsToTeams(system)).toHaveLength(0);
    expect((await itemOf(system, raised.id))?.result).toMatchObject({ delivery: "discarded", reasonCategory: "no-longer-needed" });
  });

  it("a reminder whose commitment is no longer open is discarded with the reason `source-record-withdrawn`", async () => {
    const raised = await raiseReminder(system);
    system.setMockFault(system.teamsMock.runId, "down");
    await runSendJob(system);
    system.setMockFault(system.teamsMock.runId, "none");
    system.records.changeRow("srih_commitments", raised.record.id, { srih_status: "done" });

    await sendBackItem(system, raised.id);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "discarded" });
    expect(sendsToTeams(system)).toHaveLength(0);
    expect((await itemOf(system, raised.id))?.result).toMatchObject({ delivery: "discarded", reasonCategory: "source-record-withdrawn" });
  });
});
