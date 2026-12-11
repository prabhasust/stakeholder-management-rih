// T006 settings part (FR-001, FR-033, FR-005; data-model §1.3; CR-F033-02 D): the two settings F-033 adds.
//   migration.mappingTemplates  at most 10 templates, at most 60 columns each; a prohibited column is refused (FR-003)
//   exports.workbookFolder      1 to 100 characters, none of `/`, `\` or `..`; default `SRIH exports` (FR-033)
// Only the hub administrator changes either (F-006 gives edit on a setting to that role alone). A row that is missing or
// does not validate reads as its default for the folder and as null for the templates, and is never repaired.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import {
  checkedMappingTemplates, checkedWorkbookFolder, DEFAULT_MAPPING_TEMPLATES, DEFAULT_WORKBOOK_FOLDER, MIGRATION_SETTING_KEYS,
  readMigrationSettings, type MappingTemplate,
} from "../../services/bff/src/migration/migration-settings";

const template = (overrides: Partial<MappingTemplate> = {}): MappingTemplate => ({
  code: "aria-people", source: "aria-extract", fileKind: "people", targetTable: "contact", keyColumn: "ContactId",
  columns: [{ sourceColumn: "LastName", hubField: "familyName", required: true }], ...overrides,
});
const columns = (count: number) => Array.from({ length: count }, (_, index) => ({ sourceColumn: `Column${index}`, hubField: `field${index}`, required: false }));

describe("the keys and defaults", () => {
  it("fr_001 the keys are migration.mappingTemplates and exports.workbookFolder", () => {
    expect(MIGRATION_SETTING_KEYS).toEqual({ mappingTemplates: "migration.mappingTemplates", workbookFolder: "exports.workbookFolder" });
  });

  it("fr_033 the default folder is SRIH exports", () => {
    expect(DEFAULT_WORKBOOK_FOLDER).toBe("SRIH exports");
  });

  it("fr_001 four default templates ship, with the codes of data-model §1.3, and they pass their own check", () => {
    expect(DEFAULT_MAPPING_TEMPLATES.map((one) => one.code)).toEqual(["aria-organisations", "aria-people", "aria-history", "se-contacts"]);
    expect(checkedMappingTemplates(DEFAULT_MAPPING_TEMPLATES).ok).toBe(true);
  });

  it("fr_001 the spreadsheet template does not map Comments or Status colour (DEC-F033-05)", () => {
    const spreadsheet = DEFAULT_MAPPING_TEMPLATES.find((one) => one.code === "se-contacts")!;
    expect(spreadsheet.columns.map((column) => column.sourceColumn)).not.toEqual(expect.arrayContaining(["Comments"]));
    expect(spreadsheet.columns.map((column) => column.sourceColumn)).not.toEqual(expect.arrayContaining(["Status colour"]));
  });
});

describe("migration.mappingTemplates", () => {
  it("fr_001 accepts 10 templates and refuses 11", () => {
    const ten = Array.from({ length: 10 }, (_, index) => template({ code: `template-${index}` }));
    expect(checkedMappingTemplates(ten).ok).toBe(true);
    expect(checkedMappingTemplates([...ten, template({ code: "template-10" })])).toEqual({ ok: false, field: "templates" });
  });

  it("fr_001 accepts 60 columns and refuses 61, naming the template", () => {
    expect(checkedMappingTemplates([template({ columns: columns(60) })]).ok).toBe(true);
    expect(checkedMappingTemplates([template({ columns: columns(61) })])).toEqual({ ok: false, field: "aria-people.columns" });
  });

  it("fr_003 refuses a template that maps a prohibited column, and names the column's template, not its content", () => {
    for (const sourceColumn of ["TFN", "Tax File Number", "ABN", "Medicare Number", "Passport", "Health Notes", "Home Phone", "Personal Email", "Home Address"]) {
      const refused = checkedMappingTemplates([template({ columns: [{ sourceColumn, hubField: "notes", required: false }] })]);
      expect(refused, sourceColumn).toEqual({ ok: false, field: "aria-people.columns" });
    }
  });

  it("fr_001 refuses a template with a code used twice, an unknown target table or an unknown source", () => {
    expect(checkedMappingTemplates([template(), template()])).toEqual({ ok: false, field: "aria-people.code" });
    expect(checkedMappingTemplates([template({ targetTable: "srih_secret" as never })])).toEqual({ ok: false, field: "aria-people.targetTable" });
    expect(checkedMappingTemplates([template({ source: "other" as never })])).toEqual({ ok: false, field: "aria-people.source" });
  });

  it("fr_001 refuses a template that is not an object, and an extra property", () => {
    expect(checkedMappingTemplates("text").ok).toBe(false);
    expect(checkedMappingTemplates([{ ...template(), extra: 1 }])).toEqual({ ok: false, field: "aria-people.extra" });
  });
});

describe("exports.workbookFolder", () => {
  it.each(["SRIH exports", "a", "x".repeat(100)])("fr_033 accepts %j", (value) => {
    expect(checkedWorkbookFolder(value)).toEqual({ ok: true, value });
  });

  it.each(["", "x".repeat(101), "a/b", "a\\b", "..", "a..b", " ", 5, null])("fr_033 refuses %j", (value) => {
    expect(checkedWorkbookFolder(value)).toEqual({ ok: false, field: "workbookFolder" });
  });
});

describe("reading the two settings", () => {
  const rows = (entries: Record<string, string>) => Object.entries(entries).map(([key, value]) => ({ key, value }));

  it("fr_033 a missing folder row reads as the default; a folder that does not validate reads as the default too", () => {
    expect(readMigrationSettings([]).workbookFolder).toBe("SRIH exports");
    expect(readMigrationSettings(rows({ "exports.workbookFolder": "a/b" })).workbookFolder).toBe("SRIH exports");
    expect(readMigrationSettings(rows({ "exports.workbookFolder": "Reports" })).workbookFolder).toBe("Reports");
  });

  it("fr_001 a missing templates row reads as the four defaults; stored templates that do not validate read as null (fail closed)", () => {
    expect(readMigrationSettings([]).mappingTemplates).toEqual(DEFAULT_MAPPING_TEMPLATES);
    expect(readMigrationSettings(rows({ "migration.mappingTemplates": "not json" })).mappingTemplates).toBeNull();
    expect(readMigrationSettings(rows({ "migration.mappingTemplates": JSON.stringify([template({ columns: columns(61) })]) })).mappingTemplates).toBeNull();
  });
});

describe("who changes them: the hub administrator alone (F-006 edit on a setting)", () => {
  const ME = "00000000-0000-4000-8000-00000000f033";
  const holding = (role: RoleId): UserAccess => ({
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [],
  });
  const setting: RecordFacts = { table: "srih_setting", kindClass: "configuration", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false };
  const mayEdit = (role: RoleId) => decideAction(holding(role), "edit", setting).allowed;

  it("fr_001 the hub administrator may edit a setting", () => {
    expect(mayEdit("hub_administrator")).toBe(true);
  });

  it.each(ROLE_IDS.filter((role) => role !== "hub_administrator"))("fr_001 %s may not edit a setting", (role) => {
    expect(mayEdit(role)).toBe(false);
  });
});
