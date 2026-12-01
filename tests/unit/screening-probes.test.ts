// Screening probe tests for FR-014 (TS-14): the planned first candidates force every rejection case.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadScreeningResources, matchAgainstList, normalFullName } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";

const probes = JSON.parse(readFileSync("tests/fixtures/name-screening/screening-probes.json", "utf8")) as { probes: Record<string, string[]> };
const plan = JSON.parse(readFileSync("data/synthetic/persons/cast-plan.json", "utf8")) as Array<{ personId: string; lookAlikeGroup: string | null }>;
const resources = loadScreeningResources();
const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list").entries;

/** Every candidate in order, with the person it is for. */
const candidates = Object.entries(probes.probes).flatMap(([personId, names]) => names.map((name, index) => ({ personId, name, index })));

describe("FR-014 screening probes", () => {
  it("forces one exact match and each partial form 1 to 4", () => {
    const first = candidates.filter((candidate) => candidate.index === 0).map((candidate) => matchAgainstList(candidate.name, list, resources));
    expect(first.some((match) => match?.reason === "exact")).toBe(true);
    for (const form of [1, 2, 3, 4]) expect(first.some((match) => match?.partialForm === form), `form ${form}`).toBe(true);
  });

  it("forces a replacement that matches the list again", () => {
    const replacements = candidates.filter((candidate) => candidate.index > 0).map((candidate) => matchAgainstList(candidate.name, list, resources));
    expect(replacements.some((match) => match !== null)).toBe(true);
  });

  it("forces a duplicate full name", () => {
    const seen = new Set<string>();
    let duplicates = 0;
    for (const candidate of candidates.filter((entry) => entry.index === 0)) {
      const normal = normalFullName(candidate.name, resources);
      if (seen.has(normal)) duplicates += 1;
      seen.add(normal);
    }
    expect(duplicates).toBeGreaterThanOrEqual(1);
  });

  it("forces a look-alike pair rejection: one member's probe matches the list, the other's does not", () => {
    const pair = plan.filter((person) => person.lookAlikeGroup !== null).map((person) => person.personId);
    const outcomes = pair.map((personId) => (probes.probes[personId]?.[0] ? matchAgainstList(probes.probes[personId][0], list, resources) : undefined));
    expect(outcomes.filter((outcome) => outcome !== undefined && outcome !== null)).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome === null)).toHaveLength(1);
  });

  it("probes at least one government person and one Evoenergy account", () => {
    const ids = Object.keys(probes.probes);
    expect(ids.some((id) => id.startsWith("GOV-"))).toBe(true);
    expect(ids.some((id) => id.startsWith("EVO-"))).toBe(true);
  });

  it("probes only people who are in the cast plan", () => {
    const known = new Set(plan.map((person) => person.personId));
    for (const id of Object.keys(probes.probes)) expect(known.has(id), id).toBe(true);
  });
});
