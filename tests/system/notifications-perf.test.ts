// F-032 T056, Phase 5 part (T-PERF-01; FR-007, NFR-001, NFR-PERF-08): a reminder row created through the store under the job's
// rules reaches the Teams mock, and both the in-hub row and the Teams message are within 5 minutes of the event. The times are read
// from the row (`raisedOn`, `teamsSentOn`) and from run history, never from a clock the test sets. No door or raise path is wired by
// hand: the row is made by the store call the job's own reminder step makes. The closing part (six kinds through the doors) is in
// `notifications-perf-kinds.test.ts` and is expected red until Phase 11.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { raiseReminder, resetJobWorld, rowOf, runSendJob, sendsToTeams, startJobWorld } from "../support/notification-job-world";

vi.setConfig({ testTimeout: 120_000 });

const FIVE_MINUTES_MS = 5 * 60 * 1000;

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

describe("T-PERF-01 Phase 5 part", () => {
  it("fr_007 the row and the Teams message are each within 5 minutes of the event", async () => {
    const raised = await raiseReminder(system);
    const history = await runSendJob(system);

    const row = rowOf(system, raised.id);
    const raisedOn = Date.parse(String(row.srih_raisedon));
    const sentOn = Date.parse(String(row.srih_teamssenton));
    expect(row.srih_teamsstate).toBe("sent");
    expect(Number.isNaN(raisedOn) || Number.isNaN(sentOn)).toBe(false);
    expect(sentOn - raisedOn).toBeGreaterThanOrEqual(0);
    expect(sentOn - raisedOn).toBeLessThan(FIVE_MINUTES_MS);
    // The run that sent it ended inside the same window, as run history records it.
    expect(history.outcome).not.toBe("failed");
    expect(Date.parse(String(history.endTime)) - raisedOn).toBeLessThan(FIVE_MINUTES_MS);
    expect(sendsToTeams(system)).toHaveLength(1);
  });
});
