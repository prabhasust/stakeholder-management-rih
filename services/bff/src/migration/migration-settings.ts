// F-033 T012 (FR-001, FR-003, FR-033; data-model §1.3; CR-F033-02 D): the two settings migration and export read.
//   migration.mappingTemplates  at most 10 templates, at most 60 columns each, no prohibited column (FR-003)
//   exports.workbookFolder      1 to 100 characters, none of `/`, `\` or `..`; default `SRIH exports` (FR-033)
// Only the hub administrator changes a setting (F-006 gives `edit` on a setting to that role alone), so no check of who
// is here. A folder row that is missing or does not validate reads as the default; templates that do not validate read as
// null, and the import then refuses to start (fail closed). Nothing is ever repaired. A refusal names the field at fault.

export const MIGRATION_SETTING_KEYS = {
  mappingTemplates: "migration.mappingTemplates",
  workbookFolder: "exports.workbookFolder",
} as const;

export const DEFAULT_WORKBOOK_FOLDER = "SRIH exports";

const MAX_TEMPLATES = 10;
const MAX_COLUMNS = 60;
const MAX_FOLDER_CHARACTERS = 100;

const SOURCES = ["aria-extract", "se-master-spreadsheet"] as const;
const FILE_KINDS = ["organisations", "people", "history", "contacts"] as const;
const TARGET_TABLES = ["account", "contact", "srih_interaction"] as const;

export type TemplateSource = (typeof SOURCES)[number];
export type FileKind = (typeof FILE_KINDS)[number];
export type TargetTable = (typeof TARGET_TABLES)[number];

export interface MappingColumn {
  sourceColumn: string;
  hubField: string;
  required: boolean;
}

export interface MappingTemplate {
  code: string;
  source: TemplateSource;
  fileKind: FileKind;
  targetTable: TargetTable;
  keyColumn: string;
  columns: MappingColumn[];
}

export type Checked<Value> = { ok: true; value: Value } | { ok: false; field: string };

/**
 * Column names a template may never map (FR-003, REG-009): government and financial identifiers, health details and
 * personal contact details. Matched on the source column's name, ignoring case, spaces, dashes and underscores.
 * ASSUMPTION: the specification gives the three classes but no list, so these are the names the synthetic extracts use
 * and the common ones for each class; a person extends the list at G5 if the client's extract names them otherwise.
 */
const PROHIBITED_COLUMN = /tfn|taxfile|abn|acn|medicare|passport|driverlicen|licence|license|healthcard|health|medical|diagnos|disabilit|homephone|homeaddress|homemobile|personalemail|personalmobile|personalphone|privateemail|privatephone|streetaddress|dateofbirth|birthdate/i;
// "DOB" is too short to match inside other words, so it counts only as a whole name.
const WHOLE_NAME_PROHIBITED = /^dob$/i;

const normalised = (name: string): string => name.replace(/[\s_-]+/g, "");
export const isProhibitedColumn = (name: string): boolean => PROHIBITED_COLUMN.test(normalised(name)) || WHOLE_NAME_PROHIBITED.test(normalised(name));

const isPlainObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const isShortText = (value: unknown, limit: number): value is string => typeof value === "string" && value.length >= 1 && value.length <= limit;

const TEMPLATE_KEYS = ["code", "source", "fileKind", "targetTable", "keyColumn", "columns"];
const COLUMN_KEYS = ["sourceColumn", "hubField", "required"];

function checkedColumns(code: string, columns: unknown): Checked<MappingColumn[]> {
  const refused = { ok: false, field: `${code}.columns` } as const;
  if (!Array.isArray(columns) || columns.length > MAX_COLUMNS) return refused;
  for (const column of columns) {
    if (!isPlainObject(column) || Object.keys(column).some((key) => !COLUMN_KEYS.includes(key))) return refused;
    if (!isShortText(column.sourceColumn, 100) || !isShortText(column.hubField, 100) || typeof column.required !== "boolean") return refused;
    if (isProhibitedColumn(column.sourceColumn)) return refused;
  }
  return { ok: true, value: columns as MappingColumn[] };
}

function checkedTemplate(input: unknown, seenCodes: Set<string>): Checked<MappingTemplate> {
  if (!isPlainObject(input)) return { ok: false, field: "templates" };
  const code = isShortText(input.code, 50) ? input.code : "template";
  const extra = Object.keys(input).find((key) => !TEMPLATE_KEYS.includes(key));
  if (extra !== undefined) return { ok: false, field: `${code}.${extra.slice(0, 60)}` };
  if (!isShortText(input.code, 50) || seenCodes.has(input.code)) return { ok: false, field: `${code}.code` };
  seenCodes.add(input.code);
  if (!(SOURCES as readonly unknown[]).includes(input.source)) return { ok: false, field: `${code}.source` };
  if (!(FILE_KINDS as readonly unknown[]).includes(input.fileKind)) return { ok: false, field: `${code}.fileKind` };
  if (!(TARGET_TABLES as readonly unknown[]).includes(input.targetTable)) return { ok: false, field: `${code}.targetTable` };
  if (!isShortText(input.keyColumn, 100) || isProhibitedColumn(input.keyColumn)) return { ok: false, field: `${code}.keyColumn` };
  const columns = checkedColumns(code, input.columns);
  if (!columns.ok) return columns;
  return { ok: true, value: input as unknown as MappingTemplate };
}

