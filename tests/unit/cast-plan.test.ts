// Cast plan tests for FR-001, FR-013, FR-008 and SYN-PPL-05: who is in the pack, before any name is chosen.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface CastPlanEntry {
  personId: string;
  personKind: "government" | "evoenergy";
  organisationId: string;
  unit: string;
  position: string;
  isEngager: boolean;
  actingRole: boolean;
  lookAlikeGroup: string | null;
  usesShortName: boolean;
  backgroundGroup: string;
}

const plan = JSON.parse(readFileSync("data/synthetic/persons/cast-plan.json", "utf8")) as CastPlanEntry[];
const government = plan.filter((person) => person.personKind === "government");
const evoenergy = plan.filter((person) => person.personKind === "evoenergy");

describe("FR-001 cast plan size", () => {
  it("holds GOV-001 to GOV-040 and EVO-001 to EVO-012 in order", () => {
    const expected = [
      ...Array.from({ length: 40 }, (_, index) => `GOV-${String(index + 1).padStart(3, "0")}`),
      ...Array.from({ length: 12 }, (_, index) => `EVO-${String(index + 1).padStart(3, "0")}`),
    ];
    expect(plan.map((person) => person.personId)).toEqual(expected);
  });

  it("spreads the government people over the 10 organisations at 6, 6, 4, 4, 4, 4, 3, 3, 3, 3", () => {
    const counts = new Map<string, number>();
    for (const person of government) counts.set(person.organisationId, (counts.get(person.organisationId) ?? 0) + 1);
    expect(counts.size).toBe(10);
    expect([...counts.values()].sort((first, second) => second - first)).toEqual([6, 6, 4, 4, 4, 4, 3, 3, 3, 3]);
  });

  it("puts every Evoenergy account under ORG-EVO, with exactly 8 engagers", () => {
    expect(evoenergy.every((person) => person.organisationId === "ORG-EVO")).toBe(true);
    expect(evoenergy.filter((person) => person.isEngager)).toHaveLength(8);
    expect(government.some((person) => person.isEngager)).toBe(false);
  });
});

describe("FR-013 hard name cases of SYN-PPL-05 and SYN-PPL-04", () => {
  it("has six government people with acting roles", () => {
    expect(government.filter((person) => person.actingRole)).toHaveLength(6);
  });

  it("has two government people in different organisations who share a look-alike group", () => {
    const pair = government.filter((person) => person.lookAlikeGroup !== null);
    expect(pair).toHaveLength(2);
    expect(pair[0].lookAlikeGroup).toBe(pair[1].lookAlikeGroup);
    expect(pair[0].organisationId).not.toBe(pair[1].organisationId);
  });

  it("has one person known by a short name", () => {
    expect(plan.filter((person) => person.usesShortName)).toHaveLength(1);
  });
});
