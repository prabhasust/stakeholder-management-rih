// Screening evidence in the committed build for FR-008, FR-013 and FR-014 (TS-08, TS-13, TS-14, US3 scenarios 8 and 9).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";

const report = readFileSync("data/synthetic/generated/name-screen-report.md", "utf8");
const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as {
  screening: { listKind: string; counts: Record<string, number> };
  syntheticPersons: Array<{ personId: string; inventedName: string }>;
};
const rows = report.split("\n").filter((line) => /^\| (GOV|EVO)-/.test(line)).map((line) => line.split("|").map((cell) => cell.trim()));
// A row is: "", person, rejected name, reason, form or kind, replacement, pair regenerated, "".
const reasonOf = (row: string[]) => row[3];

describe("FR-014 the committed report records every kind of rejection", () => {
  it("records at least one exact, one partial and one collision", () => {
    for (const reason of ["exact", "partial", "collision"]) expect(rows.some((row) => reasonOf(row) === reason), reason).toBe(true);
  });

  it("records a rejection for a government person and for an Evoenergy account", () => {
    expect(rows.some((row) => row[1].startsWith("GOV-"))).toBe(true);
    expect(rows.some((row) => row[1].startsWith("EVO-"))).toBe(true);
  });

  it("has regenerated equal to the rejections plus the pair partners replaced", () => {
    const partners = rows.filter((row) => row[6] === "yes").length;
    expect(pack.screening.counts.rejectedTotal).toBe(rows.length);
    expect(pack.screening.counts.regenerated).toBe(rows.length + partners);
    expect(partners).toBeGreaterThanOrEqual(1);
  });
});

describe("FR-008 no pack name matches the test list", () => {
  it("is built with the test list", () => {
    expect(pack.screening.listKind).toBe("test list");
  });

  it("keeps every invented name clear of every list entry", () => {
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    const resources = loadScreeningResources();
    expect(pack.syntheticPersons).toHaveLength(52);
    for (const person of pack.syntheticPersons) expect(matchAgainstList(person.inventedName, list.entries, resources), person.personId).toBeNull();
  });
});
