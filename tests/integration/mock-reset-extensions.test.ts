// Integration test: reset clears the clock, faults and engine-played items of one run only.
// FR-015, NFR-003, SIM-PRN-06, SIM-MCK-06, T-INT-RESET (first half).
import { afterEach, describe, expect, it } from "vitest";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { bearer, buildEngineEvent, createRun, startMockControl, type CreatedRun, type RunningMockControl } from "../helpers/mock-control-harness";

let control: RunningMockControl | undefined;
afterEach(async () => { await control?.close(); control = undefined; });

async function playOn(url: string, run: CreatedRun): Promise<void> {
  await fetch(`${url}/v1/mock-runs/${run.runId}/clock`, {
    method: "PUT", headers: bearer(run.credential),
    body: JSON.stringify({ simulatedTime: "2026-12-07T09:00:00+11:00", rate: 208 }),
  });
  const post = await fetch(`${url}/v1/mock-runs/${run.runId}/engine-events`, {
    method: "POST", headers: bearer(run.credential), body: JSON.stringify(buildEngineEvent()),
  });
  expect(post.status).toBe(202);
  await fetch(`${url}/v1/mock-runs/${run.runId}/fault`, {
    method: "PUT", headers: bearer(run.credential), body: JSON.stringify({ mode: "throttled" }),
  });
}

describe("F-043 reset of mock-control extensions", () => {
  it("FR-015 returns run A to seed state while run B keeps its clock, fault and items", async () => {
    const intakeRegistry = new EngineIntakeRegistry();
    intakeRegistry.register("SYS-002", "mail.send", () => ({ outcome: "accepted" }));
    control = await startMockControl({ manager: new MockRunManager(100, intakeRegistry), intakeRegistry });
    const runA = await createRun(control.url, "sys-002");
    const runB = await createRun(control.url, "sys-002");
    await playOn(control.url, runA);
    await playOn(control.url, runB);

    const reset = await fetch(`${control.url}/v1/mock-runs/${runA.runId}/reset`, { method: "POST", headers: bearer(runA.credential) });
    expect(reset.status).toBe(204);

    const statusA = await (await fetch(`${control.url}/v1/mock-runs/${runA.runId}/status`, { headers: bearer(runA.credential) })).json();
    expect(statusA.faultMode).toBe("none");
    expect(statusA.simulatedClock).toBeUndefined();
    const itemsA = await (await fetch(`${control.url}/v1/mock-runs/${runA.runId}/engine-events`, { headers: bearer(runA.credential) })).json();
    expect(itemsA.receipts).toEqual([]);

    const statusB = await (await fetch(`${control.url}/v1/mock-runs/${runB.runId}/status`, { headers: bearer(runB.credential) })).json();
    expect(statusB.faultMode).toBe("throttled");
    expect(statusB.simulatedClock).toEqual({ simulatedTime: "2026-12-07T09:00:00+11:00", rate: 208 });
    const itemsB = await (await fetch(`${control.url}/v1/mock-runs/${runB.runId}/engine-events`, { headers: bearer(runB.credential) })).json();
    expect(itemsB.receipts).toHaveLength(1);
  });
});
