// Integration test: the sample scenarios. FR-033, FR-001, FR-002, SC-001, SC-007, T-INT-SAMPLES, T-INT-ALL-FILES.
// The count assertion turns green only when every story's samples exist (T067 to T070, T088, T089, T096 to T102,
// T114); run one story's samples with `-t`.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EVENT_TYPES } from "../../mocks/shared/engine-event";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { Scenario } from "../../mocks/scenario-engine/types";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

const SAMPLES = "tests/scenarios/samples";
const sampleFiles = (): string[] => readdirSync(SAMPLES).filter((name) => name.endsWith(".yaml")).sort();
const load = (path: string): Scenario => parseScenarioText(readFileSync(path, "utf8")) as Scenario;

function yamlFilesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? yamlFilesUnder(path) : path.endsWith(".yaml") ? [path] : [];
  });
}

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

describe("F-043 sample scenarios", () => {
  it("FR-033 there are 14 sample files, all distinct", () => {
    const files = sampleFiles();
    expect(files).toHaveLength(14);
    const hashes = new Set(files.map((name) => createHash("sha256").update(readFileSync(join(SAMPLES, name))).digest("hex")));
    expect(hashes.size).toBe(14);
  });

  it("FR-033 there is at least one sample for each of the 12 event types, one probe and one proxy scenario", () => {
    const events = new Set(sampleFiles().flatMap((name) => load(join(SAMPLES, name)).steps.map((step) => step.event)));
    for (const type of EVENT_TYPES) expect(events.has(type), type).toBe(true);
    const names = sampleFiles();
    expect(names.some((name) => name.startsWith("probe-"))).toBe(true);
    expect(names.some((name) => name.startsWith("proxy-"))).toBe(true);
  });

  it("FR-033 each sample reports pass in the test-only-target profile", async () => {
    for (const name of sampleFiles()) {
      const { report } = await play(simulation.env, `samples/${name.replace(".yaml", "")}`);
      expect(report.result, name).toBe("pass");
    }
  });

  it("SC-007 every file under tests/scenarios/ and tests/fixtures/f043/valid-scenarios/ passes validation", () => {
    const files = [...yamlFilesUnder("tests/scenarios"), ...yamlFilesUnder("tests/fixtures/f043/valid-scenarios")];
    expect(files.length).toBeGreaterThan(14);
    for (const path of files) expect(() => validateScenario(load(path)), path).not.toThrow();
  });

  it("FR-033 every sample names the requirement ids it traces to", () => {
    for (const name of sampleFiles()) expect(load(join(SAMPLES, name)).trace.length, name).toBeGreaterThan(0);
  });
});
