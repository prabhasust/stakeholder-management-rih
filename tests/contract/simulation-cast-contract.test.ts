// Contract tests for contracts/simulation-cast.schema.json: FR-032, FR-031, SIM-DAT-02.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateAgainstContract } from "../../mocks/shared/contract-loader";

const SCHEMA = "specs/043-scenario-engine-and-simulation/contracts/simulation-cast.schema.json";
interface CastJson extends Record<string, unknown> {
  people: Array<Record<string, unknown>>;
  probe: { targets: Array<Record<string, unknown>> };
}
const load = (name: string) => JSON.parse(readFileSync(`data/synthetic/generated/simulation/${name}`, "utf8")) as CastJson;

describe("F-043 simulation cast contract", () => {
  it("FR-032 the generated simulation-cast.json and sim-test-only-target.json validate", () => {
    expect(validateAgainstContract(SCHEMA, null, load("simulation-cast.json"))).toEqual([]);
    expect(validateAgainstContract(SCHEMA, null, load("sim-test-only-target.json"))).toEqual([]);
  });

  it("FR-032 rejects an undeclared property on the file and on a person", () => {
    const withExtra = { ...load("simulation-cast.json"), notes: "x" };
    expect(validateAgainstContract(SCHEMA, null, withExtra)).not.toEqual([]);
    const cast = load("simulation-cast.json");
    cast.people[0].realName = "x";
    expect(validateAgainstContract(SCHEMA, null, cast)).not.toEqual([]);
  });

  it("FR-031 rejects an address outside evo-sim.example and gov-sim.example", () => {
    const cast = load("simulation-cast.json");
    cast.people[1].address = "sim.engager01@example.com";
    expect(validateAgainstContract(SCHEMA, null, cast)).not.toEqual([]);
  });

  it("FR-031 rejects a government person on a client domain and a client person on the government domain", () => {
    const cast = load("simulation-cast.json");
    cast.people[0].address = "sim.engager09@evo-sim.example";
    expect(validateAgainstContract(SCHEMA, null, cast)).not.toEqual([]);
  });

  it("SIM-DAT-02 rejects a missing SIMULATED DATA marker", () => {
    const { marker: _marker, ...withoutMarker } = load("simulation-cast.json");
    expect(validateAgainstContract(SCHEMA, null, withoutMarker)).not.toEqual([]);
    expect(validateAgainstContract(SCHEMA, null, { ...load("simulation-cast.json"), marker: "simulated" })).not.toEqual([]);
  });

  it("CHK016 rejects a probe target inside the retail-facing scope or not sensitive", () => {
    const inScope = load("simulation-cast.json");
    inScope.probe.targets[0].itemScope = "stakeholder:retail-facing";
    expect(validateAgainstContract(SCHEMA, null, inScope)).not.toEqual([]);
    const general = load("simulation-cast.json");
    general.probe.targets[0].itemSensitivity = "general";
    expect(validateAgainstContract(SCHEMA, null, general)).not.toEqual([]);
  });
});
