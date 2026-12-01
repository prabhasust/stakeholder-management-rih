// Cast builder tests for FR-008, FR-013 (TS-08, TS-13): every name is screened and look-alikes are replaced together.
import { describe, expect, it } from "vitest";
import { buildLocalCast, loadCastInputs } from "../../data/synthetic/local-cast";
import { matchAgainstList, normalFullName } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { readFileSync } from "node:fs";

const inputs = loadCastInputs();
const testList = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
const cast = buildLocalCast({ fixedSeed: "2026-12-01", list: testList.entries, ...inputs });

describe("FR-008 every name is screened", () => {
  it("builds 52 people and screens 53 names (52 full names and one short form)", () => {
    expect(cast.persons).toHaveLength(52);
    expect(cast.namesScreened).toBe(53);
  });

  it("leaves no accepted name that matches a list entry", () => {
    for (const person of cast.persons) {
      expect(matchAgainstList(person.inventedName, testList.entries, inputs.resources), person.personId).toBeNull();
    }
  });

  it("gives every person a different full name", () => {
    const names = cast.persons.map((person) => normalFullName(person.inventedName, inputs.resources));
    expect(new Set(names).size).toBe(52);
  });

  it("builds the same cast twice from the same seed, and another cast from another seed", () => {
    const again = buildLocalCast({ fixedSeed: "2026-12-01", list: testList.entries, ...inputs });
    expect(again).toEqual(cast);
    const other = buildLocalCast({ fixedSeed: "another-seed", list: testList.entries, ...inputs });
    expect(other.persons.map((person) => person.inventedName)).not.toEqual(cast.persons.map((person) => person.inventedName));
  });
});

describe("FR-013 look-alikes and short names", () => {
  const lookAlikes = cast.persons.filter((person) => person.lookAlikeGroup !== null);

  it("keeps the look-alike pair on one surname and one first initial", () => {
    expect(lookAlikes).toHaveLength(2);
    const [first, second] = lookAlikes.map((person) => person.inventedName.split(" "));
    expect(first[first.length - 1]).toBe(second[second.length - 1]);
    expect(first[0][0]).toBe(second[0][0]);
    expect(lookAlikes[0].inventedName).not.toBe(lookAlikes[1].inventedName);
  });

  it("replaces both look-alikes when a probe rejects one, and the report row says so", () => {
    const rejected = cast.rejections.filter((rejection) => rejection.pairRegeneration);
    expect(rejected.length).toBeGreaterThanOrEqual(1);
    expect(lookAlikes.map((person) => person.personId)).toContain(rejected[0].personId);
  });

  it("gives the short-name person a short form of the given name", () => {
    const person = cast.persons.find((entry) => entry.shortName !== null);
    expect(person).toBeDefined();
    const shortForms = Object.values(inputs.resources.shortForms).flat();
    expect(shortForms).toContain(person?.shortName?.toLowerCase());
  });

  it("copies position, engager flag and acting role from the plan", () => {
    expect(cast.persons.filter((person) => person.isEngager)).toHaveLength(8);
    expect(cast.persons.filter((person) => person.actingRole)).toHaveLength(6);
    expect(cast.persons.filter((person) => person.personKind === "government")).toHaveLength(40);
  });
});
