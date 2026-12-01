// The committed test list is invented-only: FR-014, NFR-002 (TS-14, NV-02).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { TEST_LIST_MARKER, parseOfficeHolderList } from "../../data/synthetic/office-holder-list";

const listText = readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv", "utf8");
const list = parseOfficeHolderList(listText, "test list");
const readme = readFileSync("tests/fixtures/name-screening/README.md", "utf8");
const organisations = JSON.parse(readFileSync("data/synthetic/organisations/organisations.json", "utf8")) as Array<{ officialName: string; shortName: string }>;
const resources = loadScreeningResources();

/** The one fictional organisation the README names, written as `Fictional organisation: <name>`. */
const fictionalOrganisation = readme.match(/^Fictional organisation: (.+)$/m)?.[1].trim() ?? "";

describe("FR-014 the test list is invented only", () => {
  it("starts with the marker line, exactly as the contract gives it", () => {
    expect(listText.split(/\r?\n/)[0]).toBe(TEST_LIST_MARKER);
  });

  it("gives every entry the one fictional organisation named in the README", () => {
    expect(fictionalOrganisation.length).toBeGreaterThan(0);
    for (const entry of list.entries) expect(entry.organisation, `line ${entry.lineNumber}`).toBe(fictionalOrganisation);
    expect(list.entriesWithNoOrganisation).toBe(0);
  });

  it("names no organisation of the pack, and not Evoenergy", () => {
    const names = [...organisations.flatMap((organisation) => [organisation.officialName, organisation.shortName]), "Evoenergy"].map((name) => name.toLowerCase());
    expect(names).not.toContain(fictionalOrganisation.toLowerCase());
    for (const name of names.filter((entry) => entry.length > 8)) expect(fictionalOrganisation.toLowerCase()).not.toContain(name);
  });

  it("states in the README that every name is invented", () => {
    expect(readme).toMatch(/every name is invented/i);
  });

  it("holds an entry for an exact match, each partial form and the replacement collision", () => {
    const probes = JSON.parse(readFileSync("tests/fixtures/name-screening/screening-probes.json", "utf8")) as { probes: Record<string, string[]> };
    const matches = Object.values(probes.probes).flat().map((name) => matchAgainstList(name, list.entries, resources));
    expect(matches.some((match) => match?.reason === "exact")).toBe(true);
    for (const form of [1, 2, 3, 4]) expect(matches.some((match) => match?.partialForm === form), `form ${form}`).toBe(true);
  });
});
