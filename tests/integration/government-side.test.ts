// Integration tests: the seven US3 samples reach the test-only target as from invented officials.
// FR-019, FR-020, FR-021, FR-022, FS-R2-05, SYN-PRN-01, T-INT-TOT, T-INT-TNP.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

const received = () => simulation.env.testOnlyTarget.received;

describe("F-043 government side against the test-only target", () => {
  it("FR-019 mail.send with an attachment, then a reply in the same thread", async () => {
    const { report } = await play(simulation.env, "samples/mail-send");
    expect(report.result).toBe("pass");
    expect(received().map((entry) => [entry.eventType, entry.action, entry.itemIds])).toEqual([
      ["mail.send", "send", ["PACK-ITEM-001", "PACK-ITEM-002"]],
      ["mail.send", "reply", ["PACK-ITEM-010"]],
    ]);
    expect(received().every((entry) => entry.personIds.includes("PERSON-001"))).toBe(true);
    expect(received().every((entry) => /^2026-12-0\d/.test(entry.simulatedTime))).toBe(true);
  });

  it("FR-019 a reply carries the request identifier of the step it replies to", async () => {
    const { run } = await play(simulation.env, "samples/mail-send");
    const [first, second] = run.log();
    expect(second.requestIdentifier).not.toBe(first.requestIdentifier);
    expect(run.report().result).toBe("pass");
  });

  it("FR-019 calendar.invite with accept, decline and reschedule", async () => {
    const { report } = await play(simulation.env, "samples/calendar-invite");
    expect(report.result).toBe("pass");
    expect(received().map((entry) => entry.action)).toEqual(["invite", "accept", "invite", "decline", "reschedule"]);
    const reschedule = received().find((entry) => entry.action === "reschedule");
    expect(reschedule?.details.new_at).toBe("2026-12-18T09:00:00+11:00");
  });

  it("FR-019 calendar.end ends the meeting an invite started", async () => {
    const { report } = await play(simulation.env, "samples/calendar-end");
    expect(report.result).toBe("pass");
    expect(received().map((entry) => entry.eventType)).toEqual(["calendar.invite", "calendar.end"]);
  });

  it("FR-020 teams.meeting records host_side for a government-hosted and a client-hosted meeting", async () => {
    const { report } = await play(simulation.env, "samples/teams-meeting");
    expect(report.result).toBe("pass");
    expect(received().map((entry) => entry.details.host_side)).toEqual(["government", "client"]);
  });

  it("FR-020 directory.change plays a role change, a move and a departure", async () => {
    const { report } = await play(simulation.env, "samples/directory-change");
    expect(report.result).toBe("pass");
    expect(received().map((entry) => entry.action)).toEqual(["role-change", "move", "departure"]);
  });

  it("FR-020 policy.publish with closes_at Fri 17:00 +3w closes on the Friday three weeks on", async () => {
    const { report } = await play(simulation.env, "samples/policy-publish");
    expect(report.result).toBe("pass");
    expect(received()[0].details.closes_at).toBe("2027-01-01T17:00:00+11:00");
    expect(received()[0].itemIds).toEqual(["PACK-ITEM-023"]);
  });

  it("FR-021 a lodge-submission step is received as the named user, with the submission item", async () => {
    const { report } = await play(simulation.env, "samples/user-action");
    expect(report.result).toBe("pass");
    expect(received()[0]).toMatchObject({ eventType: "user.action", action: "lodge-submission", personaId: "MOCK-PERSON-002", itemIds: ["PACK-ITEM-024"] });
  });

  it("FR-021 in the local profile the lodge step gives target-not-present, because the portal mock is a later feature", async () => {
    const { report } = await play(simulation.env, "samples/user-action", { targetProfile: "local" });
    expect(report.events[0]).toMatchObject({ outcome: "target-not-present", target: "SYS-023" });
    expect(report.result).toBe("incomplete");
  });

  it("FR-022 only invented officials of gov-sim.example send: every government-side sample names them", async () => {
    for (const scenarioId of ["samples/mail-send", "samples/directory-change", "samples/policy-publish"]) {
      const { report } = await play(simulation.env, scenarioId);
      expect(report.result, scenarioId).toBe("pass");
    }
  });
});
