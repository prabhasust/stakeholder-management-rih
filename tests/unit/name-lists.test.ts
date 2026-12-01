// Name pool size test for FR-008, FR-012 and SYN-PPL-01 (TS-24): names reflect a mix of backgrounds,
// and a person who meets the 25-candidate limit needs a big pool.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface NameLists {
  groups: Record<string, { givenNames: string[]; familyNames: string[] }>;
}

const lists = JSON.parse(readFileSync("data/synthetic/persons/name-lists.json", "utf8")) as NameLists;

describe("TS-24 name pool", () => {
  for (const [group, names] of Object.entries(lists.groups)) {
    it(`group ${group} has at least 100 given names and 200 family names, none repeated`, () => {
      expect(new Set(names.givenNames).size, `given names of ${group}`).toBeGreaterThanOrEqual(100);
      expect(new Set(names.familyNames).size, `family names of ${group}`).toBeGreaterThanOrEqual(200);
      expect(new Set(names.givenNames).size, `repeated given names in ${group}`).toBe(names.givenNames.length);
      expect(new Set(names.familyNames).size, `repeated family names in ${group}`).toBe(names.familyNames.length);
    });
  }

  it("has more than one background group", () => {
    expect(Object.keys(lists.groups).length).toBeGreaterThan(1);
  });
});
