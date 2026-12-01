// Integration test: the same scenario twice gives the same result. FR-014, NFR-004, SIM-PRN-07, SIM-DAT-04,
// SC-003, T-INT-REPEAT, NV-04.
import { readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RunReport } from "../../mocks/scenario-engine/types";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

const samples = readdirSync("tests/scenarios/samples").filter((name) => name.endsWith(".yaml")).map((name) => `samples/${name.replace(".yaml", "")}`);

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

/** What must not change between runs: order, outcomes and results. Request identifiers and real times may. */
function essentials(report: RunReport): unknown {
  return {
    result: report.result,
    events: report.events.map(({ stepIndex, eventType, action, target, outcome, reason, simulatedTime, personIds, itemIds }) =>
      ({ stepIndex, eventType, action, target, outcome, reason, simulatedTime, personIds, itemIds })),
    expectations: report.expectations.map(({ index, kind, outcome, reason }) => ({ index, kind, outcome, reason })),
  };
}

async function playInStepMode(scenarioId: string): Promise<RunReport> {
  const { run } = await play(simulation.env, scenarioId, { timingMode: "step" });
  while (run.status().state === "waiting-for-trigger") await run.trigger();
  return run.report();
}

describe("F-043 repeatable runs", () => {
  it.each(samples)("FR-014 %s gives the same event order and results in two fast and two step runs", async (scenarioId) => {
    const fastOne = essentials((await play(simulation.env, scenarioId)).report);
    const fastTwo = essentials((await play(simulation.env, scenarioId)).report);
    const stepOne = essentials(await playInStepMode(scenarioId));
    const stepTwo = essentials(await playInStepMode(scenarioId));
    expect(fastTwo).toEqual(fastOne);
    expect(stepOne).toEqual(fastOne);
    expect(stepTwo).toEqual(fastOne);
  });

  it("FR-014 same-time steps keep file order", async () => {
    const { report } = await play(simulation.env, "valid-scenarios/same-time-steps", { scenarioRoot: "tests/fixtures/f043" });
    expect(report.events.map((entry) => entry.stepIndex)).toEqual([1, 2, 3]);
    expect(simulation.env.testOnlyTarget.received.map((entry) => entry.action)).toEqual(["joiner", "mover", "leaver"]);
  });
});
