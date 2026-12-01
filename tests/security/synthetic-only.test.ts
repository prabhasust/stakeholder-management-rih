// Security test: only invented people in simulation domains appear anywhere F-043 writes.
// FR-031, FR-022, NFR-006, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-02, SIM-ENV-05, SIM-PRN-01, SYN-PRN-01, PT-01, T-SEC-SYN.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS_PATH } from "../../mocks/scenario-engine/environment-guard";

const ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const SIMULATION_DOMAINS = ["evo-sim.example", "gov-sim.example"];
const CREDENTIAL_LIKE = /MOCK-TOKEN-|bearer\s|password|secret|api[-_]?key|client[-_]?secret|eyJ[A-Za-z0-9]/i;

function filesUnder(folder: string, extensions: string[]): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return filesUnder(path, extensions);
    return extensions.some((extension) => path.endsWith(extension)) ? [path] : [];
  });
}

const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as { people: Array<{ address: string }> };
const castAddresses = new Set(cast.people.map((person) => person.address));

function addressesIn(path: string): string[] {
  return readFileSync(path, "utf8").match(ADDRESS) ?? [];
}

describe("F-043 synthetic data only", () => {
  it("FR-031 every address in the generated simulation files is a cast address in a simulation domain", () => {
    for (const path of filesUnder("data/synthetic/generated/simulation", [".json"])) {
      for (const address of addressesIn(path)) {
        expect(SIMULATION_DOMAINS.some((domain) => address.endsWith(`@${domain}`)), `${path}: ${address}`).toBe(true);
        expect(castAddresses.has(address), `${path}: ${address}`).toBe(true);
      }
    }
  });

  it("FR-022 every address in tests/scenarios/ is a cast address in a simulation domain", () => {
    const files = filesUnder("tests/scenarios", [".yaml"]);
    for (const path of files) {
      for (const address of addressesIn(path)) {
        expect(castAddresses.has(address), `${path}: ${address}`).toBe(true);
      }
    }
  });

  it("NFR-006 every address in any file under .sim-output/ is a cast address", () => {
    for (const path of filesUnder(".sim-output", [".json", ".log", ".txt", ".jsonl"])) {
      for (const address of addressesIn(path)) expect(castAddresses.has(address), `${path}: ${address}`).toBe(true);
    }
  });

  it("SIM-ENV-05 settings and scenario files hold no credential", () => {
    const files = [...filesUnder("tests/scenarios", [".yaml"]), DEFAULT_SETTINGS_PATH];
    for (const path of files) expect(readFileSync(path, "utf8"), path).not.toMatch(CREDENTIAL_LIKE);
  });

  it("SIM-DAT-01 the cast file names no real-looking address and no phone or government identifier pattern", () => {
    const text = readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8");
    expect(text).not.toMatch(/\b\d{3}[ -]\d{3}[ -]\d{3}\b/);
    expect(text).not.toMatch(/\+61|\b04\d{2} ?\d{3} ?\d{3}\b/);
    expect(text).not.toMatch(/\b[A-Z]{1,2}\d{7}\b/);
  });
});
