// Unit tests for the content the engine sends for a pack item: FR-010, SIM-DAT-09, SIM-DAT-10, SIM-PRN-08,
// SYN-SAF-10, T-UNIT-CONTENT.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildEngineEvent } from "../../mocks/scenario-engine/event-player";
import { loadScenarioContext } from "../../mocks/scenario-engine/scenario-validator";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { ScenarioStep } from "../../mocks/scenario-engine/types";

const context = loadScenarioContext();
const SIMULATED_FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";

const letterStep: ScenarioStep = {
  id: "letter", at: "Mon 09:00", event: "mail.send", from: "official.001@gov-sim.example",
  to: ["sim.engager01@evo-sim.example"], item: "PACK-ITEM-019",
};

describe("F-043 event content", () => {
  it("FR-010 the content sent for a pack item equals its realInterfaceForm, footer and restricted marking unchanged", () => {
    const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as {
      items: Array<{ itemId: string; realInterfaceForm: Record<string, unknown> }>;
    };
    const letter = cast.items.find((item) => item.itemId === "PACK-ITEM-019");
    const event = buildEngineEvent({
      step: letterStep, stepIndex: 1, scenarioRunId: "a".repeat(32), simulatedTime: "2026-12-07T09:00:00+11:00",
      requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", context, references: {}, today: new Date("2026-12-09T10:00:00+11:00"),
    });
    expect(event.items).toHaveLength(1);
    expect(event.items[0].content).toEqual(letter?.realInterfaceForm);
    expect(event.items[0].content.simulatedFooter).toBe(SIMULATED_FOOTER);
    expect(event.items[0].content.restrictedMarking).toBe("RESTRICTED – SYNTHETIC");
    expect(event.items[0]).toMatchObject({ itemId: "PACK-ITEM-019", sensitivity: "restricted", simulatedMarking: true });
  });

  it("FR-010 the event carries the people by pack identifier with their roles", () => {
    const event = buildEngineEvent({
      step: letterStep, stepIndex: 1, scenarioRunId: "a".repeat(32), simulatedTime: "2026-12-07T09:00:00+11:00",
      requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", context, references: {}, today: new Date("2026-12-09T10:00:00+11:00"),
    });
    expect(event.people.map((person) => [person.role, person.personId])).toEqual([["from", "PERSON-001"], ["to", "PERSON-002"]]);
  });

  it("FR-010 attachments are sent after the item and a pack item of the existing 18 is found too", () => {
    const event = buildEngineEvent({
      step: { ...letterStep, item: "PACK-ITEM-001", attachments: ["PACK-ITEM-002"] }, stepIndex: 1, scenarioRunId: "a".repeat(32),
      simulatedTime: "2026-12-07T09:00:00+11:00", requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11",
      context, references: {}, today: new Date("2026-12-09T10:00:00+11:00"),
    });
    expect(event.items.map((item) => item.itemId)).toEqual(["PACK-ITEM-001", "PACK-ITEM-002"]);
    for (const item of event.items) expect(JSON.stringify(item.content)).toContain("SIMULATED DATA");
  });

  it("SIM-DAT-10 a step naming an item not in the pack is refused at validation", () => {
    const scenario = { scenario: "t", mode: "fast", steps: [{ ...letterStep, item: "PACK-ITEM-555" }], trace: ["FR-010"] };
    expect(() => validateScenario(scenario)).toThrow(/item/i);
  });
});
