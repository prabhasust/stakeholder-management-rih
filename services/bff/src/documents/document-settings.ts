// F-024 T024 (FR-007, FR-008, NFR-DAT-06; data-model §6): the three document settings, read in one `whereIn` and checked.
// A row that is missing or cannot be read makes the whole set "no settings": uploads are then refused and nothing is
// stored (fail closed). The shapes follow contracts/document-settings.schema.json.
// T079 (FR-008, data-model §6): the rules a new value must pass before the hub administrator's change is written.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { RECORD_KIND_WORDS } from "./document-kinds";

export const DOCUMENT_SETTING_KEYS = ["documents.types", "documents.allowedFileTypes", "documents.retentionMapping"] as const;
export type DocumentSettingKey = typeof DOCUMENT_SETTING_KEYS[number];

/** Script and markup types. Set here, so no setting and no administrator can allow them (data-model §6, T-12). */
export const DENIED_EXTENSIONS: readonly string[] = ["html", "htm", "xhtml", "svg", "js", "mjs", "xml", "xsl", "swf", "hta"];

export interface DocumentTypeSetting { code: string; name: string; active: boolean }
export interface FileTypeSetting { extension: string; name: string; active: boolean; editInMicrosoft365: boolean }
export interface RetentionMapping { parentTable: string; retentionLabelName: string }
export interface DocumentSettings { types: DocumentTypeSetting[]; fileTypes: FileTypeSetting[]; mappings: RetentionMapping[] }

const TYPE_CODE = /^[a-z][a-z0-9-]{0,39}$/;
const EXTENSION = /^[a-z0-9]{1,10}$/;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length >= 1 && value.length <= max;

function parseJson(value: unknown): unknown {
  if (typeof value !== "string") return undefined;
  try { return JSON.parse(value); } catch { return undefined; }
}

function typesOf(value: unknown): DocumentTypeSetting[] | undefined {
  const list = isObject(value) ? value.types : undefined;
  if (!Array.isArray(list) || list.length < 1 || list.length > 40) return undefined;
  const good = list.every((t) => isObject(t) && typeof t.code === "string" && TYPE_CODE.test(t.code) && text(t.name, 60) && typeof t.active === "boolean");
  return good && new Set(list.map((t) => t.code)).size === list.length ? list as DocumentTypeSetting[] : undefined;
}

function fileTypesOf(value: unknown): FileTypeSetting[] | undefined {
  const list = isObject(value) ? value.fileTypes : undefined;
  if (!Array.isArray(list) || list.length < 1 || list.length > 20) return undefined;
  const good = list.every((t) => isObject(t) && typeof t.extension === "string" && EXTENSION.test(t.extension) && !DENIED_EXTENSIONS.includes(t.extension)
    && text(t.name, 60) && typeof t.active === "boolean" && typeof t.editInMicrosoft365 === "boolean");
  return good && new Set(list.map((t) => t.extension)).size === list.length ? list as FileTypeSetting[] : undefined;
}

function mappingsOf(value: unknown): RetentionMapping[] | undefined {
  const list = isObject(value) ? value.mappings : undefined;
  if (!Array.isArray(list) || list.length > 7) return undefined;
  const good = list.every((m) => isObject(m) && typeof m.parentTable === "string" && (RECORD_KIND_WORDS as readonly string[]).includes(m.parentTable) && text(m.retentionLabelName, 100));
  return good && new Set(list.map((m) => m.parentTable)).size === list.length ? list as RetentionMapping[] : undefined;
}

/** The three settings from their rows, or null when any row is missing or unreadable. */
export function parseDocumentSettings(rows: ReadonlyArray<{ key?: unknown; value?: unknown }>): DocumentSettings | null {
  const valueOf = (key: string) => parseJson(rows.find((row) => row.key === key)?.value);
  const types = typesOf(valueOf("documents.types"));
  const fileTypes = fileTypesOf(valueOf("documents.allowedFileTypes"));
  const mappings = mappingsOf(valueOf("documents.retentionMapping"));
  return types && fileTypes && mappings ? { types, fileTypes, mappings } : null;
}