/** The templates body: an array of at most 10 templates, each of at most 60 columns, none naming a prohibited column. */
export function checkedMappingTemplates(input: unknown): Checked<MappingTemplate[]> {
  if (!Array.isArray(input) || input.length > MAX_TEMPLATES) return { ok: false, field: "templates" };
  const seenCodes = new Set<string>();
  const templates: MappingTemplate[] = [];
  for (const one of input) {
    const checked = checkedTemplate(one, seenCodes);
    if (!checked.ok) return checked;
    templates.push(checked.value);
  }
  return { ok: true, value: templates };
}

/** The folder name: 1 to 100 characters, and none of `/`, `\` or `..`, so it can only name one folder in the user's drive. */
export function checkedWorkbookFolder(input: unknown): Checked<string> {
  const refused = { ok: false, field: "workbookFolder" } as const;
  if (!isShortText(input, MAX_FOLDER_CHARACTERS) || input.trim() === "") return refused;
  if (input.includes("/") || input.includes("\\") || input.includes("..")) return refused;
  return { ok: true, value: input };
}

const column = (sourceColumn: string, hubField: string, required = false): MappingColumn => ({ sourceColumn, hubField, required });

/** The four templates shipped (data-model §1.3). **Proposal:** the hub field names are F-014's and F-016's. */
export const DEFAULT_MAPPING_TEMPLATES: readonly MappingTemplate[] = [
  {
    code: "aria-organisations", source: "aria-extract", fileKind: "organisations", targetTable: "account", keyColumn: "OrgId",
    columns: [column("OrgName", "name", true), column("ParentOrg", "parentOrganisation"), column("OrgType", "organisationType")],
  },
  {
    code: "aria-people", source: "aria-extract", fileKind: "people", targetTable: "contact", keyColumn: "ContactId",
    columns: [
      column("FirstName", "givenName"), column("LastName", "familyName", true), column("Organisation", "organisation", true),
      column("Title", "positionTitle"), column("Email", "workEmail"), column("Phone", "workPhone"), column("Status", "personStatus"),
    ],
  },
  {
    code: "aria-history", source: "aria-extract", fileKind: "history", targetTable: "srih_interaction", keyColumn: "ActivityId",
    columns: [
      column("Date", "occurredAt", true), column("Type", "interactionType", true), column("Subject", "subject", true),
      column("ContactIds", "people"), column("Role", "role"), column("StaffEmail", "internalPerson"), column("Notes", "notes"),
    ],
  },
  {
    // `Comments` and `Status colour` are deliberately not mapped (DEC-F033-05).
    code: "se-contacts", source: "se-master-spreadsheet", fileKind: "contacts", targetTable: "contact", keyColumn: "Row",
    columns: [
      column("First name", "givenName"), column("Surname", "familyName", true), column("Organisation", "organisation", true),
      column("Position", "positionTitle"), column("Work email", "workEmail"), column("Work phone", "workPhone"),
    ],
  },
];

/** The two settings as the doors use them. */
export interface MigrationSettings {
  /** Null when the stored value does not validate: the import then refuses to start. */
  mappingTemplates: readonly MappingTemplate[] | null;
  workbookFolder: string;
}

function parsedJson(stored: string | undefined): unknown {
  if (stored === undefined) return undefined;
  try {
    return JSON.parse(stored);
  } catch {
    return undefined;
  }
}

/** Reads the two settings from the `srih_setting` rows given (only the two keys matter). */
export function readMigrationSettings(rows: ReadonlyArray<{ key?: string; value?: string }>): MigrationSettings {
  const valueOf = (key: string): string | undefined => rows.find((row) => row.key === key)?.value;
  const templatesStored = valueOf(MIGRATION_SETTING_KEYS.mappingTemplates);
  const templates = templatesStored === undefined ? { ok: true, value: [...DEFAULT_MAPPING_TEMPLATES] } as const : checkedMappingTemplates(parsedJson(templatesStored));
  const folderStored = valueOf(MIGRATION_SETTING_KEYS.workbookFolder);
  const folder = folderStored === undefined ? undefined : checkedWorkbookFolder(folderStored);
  return {
    mappingTemplates: templates.ok ? templates.value : null,
    workbookFolder: folder?.ok ? folder.value : DEFAULT_WORKBOOK_FOLDER,
  };
}
