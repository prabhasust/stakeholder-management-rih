// F-037 T058 (T-ENG-04, T-ENG-05; FR-021, US4-16, SIM-RT-08): the three F-043 samples that name a pack item play in the
// local profile, now that the feeds mock and the portal mock exist. Each gives `pass` and never "target not present";
// each step is recorded with exactly the id of its new item (CR-F037-03: 718001, 718002, 730003, 740003); and a step that
// still names an old id (PACK-ITEM-020) is refused by the feeds mock, nothing is added, and the report says so.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { Scenario } from "../../mocks/scenario-engine/types";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeAll(async () => { simulation = await startSimulation(); });
afterAll(async () => { await simulation.close(); });

const SAMPLES = "tests/scenarios/samples";
const FIXTURES = "tests/fixtures/public-sources/scenarios";
const load = (name: string): Scenario => parseScenarioText(readFileSync(`${SAMPLES}/${name}.yaml`, "utf8")) as Scenario;
const local = { targetProfile: "local" } as const;

describe("T-ENG-04 the three samples play in the local profile", () => {
  it.each([
    ["directory-change", ["PACK-ITEM-718001", "PACK-ITEM-718002", undefined]],
    ["policy-publish", ["PACK-ITEM-730003"]],
    ["user-action", ["PACK-ITEM-740003"]],
  ] as const)("%s gives pass, every step played, each recorded with exactly its own item", async (name, itemIds) => {
    const { run, report } = await play(simulation.env, `samples/${name}`, local);
    expect(report.result).toBe("pass");
    expect(report.events.map((event) => event.outcome)).toEqual(itemIds.map(() => "played"));
    expect(report.events.some((event) => event.outcome === "target-not-present")).toBe(false);
    // A departure step names no item: it copies the person's latest entry, so its record holds none.
    expect(run.log().map((entry) => entry.itemIds)).toEqual(itemIds.map((id) => (id ? [id] : [])));
  });

  it("validates each sample, so the new ids are ones a scenario file may name", () => {
    for (const name of ["directory-change", "policy-publish", "user-action"]) {
      expect(() => validateScenario(load(name)), name).not.toThrow();
    }
  });
});

describe("T-ENG-05 an item the feeds mock does not hold is refused", () => {
  it("PACK-ITEM-020 as a directory change is target-refused, and the report is not a pass", async () => {
    expect(readFileSync(`${SAMPLES}/directory-change.yaml`, "utf8")).not.toContain("PACK-ITEM-020");
    const { run, report } = await play(simulation.env, "directory-old-item-id", { ...local, scenarioRoot: FIXTURES });
    expect(run.log()[0].outcome).toBe("target-refused");
    expect(report.result).not.toBe("pass");
  });
});
