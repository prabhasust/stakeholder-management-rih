// TS-24 FR-002 SC-003 NFR-ARC-10: the templates and the describe code hold no environment value.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JsonObject, loadFixture, readNonAustralianRegions } from "../fixtures/f011/build-profile";
import { AUSTRALIAN_REGIONS } from "../../scripts/profile-check/types";

// Built-in Azure role definitions are platform constants, not environment values (G-01 to G-10).
const BUILT_IN_ROLE_IDS = [
  "4633458b-17de-408a-b874-0445c86b69e6", // Key Vault Secrets User
  "7f951dda-4ed3-4680-a7ca-43fe172d538d", // AcrPull
  "acdd72a7-3385-48ef-bd42-f606fba81ae7", // Reader
  "73c42c96-874c-492b-b04d-ab87d138a893", // Log Analytics Reader
  "b24988ac-6180-42a0-ab88-20f7382dd24c", // Contributor
  "f58310d9-a9f6-439a-9e8d-f62e7b41a168", // Role Based Access Control Administrator
];

function filesIn(folder: string, suffix: string): string[] {
  return existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(suffix)).map((name) => `${folder}/${name}`) : [];
}

const FILES = [...filesIn("infra", ".bicep"), ...filesIn("infra/modules", ".bicep"), ...filesIn("scripts/hosting", ".ts")];

/** Every resource name, owner and cost-centre text and address range that a fixture holds (environment names are too short to search for). */
function fixtureValues(): string[] {
  const values = new Set<string>();
  for (const name of ["ust-internal", "client"] as const) {
    const profile = loadFixture(name);
    const units = [...(profile.environments as JsonObject[]), ...(profile.mockHub ? [profile.mockHub as JsonObject] : [])];
    for (const unit of units) {
      for (const group of ["resourceNames", "recoveryResourceNames"]) Object.values(unit[group] as Record<string, string>).forEach((value) => values.add(value));
      const tags = unit.tags as Record<string, string>;
      values.add(tags.owner);
      values.add(tags.costCentre);
      values.add(unit.addressSpace as string);
    }
  }
  return [...values];
}

describe("TS-24 FR-002 SC-003 no environment value in a template or in the describe code", () => {
  it("finds the Bicep templates and the describe code to search", () => {
    expect(FILES.some((file) => file.endsWith("environment.bicep"))).toBe(true);
    expect(FILES.some((file) => file.endsWith("describe-hosting.ts"))).toBe(true);
  });

  it.each(FILES)("%s holds no region code", (file) => {
    const text = readFileSync(file, "utf8").toLowerCase();
    for (const region of [...AUSTRALIAN_REGIONS, ...readNonAustralianRegions()]) expect(text, region).not.toContain(region);
  });

  it.each(FILES)("%s holds no GUID except a built-in role definition", (file) => {
    const guids = readFileSync(file, "utf8").match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) ?? [];
    expect(guids.filter((guid) => !BUILT_IN_ROLE_IDS.includes(guid.toLowerCase()))).toEqual([]);
  });

  it.each(FILES)("%s holds no number used as a budget", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(/\bamount\s*:\s*\d/);
  });

  it.each(FILES)("%s pulls no module from a registry (T-15): no br: or ts: reference", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(/['"](?:br|ts)(?::|\/)/);
  });

  it.each(FILES)("%s holds no ref: name", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(/\bref:[a-z]/);
  });

  it.each(FILES)("%s holds no resource name, owner, cost centre, environment name or address range from a fixture", (file) => {
    const text = readFileSync(file, "utf8");
    for (const value of fixtureValues()) expect(text, value).not.toContain(value);
  });
});
