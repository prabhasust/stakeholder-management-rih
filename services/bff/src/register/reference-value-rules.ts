// F-034 CR-06 (data-model §1, §7; FR-002, FR-004, FR-007): what a reference-value add or change may say, as plain checks on
// the body and on the rows of the list. No store is asked here: the doors read the rows, call these, and write what they
// give back. A refusal is the name of the field at fault (F-006's `Problem`, no new type), the first one found.
import type { RecordFields } from "../../../../connectors/record-store/port";
import { isOrderedList, listHasField, type ReferenceList, type ReferenceRow } from "./reference-values";

const MAX_NAME = 200;
const MAX_DESCRIPTION = 1500;
const MAX_ANCESTOR_STEPS = 50;
const MAX_INTERACTION_TYPES = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Any control character except tab, line feed and carriage return (data-model §1, "Text characters"). */
const CONTROL_CHARACTER = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const RELEASES = ["F", "MVP", "R2", "R3"] as const;
/** The two parent rows of the organisation lists belong to no list, so no category may take their names (DEC-F014-05). */
const RESERVED_CATEGORY_NAMES = ["organisation type", "organisation status"];

export interface Refused { field: string }
export const isRefused = (result: unknown): result is Refused => typeof result === "object" && result !== null && "field" in result;

/** What the store is given and what the log keeps for one add or change. */
export interface Writing {
  /** The columns to write (an add: the whole new row; a change: the changed columns). */
  fields: RecordFields;
  /** The changed columns before the change (a change only), for the log. */
  before?: RecordFields;
}

const sameName = (first: string, second: string): boolean => first.trim().toLowerCase() === second.trim().toLowerCase();
const parentColumn = (list: ReferenceList): string => (list === "stakeholder-group" ? "parentGroup" : "parent");
/** The field a refusal about the parent names: a stakeholder group's is `parentGroup` (data-model §7). */
const parentField = (list: ReferenceList): string => parentColumn(list);

/** A name: 1 to 200 characters after trimming, no control character, not the name of another value (retired ones count). */
function nameProblem(list: ReferenceList, name: unknown, rows: readonly ReferenceRow[], ownId?: string): boolean {
  if (typeof name !== "string" || name.trim().length < 1 || name.length > MAX_NAME || CONTROL_CHARACTER.test(name)) return true;
  if (rows.some((row) => row.id !== ownId && sameName(row.name ?? "", name))) return true;
  return list === "category" && RESERVED_CATEGORY_NAMES.includes(name.trim().toLowerCase());
}

/** A description: 0 to 1,500 characters and no control character. */
const descriptionOk = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_DESCRIPTION && !CONTROL_CHARACTER.test(value);

/** Whether `parent` is acceptable as the parent of `ownId`: in the list, not the value itself, not below it, within 50 steps. */
function parentOk(parent: unknown, ownId: string | undefined, rows: readonly ReferenceRow[]): boolean {
  if (typeof parent !== "string" || !UUID.test(parent)) return false;
  const byId = new Map(rows.map((row) => [row.id, row] as const));
  if (!byId.has(parent) || parent === ownId) return false;
  let step = 0;
  for (let cursor: string | null | undefined = parent; cursor !== null && cursor !== undefined; cursor = byId.get(cursor)?.parent) {
    if (cursor === ownId) return false;
    step += 1;
    if (step > MAX_ANCESTOR_STEPS) return false;
  }
  return true;
}

/** The first property of the body the list does not have, or `order` and `code`, which no add or change sends. */
function unknownProperty(list: ReferenceList, body: Record<string, unknown>, own: readonly string[]): string | undefined {
  for (const property of Object.keys(body)) {
    const known = own.includes(property) && (property === "name" || property === "active" || listHasField(list, property as "side"));
    if (!known) return property.slice(0, 60);
  }
  return undefined;
}

/** The checks both an add and a change make on the optional fields a body may carry. */
function optionalFieldProblem(list: ReferenceList, body: Record<string, unknown>, ownId: string | undefined, rows: readonly ReferenceRow[]): string | undefined {
  if (body.description !== undefined && !descriptionOk(body.description)) return "description";
  if (body.liveFromRelease !== undefined && !(RELEASES as readonly unknown[]).includes(body.liveFromRelease)) return "liveFromRelease";
  if (body.internalOnly !== undefined && typeof body.internalOnly !== "boolean") return "internalOnly";
  if (body.parent !== undefined && body.parent !== null && !parentOk(body.parent, ownId, rows)) return parentField(list);
  return undefined;
}

/** The store columns of the optional fields a body carries (a parent goes to the column its table names). */
function optionalColumns(list: ReferenceList, body: Record<string, unknown>): RecordFields {
  const columns: RecordFields = {};
  for (const field of ["description", "liveFromRelease", "internalOnly"] as const) if (body[field] !== undefined) columns[field] = body[field] as never;
  if (body.parent !== undefined) columns[parentColumn(list)] = body.parent as never;
  return columns;
}

/** The code of a new interaction type or rating value, made from the name and not yet taken (data-model §1; CR-06 item 4). */
export function codeFromName(name: string, taken: ReadonlySet<string>): string {
  const base = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-+|-+$/g, "");
  const start = /^[a-z]/.test(base) ? base : `value-${base}`;
  const stem = (start.length >= 2 ? start : `${start}-value`).slice(0, 44).replace(/-+$/, "");
  if (!taken.has(stem)) return stem;
  for (let number = 2; ; number += 1) if (!taken.has(`${stem}-${number}`)) return `${stem}-${number}`;
}

