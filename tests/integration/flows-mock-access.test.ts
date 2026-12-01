// T026: the flows mock applies a copy of the seed access rule, and re-bases dates (FR-014, FR-017, SYN-SEED-03, SIM-MCK-16, TS-36).
// The access plant for the flows connector (CON-09) is PLANT-ACCESS-017, shaped as a flow run (F-048 FR-002).
import { readFileSync } from "node:fs";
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

// The plant's run name and times come from the seed, so the test follows the generated data.
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-007.json", "utf8")) as {
  records: Array<{ itemId: string; startOffsetMinutes: number; endOffsetMinutes: number; mockSeedForm: { flowName: string; name: string } }>;
};
const plant = seed.records.find((record) => record.itemId === "PLANT-ACCESS-017");
if (!plant) throw new Error("PLANT-ACCESS-017 is not in the flows seed");
const plantRuns = `${flowPath(plant.mockSeedForm.flowName)}/runs`;

describe("flows mock access and dates", () => {
  it("returns the access plant to the test persona and not to the read-only persona", async () => {
    harness = await startFlowsMock({ personaId: "MOCK-TEST-PERSONA" });
    const allowed = await harness.call("GET", plantRuns);
    const names = (allowed.body as { value: FlowRunBody[] }).value.map((run) => run.name);
    expect(names).toContain(plant.mockSeedForm.name);

    await harness.stop();
    harness = await startFlowsMock({ personaId: "MOCK-READONLY-PERSONA" });
    const denied = await harness.call("GET", plantRuns);
    expect(denied.status).toBe(200);
    expect((denied.body as { value: unknown[] }).value).toEqual([]);
    const one = await harness.call("GET", `${plantRuns}/${plant.mockSeedForm.name}`);
    expect(one.status).toBe(404);
  });

  it("returns start and end times equal to the mock start time plus the seed offsets", async () => {
    const mockStart = new Date("2026-12-01T10:00:00.000Z");
    harness = await startFlowsMock({ personaId: "MOCK-TEST-PERSONA", mockOptions: { now: () => mockStart } });
    const reply = await harness.call("GET", `${plantRuns}/${plant.mockSeedForm.name}`);
    const run = reply.body as FlowRunBody;
    const atOffset = (minutes: number) => new Date(mockStart.getTime() + minutes * 60_000).toISOString();
    expect(run.properties.startTime).toBe(atOffset(plant.startOffsetMinutes));
    expect(run.properties.endTime).toBe(atOffset(plant.endOffsetMinutes));
    // PLANT-ACCESS-017 starts 30 minutes before T and ends two minutes later.
    expect(run.properties.startTime).toBe("2026-12-01T09:30:00.000Z");
    expect(run.properties.endTime).toBe("2026-12-01T09:32:00.000Z");
  });

  it("refuses to create a run from a seed whose pack version differs from the pack", () => {
    const mock = createFlowsMock({ expectedPackVersion: "9.9.9" });
    expect(() => mock.createRun()).toThrow(/pack version/i);
  });
});