/** A setting as the settings door gives it: the stored value with its version, or both null (data-model §6). */
export interface SettingSlot { value: unknown; version: string | null }

/** The check each key's stored value must pass to be given out. */
const CHECK_OF_KEY: Readonly<Record<typeof DOCUMENT_SETTING_KEYS[number], (value: unknown) => unknown[] | undefined>> = {
  "documents.types": typesOf,
  "documents.allowedFileTypes": fileTypesOf,
  "documents.retentionMapping": mappingsOf,
};

/**
 * The three settings for the settings door (FR-008). Each is judged on its own: a row that is missing, or whose value
 * does not pass its check, is `{value: null, version: null}`, the same "no setting" uploads are refused for.
 */
export function settingSlotsOf(rows: ReadonlyArray<{ key?: unknown; value?: unknown; version?: unknown }>): Record<"types" | "allowedFileTypes" | "retentionMapping", SettingSlot> {
  const slotOf = (key: typeof DOCUMENT_SETTING_KEYS[number]): SettingSlot => {
    const row = rows.find((candidate) => candidate.key === key);
    const value = parseJson(row?.value);
    if (row === undefined || CHECK_OF_KEY[key](value) === undefined) return { value: null, version: null };
    return { value, version: String(row.version) };
  };
  return {
    types: slotOf("documents.types"),
    allowedFileTypes: slotOf("documents.allowedFileTypes"),
    retentionMapping: slotOf("documents.retentionMapping"),
  };
}

/**
 * The three rows, as the signed-in user. Every door already reads the settings once for this request (the access
 * settings, `register-reads.ts`); the three keys are taken from that read, so they cost no store call of their own
 * (NFR-PERF-02). A failed read is a failure, which is not the same as no settings; a missing row is no settings.
 */
export async function readDocumentSettings(reader: Pick<RegisterReader, "readSettingText">): Promise<ReadResult<DocumentSettings | null>> {
  const rows: Array<{ key: string; value: string }> = [];
  for (const key of DOCUMENT_SETTING_KEYS) {
    const text = await reader.readSettingText(key);
    if (!text.ok) return text;
    if (text.value !== undefined) rows.push({ key, value: text.value });
  }
  return { ok: true, value: parseDocumentSettings(rows) };
}

// ---- T079: checking a new value before it is written --------------------------------------------------------------

export const isDocumentSettingKey = (key: string): key is DocumentSettingKey => (DOCUMENT_SETTING_KEYS as readonly string[]).includes(key);

/** Only these file types open for editing in Microsoft 365 (data-model §6). */
const EDITABLE_IN_MICROSOFT_365: readonly string[] = ["docx", "xlsx", "pptx"];

const SETTINGS_SCHEMA_PATH = resolve(__dirname, "../../../../specs/024-documents-and-correspondence/contracts/document-settings.schema.json");
const SCHEMA_DEFINITION_OF_KEY: Readonly<Record<DocumentSettingKey, string>> = {
  "documents.types": "DocumentTypes",
  "documents.allowedFileTypes": "AllowedFileTypes",
  "documents.retentionMapping": "RetentionMapping",
};

/** The contract's schema checks, one for each key's definition; compiled on first use. */
let schemaChecks: Map<DocumentSettingKey, (value: unknown) => boolean> | undefined;

function hasTheSchemaShape(key: DocumentSettingKey, value: unknown): boolean {
  if (schemaChecks === undefined) {
    const schema = JSON.parse(readFileSync(SETTINGS_SCHEMA_PATH, "utf8")) as { $id: string };
    const ajv = new Ajv2020({ strict: true });
    ajv.addSchema(schema);
    schemaChecks = new Map(DOCUMENT_SETTING_KEYS.map((settingKey) => {
      const check = ajv.getSchema(`${schema.$id}#/$defs/${SCHEMA_DEFINITION_OF_KEY[settingKey]}`);
      if (check === undefined) throw new Error(`The document settings schema has no definition for ${settingKey}.`);
      return [settingKey, (candidate: unknown) => check(candidate) === true];
    }));
  }
  return schemaChecks.get(key)!(value);
}

