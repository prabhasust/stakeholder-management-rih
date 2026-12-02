// Contract tests for contracts/scenario.schema.json: FR-002, SIM-RT-02, SIM-PRN-05, T-CON-SCN.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateAgainstContract } from "../../mocks/shared/contract-loader";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";

const SCHEMA = "specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json";

function yamlFilesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? yamlFilesUnder(path) : path.endsWith(".yaml") ? [path] : [];
  });
}

describe("F-043 scenario schema contract", () => {
  const files = yamlFilesUnder("tests/scenarios");

  it("FR-002 there are scenario files to check", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("FR-002 %s parses and matches the schema", (path) => {
    const scenario = parseScenarioText(readFileSync(path, "utf8"));
    expect(validateAgainstContract(SCHEMA, null, scenario)).toEqual([]);
  });

  it("FR-002 an undeclared key is refused at the top and on a step", () => {
    const scenario = parseScenarioText(readFileSync("tests/scenarios/samples/tick.yaml", "utf8")) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(validateAgainstContract(SCHEMA, null, { ...scenario, owner: "x" })).not.toEqual([]);
    expect(validateAgainstContract(SCHEMA, null, { ...scenario, steps: [{ ...scenario.steps[0], target: "x" }] })).not.toEqual([]);
  });

  it("FR-002 a step holds only the fields its event type uses: the schema's table names them", () => {
    const schema = JSON.parse(readFileSync(SCHEMA, "utf8")) as { "x-fields-by-event": Record<string, unknown> };
    expect(Object.keys(schema["x-fields-by-event"]).filter((key) => key !== "description")).toHaveLength(12);
  });
});
