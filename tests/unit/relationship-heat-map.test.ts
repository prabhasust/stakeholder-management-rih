// F-025 T071 (TS-15 unit part; FR-013, SC-003): the heat map's rows and cells. One row for each organisation with at
// least one person the user may open; five columns in a fixed order; each person is counted in their current
// organisation only; an organisation's own assessment is not counted; a person with no assessment falls in Not assessed.
// (The colour of a cell is the web's: this file counts people.)
import { describe, expect, it } from "vitest";
import { HEAT_COLUMNS, heatRowsOf, peopleInCell, type HeatOrganisation, type HeatPerson } from "../../services/bff/src/relationships/heat-map";

const orgs: HeatOrganisation[] = [
  { id: "o2", name: "Beta Authority" },
  { id: "o1", name: "Alpha Authority" },
  { id: "o3", name: "Empty Authority" },
];
const person = (id: string, name: string, organisation: string | null, status: HeatPerson["status"]): HeatPerson => ({ id, name, organisation, status });

describe("TS-15 heat map rows", () => {
  it("fr_013 has the five columns in a fixed order", () => {
    expect(HEAT_COLUMNS).toEqual(["strong", "steady", "cooling", "at-risk", "not-assessed"]);
  });

  it("fr_013 gives one row for each organisation with at least one person, in name order, with all five cells", () => {
    const rows = heatRowsOf(orgs, [person("p1", "Ann", "o2", "strong"), person("p2", "Bo", "o1", "at-risk")]);
    expect(rows.map((row) => row.organisation.name)).toEqual(["Alpha Authority", "Beta Authority"]);
    for (const row of rows) expect(row.cells.map((cell) => cell.column)).toEqual([...HEAT_COLUMNS]);
  });

  it("fr_013 counts each person in the cell of their status, and none twice", () => {
    const rows = heatRowsOf(orgs, [
      person("p1", "Ann", "o1", "strong"), person("p2", "Bo", "o1", "strong"), person("p3", "Cy", "o1", "cooling"), person("p4", "Di", "o1", "not-assessed"),
    ]);
    expect(rows[0].cells.map((cell) => cell.count)).toEqual([2, 0, 1, 0, 1]);
  });

  it("fr_013 a person with no assessment is in Not assessed", () => {
    const rows = heatRowsOf(orgs, [person("p1", "Ann", "o1", "not-assessed")]);
    expect(rows[0].cells.find((cell) => cell.column === "not-assessed")?.count).toBe(1);
  });

  it("fr_013 a person counts in their current organisation only", () => {
    const rows = heatRowsOf(orgs, [person("p1", "Ann", "o2", "steady")]);
    expect(rows.map((row) => row.organisation.id)).toEqual(["o2"]);
  });

  it("fr_013 an organisation with no person has no row, and a person of an organisation the user may not open is not counted", () => {
    const rows = heatRowsOf(orgs, [person("p1", "Ann", "o-hidden", "strong"), person("p2", "Bo", null, "strong")]);
    expect(rows).toEqual([]);
  });

  it("fr_013 the total of all cells is the number of people counted", () => {
    const people = [person("p1", "Ann", "o1", "strong"), person("p2", "Bo", "o2", "at-risk"), person("p3", "Cy", "o2", "steady")];
    const rows = heatRowsOf(orgs, people);
    expect(rows.flatMap((row) => row.cells).reduce((sum, cell) => sum + cell.count, 0)).toBe(3);
  });
});

describe("TS-15 the people in one cell", () => {
  const people = [
    person("p3", "Cy", "o1", "strong"), person("p1", "Ann", "o1", "strong"), person("p2", "Ann", "o1", "strong"),
    person("p4", "Di", "o1", "steady"), person("p5", "Ed", "o2", "strong"),
  ];

  it("fr_013 lists exactly the people counted in that cell, by name then id", () => {
    expect(peopleInCell(orgs, people, "o1", "strong").map((one) => one.id)).toEqual(["p1", "p2", "p3"]);
  });

  it("fr_013 the cell's list is as long as the cell's count", () => {
    const [row] = heatRowsOf(orgs, people);
    expect(peopleInCell(orgs, people, row.organisation.id, "strong")).toHaveLength(row.cells[0].count);
  });

  it("fr_013 an empty cell, or an organisation that has no row, lists nobody", () => {
    expect(peopleInCell(orgs, people, "o1", "at-risk")).toEqual([]);
    expect(peopleInCell(orgs, people, "o3", "strong")).toEqual([]);
  });
});