/** The first name given twice in a list, or undefined. */
function firstRepeated(names: readonly string[]): string | undefined {
  return names.find((name, index) => names.indexOf(name) !== index);
}

/** The first name the stored list holds that the new list leaves out: codes are retired, never removed. */
function firstRemoved(storedNames: readonly string[], newNames: readonly string[]): string | undefined {
  return storedNames.find((name) => !newNames.includes(name));
}

/** The names one list of a value holds, such as every `code` of `types`; nothing when the value cannot be read. */
function namesIn(value: unknown, list: string, name: string): string[] {
  const entries = isObject(value) && Array.isArray(value[list]) ? value[list] as unknown[] : [];
  return entries.flatMap((entry) => (isObject(entry) && typeof entry[name] === "string" ? [entry[name] as string] : []));
}

/**
 * Why a new value for one setting may not be written, in words that complete the message "That setting isn't valid:
 * {reason}.", or undefined when it may be written (FR-008, data-model §6).
 * @param stored the value the row holds now, parsed; undefined when there is no row yet
 * @param retentionLabelNames F-008's retention label list (its `retentionLabels` setting)
 */
export function settingValueProblem(key: DocumentSettingKey, value: unknown, stored: unknown, retentionLabelNames: readonly string[]): string | undefined {
  // Checked before the shape, so the words name the deny-listed type rather than only "not in the form".
  const denied = namesIn(value, "fileTypes", "extension").find((extension) => DENIED_EXTENSIONS.includes(extension));
  if (key === "documents.allowedFileTypes" && denied !== undefined) return `"${denied}" files can never be allowed`;
  if (!hasTheSchemaShape(key, value)) return "it is not in the form this setting needs";

  if (key === "documents.types") {
    const codes = namesIn(value, "types", "code");
    const repeated = firstRepeated(codes);
    if (repeated !== undefined) return `the type "${repeated}" is listed twice`;
    const removed = firstRemoved(namesIn(stored, "types", "code"), codes);
    if (removed !== undefined) return `the type "${removed}" was taken out; mark it as not in use instead`;
    return undefined;
  }

  if (key === "documents.allowedFileTypes") {
    const fileTypes = (value as { fileTypes: FileTypeSetting[] }).fileTypes;
    const extensions = fileTypes.map((fileType) => fileType.extension);
    const repeated = firstRepeated(extensions);
    if (repeated !== undefined) return `"${repeated}" is listed twice`;
    const removed = firstRemoved(namesIn(stored, "fileTypes", "extension"), extensions);
    if (removed !== undefined) return `"${removed}" was taken out; mark it as not in use instead`;
    const notEditable = fileTypes.find((fileType) => fileType.editInMicrosoft365 && !EDITABLE_IN_MICROSOFT_365.includes(fileType.extension));
    if (notEditable !== undefined) return `"${notEditable.extension}" files can't be edited in Microsoft 365`;
    return undefined;
  }

  // A mapping may be taken out: that kind then refuses uploads (no_retention_label), which the administrator may want.
  const mappings = (value as { mappings: RetentionMapping[] }).mappings;
  const repeated = firstRepeated(mappings.map((mapping) => mapping.parentTable));
  if (repeated !== undefined) return `"${repeated}" has two retention labels`;
  const unknownLabel = mappings.find((mapping) => !retentionLabelNames.includes(mapping.retentionLabelName));
  if (unknownLabel !== undefined) return `"${unknownLabel.retentionLabelName}" is not on the retention label list`;
  return undefined;
}

/** The value a setting row holds, parsed from its stored text; undefined when there is none or it cannot be read. */
export const storedSettingValueOf = (storedText: unknown): unknown => parseJson(storedText);
