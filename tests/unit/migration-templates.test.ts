// F-033 T033, template part (TS-05 unit part; FR-001, FR-003, NFR-PRV-02, US1-s1): the four default templates stage only
// the mapped columns and name every other column in `discardedColumns` by name, never by value; a file missing a
// required column is refused with the expected columns; a template that maps a prohibited column is refused.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readCsv } from "../../services/bff/src/migration/csv-reader";
import { DEFAULT_MAPPING_TEMPLATES, type MappingTemplate } from "../../services/bff/src/migration/migration-settings";
import { findTemplate, stageRows } from "../../services/bff/src/migration/templates";

const FOLDER = "data/synthetic/generated/migration";
const template = (code: string): MappingTemplate => findTemplate(DEFAULT_MAPPING_TEMPLATES, code) as MappingTemplate;
function stageFile(file: string, code: string) {
  const read = readCsv(readFileSync(`${FOLDER}/${file}`, "utf8"));
  if (!read.ok) throw new Error(`The pack file was refused: ${read.refusal}`);
  return { read, staged: stageRows(template(code), read.columns, read.rows) };
}

// The columns each pack file holds that its template does not map (data-model §1.3). Written out by hand from the
// template table, not taken from the code, so a template that quietly maps more fails here.
const DISCARDED: Array<[file: string, code: string, discarded: string[], mappedFields: string[]]> = [
  ["aria-organisations.csv", "aria-organisations", ["Region", "SourceMarker"], ["name", "organisationType", "parentOrganisation"]],
  ["aria-people.csv", "aria-people", ["HomePhone", "Comments", "SourceMarker"], ["familyName", "givenName", "organisation", "personStatus", "positionTitle", "workEmail", "workPhone"]],
  ["aria-history.csv", "aria-history", ["SourceMarker"], ["interactionType", "internalPerson", "notes", "occurredAt", "people", "role", "subject"]],
];

describe.each(DISCARDED)("us1_s1 %s with template %s", (file, code, discarded, mappedFields) => {
  it("stages one row per file row, each with a source key, a row number from 1 and the mapped fields only", () => {
    const { read, staged } = stageFile(file, code);
    if (!staged.ok) throw new Error(`Refused: ${staged.refusal}`);
    expect(staged.rows).toHaveLength(read.rows.length);
    expect(staged.rows.map((row) => row.rowNumber)).toEqual(read.rows.map((_row, index) => index + 1));
    for (const row of staged.rows) {
      expect(row.sourceKey.length).toBeGreaterThan(0);
      expect(Object.keys(row.rowData).sort()).toEqual(mappedFields);
    }
  });

  it("names every unmapped column in discardedColumns, by name only, in file order", () => {
    const { staged } = stageFile(file, code);
    if (!staged.ok) throw new Error(`Refused: ${staged.refusal}`);
    expect(staged.discardedColumns).toEqual(discarded);
  });

  it("nr_prv_02 leaves no unmapped column name or value anywhere in the staged rows", () => {
    const { read, staged } = stageFile(file, code);
    if (!staged.ok) throw new Error(`Refused: ${staged.refusal}`);
    const everything = JSON.stringify(staged.rows);
    for (const name of discarded) {
      expect(everything).not.toContain(name);
      const index = read.columns.indexOf(name);
      for (const row of read.rows) if (row[index] !== "") expect(everything).not.toContain(row[index]);
    }
  });
});

describe("us1_s1 the S&E spreadsheet template", () => {
  const columns = ["Row", "First name", "Surname", "Organisation", "Position", "Work email", "Work phone", "Comments", "Status colour"];
  const rows = [["R1", "Zhen", "Takada", "City and Environment Directorate", "Director", "zhen.takada@gov-sim.example", "(02) 5550 0151", "Prefers email.", "green"]];

  it("stages the six mapped columns and discards Comments and Status colour (DEC-F033-05)", () => {
    const staged = stageRows(template("se-contacts"), columns, rows);
    if (!staged.ok) throw new Error(`Refused: ${staged.refusal}`);
    expect(staged.discardedColumns).toEqual(["Comments", "Status colour"]);
    expect(staged.rows[0]).toEqual({
      rowNumber: 1, sourceKey: "R1",
      rowData: { givenName: "Zhen", familyName: "Takada", organisation: "City and Environment Directorate", positionTitle: "Director", workEmail: "zhen.takada@gov-sim.example", workPhone: "(02) 5550 0151" },
    });
    expect(JSON.stringify(staged.rows)).not.toContain("Prefers email.");
    expect(JSON.stringify(staged.rows)).not.toContain("green");
  });
});

