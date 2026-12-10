// F-024 T024 (FR-007, FR-008, NFR-DAT-06; data-model §6): the three document settings, read in one `whereIn` and checked.
// A row that is missing or cannot be read makes the whole set "no settings": uploads are then refused and nothing is
// stored (fail closed). The shapes follow contracts/document-settings.schema.json.
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { RECORD_KIND_WORDS } from "./document-kinds";

export const DOCUMENT_SETTING_KEYS = ["documents.types", "documents.allowedFileTypes", "documents.retentionMapping"] as const;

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

/** One read of the three rows as the signed-in user. A failed read is a failure, which is not the same as no settings. */
export async function readDocumentSettings(reader: Pick<RegisterReader, "listIn">): Promise<ReadResult<DocumentSettings | null>> {
  const read = await reader.listIn("setting", "key", [...DOCUMENT_SETTING_KEYS], { fields: ["key", "value"] });
  if (!read.ok) return read;
  return { ok: true, value: parseDocumentSettings(read.value as unknown as Array<{ key?: unknown; value?: unknown }>) };
}
