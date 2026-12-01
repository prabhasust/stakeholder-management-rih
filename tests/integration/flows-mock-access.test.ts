// T026: the flows mock applies a copy of the seed access rule, and re-bases dates (FR-014, FR-017, SYN-SEED-03, SIM-MCK-16, TS-36).
import { afterEach, describe, expect, it } from "vitest";
import { createFlowsMock } from "../../mocks/flows/server";
import { flowPath, startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

interface FlowRunBody {
  name: string;
  properties: { startTime: string; endTime?: string };
}

describe("flows mock access and dates", () => {
  it("returns the access plant to the background service persona and not to the read-only persona", async () => {
    harness = await startFlowsMock();
    const allowed = await harness.call("GET", `${flowPath("synthetic-digest-flow")}/runs`);
    const names = (allowed.body as { value: FlowRunBody[] }).value.map((run) => run.name);
    expect(names).toContain("synthetic-run-004");

    await harness.stop();
    harness = await startFlowsMock({ personaId: "MOCK-READONLY-PERSONA" });
    const denied = await harness.call("GET", `${flowPath("synthetic-digest-flow")}/runs`);
    expect(denied.status).toBe(200);
    expect((denied.body as { value: unknown[] }).value).toEqual([]);
    const one = await harness.call("GET", `${flowPath("synthetic-digest-flow")}/runs/synthetic-run-004`);
    expect(one.status).toBe(404);
  });

  it("returns start and end times equal to the mock start time plus the seed offsets", async () => {
    const mockStart = new Date("2026-12-01T10:00:00.000Z");
    harness = await startFlowsMock({ mockOptions: { now: () => mockStart } });
    const reply = await harness.call("GET", `${flowPath("synthetic-digest-flow")}/runs/synthetic-run-004`);
    const run = reply.body as FlowRunBody;
    // FLOW-RUN-004 starts 120 minutes before T and ends two minutes later.
    expect(run.properties.startTime).toBe("2026-12-01T08:00:00.000Z");
    expect(run.properties.endTime).toBe("2026-12-01T08:02:00.000Z");
  });

  it("refuses to create a run from a seed whose pack version differs from the pack", () => {
    const mock = createFlowsMock({ expectedPackVersion: "9.9.9" });
    expect(() => mock.createRun()).toThrow(/pack version/i);
  });
});