/** The order a new value of an ordered list gets: after every other (data-model §1). */
const nextOrderOf = (rows: readonly ReferenceRow[]): number => Math.min(1000, Math.max(0, ...rows.map((row) => row.order ?? 0)) + 1);

/**
 * An add. `rows` are the rows of the list and `codesTaken` the codes already used in the table (interaction types and
 * rating values). The body may carry `name` (required) and the optional fields the list has; never `order` or `active`.
 */
export function addWriting(list: ReferenceList, body: unknown, rows: readonly ReferenceRow[], codesTaken: ReadonlySet<string>): Writing | Refused {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  if (list === "status-rating") return { field: "list" };
  // F-016's setting holds at most 40 types and the types are kept in it (FR-026), so the list takes no 41st.
  if (list === "interaction-type" && rows.length >= MAX_INTERACTION_TYPES) return { field: "list" };
  const unknown = unknownProperty(list, sent, ["name", "side", "description", "parent", "liveFromRelease", "internalOnly"]);
  if (unknown !== undefined) return { field: unknown };
  if (nameProblem(list, sent.name, rows)) return { field: "name" };
  // A new value may name a parent, never "no parent": it simply leaves `parent` out.
  if (sent.parent === null) return { field: parentField(list) };
  if (sent.side !== undefined && sent.side !== "stakeholder" && sent.side !== "client") return { field: "side" };
  const field = optionalFieldProblem(list, sent, undefined, rows);
  if (field !== undefined) return { field };
  const name = (sent.name as string).trim();
  const fields: RecordFields = { name, active: true, ...optionalColumns(list, sent) };
  if (list === "role") Object.assign(fields, { side: sent.side ?? "stakeholder", order: nextOrderOf(rows) });
  if (list === "interaction-type") Object.assign(fields, { code: codeFromName(name, codesTaken), internalOnly: sent.internalOnly === true });
  if (list === "sentiment") Object.assign(fields, { scale: list, code: codeFromName(name, codesTaken), order: nextOrderOf(rows) });
  return { fields };
}

/** The first value that cannot be retired: the last active one of the list, or the last active role of its side. */
function lastActiveProblem(list: ReferenceList, row: ReferenceRow, rows: readonly ReferenceRow[]): boolean {
  if (!row.active) return false;
  const others = rows.filter((other) => other.id !== row.id && other.active);
  if (others.length === 0) return true;
  return list === "role" && !others.some((other) => other.side === row.side);
}

/** A change: a new name, `active` (retire or reinstate), and the optional fields the list has. */
export function changeWriting(list: ReferenceList, body: unknown, row: ReferenceRow, rows: readonly ReferenceRow[]): Writing | Refused {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  const unknown = unknownProperty(list, sent, ["name", "active", "description", "parent", "liveFromRelease", "internalOnly"]);
  if (unknown !== undefined) return { field: unknown };
  if (Object.keys(sent).length === 0) return { field: "name" };
  if (sent.name !== undefined && nameProblem(list, sent.name, rows, row.id)) return { field: "name" };
  if (sent.active !== undefined && typeof sent.active !== "boolean") return { field: "active" };
  if (sent.active === false && lastActiveProblem(list, row, rows)) return { field: "active" };
  const field = optionalFieldProblem(list, sent, row.id, rows);
  if (field !== undefined) return { field };
  const fields: RecordFields = {
    ...(sent.name === undefined ? {} : { name: (sent.name as string).trim() }),
    ...(sent.active === undefined ? {} : { active: sent.active }),
    ...optionalColumns(list, sent),
  };
  return { fields, before: beforeOf(row, fields, list) };
}

/** The values the changed columns held before, as the log keeps them (`active`, `parent` and the rest named as stored). */
function beforeOf(row: ReferenceRow, fields: RecordFields, list: ReferenceList): RecordFields {
  const stored: Record<string, unknown> = {
    name: row.name, active: row.active, description: row.description, liveFromRelease: row.liveFromRelease, internalOnly: row.internalOnly,
    [parentColumn(list)]: row.parent,
  };
  const before: RecordFields = {};
  for (const column of Object.keys(fields)) before[column] = (stored[column] ?? null) as never;
  return before;
}

/** The writes of a reorder: `order` 1 upwards for each value whose place or number changes. Whole-list checks come first. */
export function reorderOf(
  list: ReferenceList, body: unknown, rows: readonly ReferenceRow[],
): { writes: Array<{ id: string; version: string; order: number; before: number | undefined }> } | Refused {
  if (!isOrderedList(list)) return { field: "list" };
  if (typeof body !== "object" || body === null || Array.isArray(body) || Object.keys(body).some((key) => key !== "values")) return { field: "values" };
  const values = (body as { values?: unknown }).values;
  if (!Array.isArray(values) || values.length < 1 || values.length > 200 || rows.length > 200) return { field: "values" };
  const asked: Array<{ id: string; version: string }> = [];
  for (const item of values as unknown[]) {
    const entry = item as Record<string, unknown> | null;
    const keys = entry === null || typeof entry !== "object" ? [] : Object.keys(entry);
    if (keys.length !== 2 || typeof entry?.id !== "string" || !UUID.test(entry.id) || typeof entry.version !== "string" || entry.version === "") return { field: "values" };
    asked.push({ id: entry.id, version: entry.version });
  }
  const ids = new Set(asked.map((entry) => entry.id));
  if (ids.size !== asked.length || ids.size !== rows.length || rows.some((row) => !ids.has(row.id))) return { field: "values" };
  const stored = new Map(rows.map((row) => [row.id, row] as const));
  const writes = asked.map((entry, index) => ({ id: entry.id, version: entry.version, order: index + 1, before: stored.get(entry.id)!.order }))
    .filter((write) => write.order !== write.before);
  return { writes };
}
