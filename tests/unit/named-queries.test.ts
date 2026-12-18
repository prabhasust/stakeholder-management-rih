// F-042 T021 (T-DB-03; FR-006, SIM-CON-04): the one list of named queries of CON-25 and the check of a request against it.
// A request is `{ name, parameters, after? }`. An unknown name, a property that is not declared (free text such as `sql`) or a
// parameter of the wrong kind is refused, and the answer names the field, never its value.
import { describe, expect, it } from "vitest";
import { NAMED_QUERIES, problemWithQuery, wireBodyOf } from "../../connectors/reference-database/named-queries";

describe("NAMED_QUERIES is the one list", () => {
  it("holds exactly sites-for-project and projects-by-storyline, with their declared parameters", () => {
    expect(Object.keys(NAMED_QUERIES)).toEqual(["sites-for-project", "projects-by-storyline"]);
    expect(Object.keys(NAMED_QUERIES["sites-for-project"].parameters)).toEqual(["projectId"]);
    expect(Object.keys(NAMED_QUERIES["projects-by-storyline"].parameters)).toEqual(["storyline", "includeRetired"]);
  });
});

describe("problemWithQuery names the first field that breaks the list", () => {
  const sites = { name: "sites-for-project", parameters: { projectId: "PRJ-001" } };
  const projects = { name: "projects-by-storyline", parameters: { storyline: "C", includeRetired: true } };

  it("accepts each query with valid parameters, with and without a cursor", () => {
    expect(problemWithQuery(sites)).toBeUndefined();
    expect(problemWithQuery({ ...sites, after: "cur-abc123" })).toBeUndefined();
    expect(problemWithQuery(projects)).toBeUndefined();
    expect(problemWithQuery({ ...projects, parameters: { storyline: "D", includeRetired: false } })).toBeUndefined();
  });

  it("refuses free text at the top, naming it", () => {
    expect(problemWithQuery({ ...sites, sql: "select 1" })).toBe("sql");
    expect(problemWithQuery({ ...sites, query: "x" })).toBe("query");
  });

  it("refuses an unknown name", () => {
    expect(problemWithQuery({ name: "all-people", parameters: {} })).toBe("name");
    expect(problemWithQuery({ name: 7, parameters: {} })).toBe("name");
    expect(problemWithQuery({ parameters: {} })).toBe("name");
  });

  it("refuses an undeclared parameter, a missing one and one of the wrong kind", () => {
    expect(problemWithQuery({ ...sites, parameters: { projectId: "PRJ-001", sql: "x" } })).toBe("sql");
    expect(problemWithQuery({ ...sites, parameters: {} })).toBe("projectId");
    expect(problemWithQuery({ ...sites, parameters: { projectId: "PRJ-1" } })).toBe("projectId");
    expect(problemWithQuery({ ...sites, parameters: { projectId: 1 } })).toBe("projectId");
    expect(problemWithQuery({ ...projects, parameters: { storyline: "E", includeRetired: true } })).toBe("storyline");
    expect(problemWithQuery({ ...projects, parameters: { storyline: "C", includeRetired: "yes" } })).toBe("includeRetired");
    expect(problemWithQuery({ ...sites, parameters: "projectId=PRJ-001" })).toBe("parameters");
  });

  it("refuses a cursor outside the contract's pattern and length", () => {
    expect(problemWithQuery({ ...sites, after: "has space" })).toBe("after");
    expect(problemWithQuery({ ...sites, after: "" })).toBe("after");
    expect(problemWithQuery({ ...sites, after: "a".repeat(257) })).toBe("after");
    expect(problemWithQuery(null)).toBe("(body)");
  });
});

describe("wireBodyOf", () => {
  it("adds queryName equal to the path name and leaves out an absent cursor", () => {
    expect(wireBodyOf({ name: "sites-for-project", parameters: { projectId: "PRJ-002" } })).toEqual({ queryName: "sites-for-project", projectId: "PRJ-002" });
    expect(wireBodyOf({ name: "projects-by-storyline", parameters: { storyline: "C", includeRetired: false }, after: "cur-x" }))
      .toEqual({ queryName: "projects-by-storyline", storyline: "C", includeRetired: false, after: "cur-x" });
  });
});
