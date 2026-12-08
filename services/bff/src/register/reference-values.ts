// F-014 (FR-026, A-07, DEC-F014-05; data-model §1.5, §3): the register's five reference lists and how a stored
// reference is shown. A value is retired by setting `active` to false; a record that holds a retired value keeps it and
// shows it marked retired, but a retired value is not offered for a new choice.
// - stakeholder-group and role are their own tables.
// - organisation-type and organisation-status are the category rows under two parent categories, "Organisation type"
//   and "Organisation status" (DEC-F014-05, a Proposal the client may rename as settings).
// - category is every other category row. The two parent rows themselves are values of no list (ASSUMPTION, T015).
//   Risk categories are the rows under "Risk category" (F-023): they belong to the risk register, not to this list.
import type { TableName } from "../../../../packages/canonical-model/types";

// F-016 CR-F016-03 B: `topic` is the sixth list, the topics an interaction can be on (its own table, retired by `active`).
export const REFERENCE_LISTS = ["stakeholder-group", "role", "category", "organisation-type", "organisation-status", "topic"] as const;
export type ReferenceList = typeof REFERENCE_LISTS[number];

/** The names of the two parent categories that hold the organisation types and statuses (DEC-F014-05). */
export const ORGANISATION_TYPE_PARENT = "Organisation type";
export const ORGANISATION_STATUS_PARENT = "Organisation status";
/** The parent category of the risk categories (F-023 CR-F023-05); the one definition of the name. */
export const RISK_CATEGORY_PARENT = "Risk category";

/** A reference row as read from its table: a stakeholder group, a role or a category. */
export interface ReferenceRow {
  id: string;
  version: string;
  name: string | null;
  /** Only a category has a parent. */
  parent: string | null;
  active: boolean;
  /** Only a role has a side. */
  side?: "stakeholder" | "client";
}

/** One value of a list (contract ReferenceValue). */
export interface ReferenceValue {
  id: string;
  list: ReferenceList;
  name: string;
  active: boolean;
  version: string;
  /** The role list only: which people the role is for (F-016 CR-F016-07). */
  side?: "stakeholder" | "client";
}

/** A stored reference as a view shows it (contract ReferenceValueRef). */
export interface ReferenceValueRef {
  id: string;
  name: string;
  retired: boolean;
}

export function isReferenceList(text: string): text is ReferenceList {
  return (REFERENCE_LISTS as readonly string[]).includes(text);
}

/** The table a list's values are stored in. */
export function tableOfList(list: ReferenceList): TableName {
  if (list === "stakeholder-group") return "stakeholder-group";
  if (list === "role") return "role";
  if (list === "topic") return "topic";
  return "category";
}

/** The ids of the parent categories that hold a list of their own, found by name among the top-level categories. */
function parentIdsOf(categories: readonly ReferenceRow[]): { type?: string; status?: string; risk?: string } {
  const topNamed = (name: string) => categories.find((row) => row.parent === null && row.name === name)?.id;
  return { type: topNamed(ORGANISATION_TYPE_PARENT), status: topNamed(ORGANISATION_STATUS_PARENT), risk: topNamed(RISK_CATEGORY_PARENT) };
}

/** The rows of one list, from every row of its table. */
export function rowsOfList(list: ReferenceList, rows: readonly ReferenceRow[]): ReferenceRow[] {
  if (tableOfList(list) !== "category") return [...rows];
  const parents = parentIdsOf(rows);
  if (list === "organisation-type") return rows.filter((row) => parents.type !== undefined && row.parent === parents.type);
  if (list === "organisation-status") return rows.filter((row) => parents.status !== undefined && row.parent === parents.status);
  const otherLists = [parents.type, parents.status, parents.risk].filter((id): id is string => id !== undefined);
  return rows.filter((row) => !otherLists.includes(row.id) && !(row.parent !== null && otherLists.includes(row.parent)));
}

/** The list's values, by name then id; retired ones only when asked for. */
export function valuesOfList(list: ReferenceList, rows: readonly ReferenceRow[], includeRetired: boolean): ReferenceValue[] {
  return rowsOfList(list, rows)
    .filter((row) => includeRetired || row.active)
    .map((row) => ({ id: row.id, list, name: row.name ?? "", active: row.active, version: row.version, ...(row.side === undefined ? {} : { side: row.side }) }))
    .sort((first, second) => first.name.localeCompare(second.name) || first.id.localeCompare(second.id));
}

/** A stored reference as a view shows it, or null when nothing is stored or the user may not read the value. */
export function referenceRefOf(id: unknown, rows: ReadonlyMap<string, ReferenceRow>): ReferenceValueRef | null {
  if (typeof id !== "string") return null;
  const row = rows.get(id);
  return row === undefined ? null : { id: row.id, name: row.name ?? "", retired: !row.active };
}
