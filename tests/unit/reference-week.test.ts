// Unit tests for the reference week: NFR-001, PD-03, NV-01. 60 events: the 12 event types on each of the 5 working days,
// one event per type per day, from Monday 09:00 to Friday 17:00.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVENT_TYPES } from "../../mocks/shared/engine-event";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { resolveStepTime } from "../../mocks/scenario-engine/scenario-time";
import { FAST_FACTOR } from "../../mocks/scenario-engine/timing";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { Scenario } from "../../mocks/scenario-engine/types";

const scenario = parseScenarioText(readFileSync("tests/scenarios/performance/reference-week.yaml", "utf8")) as Scenario;
const WORKING_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

describe("F-043 reference week", () => {
  it("NFR-001 has exactly 60 events and passes validation", () => {
    expect(scenario.steps).toHaveLength(60);
    expect(() => validateScenario(scenario)).not.toThrow();
  });

  it("PD-03 holds each of the 12 event types once on each of the 5 working days", () => {
    for (const day of WORKING_DAYS) {
      const types = scenario.steps.filter((step) => step.at.startsWith(day)).map((step) => step.event).sort();
      expect(types, day).toEqual([...EVENT_TYPES].sort());
    }
    expect(new Set(scenario.steps.map((step) => step.at.slice(0, 3)))).toEqual(new Set(WORKING_DAYS));
  });

  it("NFR-001 runs from Monday 09:00 to Friday 17:00, which at the fixed factor of 208 is 30 minutes", () => {
    const today = new Date("2026-12-09T10:00:00+11:00");
    const times = scenario.steps.map((step) => resolveStepTime(step.at, today).instant.getTime());
    expect(Math.min(...times)).toBe(resolveStepTime("Mon 09:00", today).instant.getTime());
    expect(Math.max(...times)).toBe(resolveStepTime("Fri 17:00", today).instant.getTime());
    const realMinutes = (Math.max(...times) - Math.min(...times)) / FAST_FACTOR / 60000;
    expect(realMinutes).toBeGreaterThanOrEqual(27);
    expect(realMinutes).toBeLessThanOrEqual(33);
  });

  it("NFR-001 plays in fast timing mode and names the requirement it measures", () => {
    expect(scenario.mode).toBe("fast");
    expect(scenario.trace).toContain("NFR-001");
  });
});
