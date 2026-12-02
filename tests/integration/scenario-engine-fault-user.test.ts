// Integration tests: fault.set and user.action. FR-007, FR-009, SIM-MCK-05, TM-05, T-INT-FAULT, T-INT-USER.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bearer } from "../helpers/mock-control-harness";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

const FIXTURE_ROOT = "tests/fixtures/f043";
let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

async function faultOf(runId: string, credential: string): Promise<string> {
  const response = await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${runId}/status`, { headers: bearer(credential) });
  return (await response.json()).faultMode as string;
}

describe("F-043 fault.set", () => {
  it("FR-007 sets each of the five mock faults, and clear sets none", async () => {
    const { run } = await play(simulation.env, "valid-scenarios/five-faults", { scenarioRoot: FIXTURE_ROOT, timingMode: "step" });
    const seen: string[] = [];
    for (let step = 0; step < 6; step += 1) {
      await run.trigger();
      const mail = run.mockRuns().get("SYS-002")!;
      seen.push(await faultOf(mail.runId, mail.credential));
    }
    expect(seen).toEqual(["down", "slow", "throttled", "bad_data", "duplicate", "none"]);
  });

  it("FR-007 the end of the run clears a fault the scenario left set", async () => {
    simulation.env.manager.intakeRegistry.register("SYS-002", "mail.send", () => ({ outcome: "accepted" }));
    const { run } = await play(simulation.env, "valid-scenarios/fault-then-intake", { scenarioRoot: FIXTURE_ROOT, targetProfile: "local" });
    const mail = run.mockRuns().get("SYS-002")!;
    expect(await faultOf(mail.runId, mail.credential)).toBe("none");
  });

  it("FR-007 intake still works on a mock that is down", async () => {
    simulation.env.manager.intakeRegistry.register("SYS-002", "mail.send", () => ({ outcome: "accepted" }));
    const { report } = await play(simulation.env, "valid-scenarios/fault-then-intake", { scenarioRoot: FIXTURE_ROOT, targetProfile: "local" });
    expect(report.events.map((entry) => entry.outcome)).toEqual(["played", "played"]);
    expect(report.result).toBe("pass");
  });
});

describe("F-043 user.action", () => {
  it("FR-009 each action reaches the target with the named user's persona, never the engine's or the control token", async () => {
    const { report } = await play(simulation.env, "valid-scenarios/user-test-actions", { scenarioRoot: FIXTURE_ROOT });
    expect(report.result).toBe("pass");
    const received = simulation.env.testOnlyTarget.received;
    expect(received.map((entry) => entry.personaId)).toEqual(["MOCK-PERSON-005", "MOCK-PERSON-002"]);
    expect(received.map((entry) => entry.personaId)).not.toContain("MOCK-TEST-PERSONA");
    expect(JSON.stringify(received)).not.toContain(simulation.controlCredential);
  });

  it("FR-009 each user acts through a mock run of their own persona", async () => {
    const { run } = await play(simulation.env, "valid-scenarios/user-test-actions", { scenarioRoot: FIXTURE_ROOT });
    const keys = [...run.mockRuns().keys()];
    expect(keys).toContain("test-only-target|MOCK-PERSON-005");
    expect(keys).toContain("test-only-target|MOCK-PERSON-002");
  });
});
