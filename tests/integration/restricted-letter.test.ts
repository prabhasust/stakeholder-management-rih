// Integration test: a restricted letter keeps its markings, and its capture is "not checked", not decided here.
// FR-010, FR-013, FR-019, SIM-MCK-10, SIM-DAT-09, SYN-SAF-10, CHK037, S1.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sharedExpectationCheckers } from "../../mocks/scenario-engine/expectation-checkers";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

describe("F-043 restricted letter", () => {
  it("FR-010 reaches the test-only target with its restricted marking and simulated-data marking unchanged", async () => {
    const seen: unknown[] = [];
    simulation.env.manager.intakeRegistry.register("test-only-target", "mail.send", (event) => { seen.push(event.items[0]); return { outcome: "accepted" }; });
    await play(simulation.env, "valid-scenarios/restricted-letter", { scenarioRoot: "tests/fixtures/f043" });
    const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as {
      items: Array<{ itemId: string; realInterfaceForm: Record<string, unknown> }>;
    };
    const form = cast.items.find((item) => item.itemId === "PACK-ITEM-019")!.realInterfaceForm;
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ itemId: "PACK-ITEM-019", sensitivity: "restricted", simulatedMarking: true, content: form });
    expect(form.restrictedMarking).toBe("RESTRICTED – SYNTHETIC");
    expect(form.simulatedFooter).toBe("SIMULATED DATA – NOT A REAL COMMUNICATION");
  });

  it("FR-013 the report shows that check as not-checked, and the run is not a pass", async () => {
    const { report } = await play(simulation.env, "valid-scenarios/restricted-letter", { scenarioRoot: "tests/fixtures/f043" });
    expect(report.events[0].outcome).toBe("played");
    expect(report.expectations[0]).toMatchObject({ kind: "capture_item_for", outcome: "not-checked", reason: "checker-not-present" });
    expect(report.result).toBe("incomplete");
  });

  it("CHK037 the test does not decide S1: no capture checker is registered by this feature", async () => {
    expect(sharedExpectationCheckers.get("capture_item_for")).toBeUndefined();
    expect(sharedExpectationCheckers.get("no_capture_item_for")).toBeUndefined();
    expect(sharedExpectationCheckers.get("siem_event")).toBeUndefined();
  });
});