describe("us1_s10 a file the template cannot use is refused with the expected columns", () => {
  it("refuses a file missing a required column, naming the missing column and every column the template expects", () => {
    const columns = ["ContactId", "FirstName", "Organisation"];
    const refused = stageRows(template("aria-people"), columns, [["ARIA-P-001", "Cecily", "City and Environment Directorate"]]);
    expect(refused).toEqual({
      ok: false, refusal: "missing_columns", missingColumns: ["LastName"],
      expectedColumns: ["ContactId", "FirstName", "LastName", "Organisation", "Title", "Email", "Phone", "Status"],
    });
    expect(JSON.stringify(refused)).not.toContain("Cecily");
  });

  it("refuses a file missing the key column", () => {
    const refused = stageRows(template("aria-organisations"), ["OrgName", "ParentOrg", "OrgType"], [["City and Environment Directorate", "ACT Government", "Directorate"]]);
    expect(refused).toMatchObject({ ok: false, refusal: "missing_columns", missingColumns: ["OrgId"] });
  });

  it("stages a file that lacks only an optional column, leaving that field out of every row", () => {
    const staged = stageRows(template("aria-organisations"), ["OrgId", "OrgName"], [["ARIA-O-001", "City and Environment Directorate"]]);
    if (!staged.ok) throw new Error(`Refused: ${staged.refusal}`);
    expect(staged.rows[0].rowData).toEqual({ name: "City and Environment Directorate" });
  });

  it("refuses a header that names a mapped column twice, so no value is picked by luck", () => {
    const refused = stageRows(template("aria-organisations"), ["OrgId", "OrgName", "OrgName"], [["ARIA-O-001", "A", "B"]]);
    expect(refused).toMatchObject({ ok: false, refusal: "duplicate_columns" });
  });

  it("refuses a file of no rows, and one of more than 2,000 rows (DEC-F033-06)", () => {
    expect(stageRows(template("aria-organisations"), ["OrgId", "OrgName"], [])).toMatchObject({ ok: false, refusal: "empty" });
    const many = Array.from({ length: 2001 }, (_, index) => [`ARIA-O-${index}`, "Name"]);
    expect(stageRows(template("aria-organisations"), ["OrgId", "OrgName"], many)).toMatchObject({ ok: false, refusal: "too_many_rows" });
    const limit = Array.from({ length: 2000 }, (_, index) => [`ARIA-O-${index}`, "Name"]);
    const staged = stageRows(template("aria-organisations"), ["OrgId", "OrgName"], limit);
    expect(staged.ok && staged.rows[1999].rowNumber).toBe(2000);
  });

  it("refuses a row whose key is longer than 100 characters, naming its row number and no value", () => {
    const refused = stageRows(template("aria-organisations"), ["OrgId", "OrgName"], [["ARIA-O-001", "A"], ["K".repeat(101), "B"]]);
    expect(refused).toMatchObject({ ok: false, refusal: "bad_row", rowNumber: 2 });
    expect(JSON.stringify(refused)).not.toContain("KKKK");
  });
});

describe("fr_003 a template that maps a prohibited column is refused when it is used", () => {
  const withColumn = (sourceColumn: string): MappingTemplate => ({
    code: "custom", source: "aria-extract", fileKind: "people", targetTable: "contact", keyColumn: "ContactId",
    columns: [{ sourceColumn: "LastName", hubField: "familyName", required: true }, { sourceColumn, hubField: "other", required: false }],
  });
  const file = (extra: string) => ({ columns: ["ContactId", "LastName", extra], rows: [["ARIA-P-001", "Faraday", "secret-value"]] });

  it.each(["TFN", "Medicare number", "Home phone", "Date of birth", "Health card", "Passport"])("refuses %s as template_refused and stages nothing", (name) => {
    const { columns, rows } = file(name);
    expect(stageRows(withColumn(name), columns, rows)).toEqual({ ok: false, refusal: "template_refused" });
  });

  it("refuses a prohibited key column too", () => {
    const refused = stageRows({ ...withColumn("Title"), keyColumn: "TFN" }, ["TFN", "LastName", "Title"], [["123", "Faraday", "Officer"]]);
    expect(refused).toEqual({ ok: false, refusal: "template_refused" });
  });

  it("stages an ordinary column from the same template", () => {
    const { columns, rows } = file("Title");
    expect(stageRows(withColumn("Title"), columns, rows).ok).toBe(true);
  });
});

describe("fr_001 finding a template", () => {
  it("finds a template by its code, and gives undefined for an unknown code or when the setting is unreadable", () => {
    expect(findTemplate(DEFAULT_MAPPING_TEMPLATES, "se-contacts")?.fileKind).toBe("contacts");
    expect(findTemplate(DEFAULT_MAPPING_TEMPLATES, "nope")).toBeUndefined();
    expect(findTemplate(null, "se-contacts")).toBeUndefined();
    expect(findTemplate(DEFAULT_MAPPING_TEMPLATES, "constructor")).toBeUndefined();
  });
});
