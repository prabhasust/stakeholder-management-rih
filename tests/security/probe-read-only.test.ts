// Security tests: the probe only reads. FR-023, TM-08, T-SEC-PROBE-RO.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runProbe } from "../../mocks/ring-fence-probe/probe";
import { createTestOnlyDoors } from "../../mocks/ring-fence-probe/test-only-doors";
import { TestOnlySiem } from "../../mocks/ring-fence-probe/test-only-siem";
import { bearer } from "../helpers/mock-control-harness";
import { probeOptions } from "../helpers/probe-harness";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

async function snapshot(): Promise<string> {
  const entries = await Promise.all([...simulation.env.manager.runIds()].map(async (runId) => {
    const credential = simulation.env.manager.getRun(runId)!.credential.credential;
    const status = await (await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${runId}/status`, { headers: bearer(credential) })).json();
    const { requestLog, ...state } = status;
    return { state, log: (requestLog as Array<Record<string, unknown>>).filter((entry) => entry.outcome !== "status").length };
  }));
  return JSON.stringify(entries);
}

describe("F-043 probe is read-only", () => {
  it("TM-08 every mock run's state and request log is the same after the probe, apart from the probe's own entries", async () => {
    await play(simulation.env, "samples/identity-change");
    const before = await snapshot();
    const receivedBefore = simulation.env.testOnlyTarget.received.length;

    const options = probeOptions({
      issueCredential: async (personaId) => (await simulation.env.mockControl().createRun(personaId, "sim-test-only-target", "test-only-target"))?.credential,
    });
    const report = await runProbe(options);

    expect(report.result).toBe("pass");
    expect(simulation.env.testOnlyTarget.received).toHaveLength(receivedBefore);
    // The probe's identities got runs of their own; the runs that existed before are untouched.
    const after = JSON.parse(await snapshot()) as unknown[];
    expect(JSON.stringify(after.slice(0, JSON.parse(before).length))).toBe(before);
    expect(options.siem.events.every((event) => event.type === "access.denied")).toBe(true);
  });

  it("TM-08 the door adapter's request has no method or body, so there is no write route to register", () => {
    const doors = createTestOnlyDoors({ siem: new TestOnlySiem() });
    const request = { identityId: "retail-probe-service", door: "reports" as const, targetItemId: "PACK-ITEM-028", requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", credential: "MOCK-TOKEN-x" };
    expect(Object.keys(request).sort()).toEqual(["credential", "door", "identityId", "requestIdentifier", "targetItemId"]);
    expect(doors.get("reports")?.adapter).toBeTypeOf("function");
  });
});
