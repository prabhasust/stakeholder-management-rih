// F-014 (FR-026, A-07, DEC-F014-05; data-model §1.5, §3) and F-034 CR-06 (data-model §1): the nine reference lists and how
// a stored reference is shown. A value is retired by setting `active` to false and brought back by setting it true; a
// record that holds a retired value keeps it and shows it marked retired, but a retired value is not offered for a new choice.
// - stakeholder-group, role, topic and interaction-type are their own tables.
// - organisation-type and organisation-status are the category rows under two parent categories, "Organisation type"
//   and "Organisation status" (DEC-F014-05, a Proposal the client may rename as settings).
// - category is every other category row. The two parent rows themselves are values of no list (ASSUMPTION, T015).
//   Risk categories are the rows under "Risk category" (F-023): they belong to the risk register, not to this list.
// - status-rating and sentiment are the rows of the `rating-value` table, told apart by their `scale` (F-034 CR-03).
import type { TableName } from "../../../../packages/canonical-model/types";

// F-016 CR-F016-03 B: `topic` is the sixth list. F-034 CR-06 adds the last three.
export const REFERENCE_LISTS = [
  "stakeholder-group", "role", "category", "organisation-type", "organisation-status", "topic", "interaction-type", "status-rating", "sentiment",
] as const;
export type ReferenceList = typeof REFERENCE_LISTS[number];

/** The lists that have a set order of their own: shown by `order`, then name, then id, and the only ones a reorder takes. */
const ORDERED_LISTS: readonly ReferenceList[] = ["role", "status-rating", "sentiment"];
export const isOrderedList = (list: ReferenceList): boolean => ORDERED_LISTS.includes(list);

/** The names of the two parent categories that hold the organisation types and statuses (DEC-F014-05). */
export const ORGANISATION_TYPE_PARENT = "Organisation type";
export const ORGANISATION_STATUS_PARENT = "Organisation status";
/** The parent category of the risk categories (F-023 CR-F023-05); the one definition of the name. */
export const RISK_CATEGORY_PARENT = "Risk category";

/** A reference row as read from its table: a stakeholder group, a role, a category, a topic, a type or a rating value. */
export interface ReferenceRow {
  id: string;
  version: string;
  name: string | null;
  /** The parent: a category or topic's `parent`, a stakeholder group's `parentGroup`. */
  parent: string | null;
  active: boolean;
  /** Only a role has a side. */
  side?: "stakeholder" | "client";
  description?: string;
  order?: number;
  liveFromRelease?: "F" | "MVP" | "R2" | "R3";
  internalOnly?: boolean;
  code?: string;
  /** Only a rating value has a scale (`status-rating` or `sentiment`). */
  scale?: string;
}

/** One value of a list (contract ReferenceValue). The optional fields appear only on the lists that have them. */
export interface ReferenceValue {
  id: string;
  list: ReferenceList;
  name: string;
  active: boolean;
  version: string;
  side?: "stakeholder" | "client";
  description?: string;
  order?: number;
  parent?: string;
  liveFromRelease?: "F" | "MVP" | "R2" | "R3";
  internalOnly?: boolean;
  code?: string;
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
  if (list === "interaction-type") return "interaction-type";
  if (list === "status-rating" || list === "sentiment") return "rating-value";
  return "category";
}

/** The columns a list's rows are read with (data-model §1): only what that list shows and changes. */
export function fieldsOfList(list: ReferenceList): string[] {
  if (list === "role") return ["name", "side", "description", "order", "active"];
  if (list === "stakeholder-group") return ["name", "description", "parentGroup", "liveFromRelease", "active"];
  if (list === "interaction-type") return ["code", "name", "internalOnly", "active"];
  if (list === "status-rating" || list === "sentiment") return ["scale", "code", "name", "order", "active"];
  return ["name", "parent", "active"];
}

/** The optional fields a value of a list may carry or change, besides name and active (data-model §1 table). */
type ListField = "side" | "description" | "parent" | "liveFromRelease" | "internalOnly";

/** Whether the list has this field. A field the list does not have is refused by the doors, naming it. */
export function listHasField(list: ReferenceList, field: ListField): boolean {
  if (field === "side") return list === "role";
  if (field === "description") return list === "role" || list === "stakeholder-group";
  if (field === "parent") return list === "topic" || list === "category" || list === "stakeholder-group";
  if (field === "liveFromRelease") return list === "stakeholder-group";
  return list === "interaction-type";
}

/** The ids of the parent categories that hold a list of their own, found by name among the top-level categories. */
function parentIdsOf(categories: readonly ReferenceRow[]): { type?: string; status?: string; risk?: string } {
  const topNamed = (name: string) => categories.find((row) => row.parent === null && row.name === name)?.id;
  return { type: topNamed(ORGANISATION_TYPE_PARENT), status: topNamed(ORGANISATION_STATUS_PARENT), risk: topNamed(RISK_CATEGORY_PARENT) };
}

/** The rows of one list, from every row of its table. */
export function rowsOfList(list: ReferenceList, rows: readonly ReferenceRow[]): ReferenceRow[] {
  if (list === "status-rating" || list === "sentiment") return rows.filter((row) => row.scale === list);
  if (tableOfList(list) !== "category") return [...rows];
  const parents = parentIdsOf(rows);
  if (list === "organisation-type") return rows.filter((row) => parents.type !== undefined && row.parent === parents.type);
  if (list === "organisation-status") return rows.filter((row) => parents.status !== undefined && row.parent === parents.status);
  const otherLists = [parents.type, parents.status, parents.risk].filter((id): id is string => id !== undefined);
  return rows.filter((row) => !otherLists.includes(row.id) && !(row.parent !== null && otherLists.includes(row.parent)));
}

/** One row as its list shows it: the base fields, and each other field only where the list has it and the row holds it. */
export function valueOfRow(list: ReferenceList, row: ReferenceRow): ReferenceValue {
  return {
    id: row.id, list, name: row.name ?? "", active: row.active, version: row.version,
    ...(row.side === undefined ? {} : { side: row.side }),
    ...(listHasField(list, "description") && row.description !== undefined ? { description: row.description } : {}),
    ...(isOrderedList(list) && row.order !== undefined ? { order: row.order } : {}),
    ...(listHasField(list, "parent") && row.parent !== null ? { parent: row.parent } : {}),
    ...(listHasField(list, "liveFromRelease") && row.liveFromRelease !== undefined ? { liveFromRelease: row.liveFromRelease } : {}),
    ...(listHasField(list, "internalOnly") && row.internalOnly !== undefined ? { internalOnly: row.internalOnly } : {}),
    ...(row.code === undefined ? {} : { code: row.code }),
  };
}

/** The list's values in set order; retired ones only when asked for. A list with an order is by `order`, name, id; any other by name, id. */
export function valuesOfList(list: ReferenceList, rows: readonly ReferenceRow[], includeRetired: boolean): ReferenceValue[] {
  const ordered = isOrderedList(list);
  return rowsOfList(list, rows)
    .filter((row) => includeRetired || row.active)
    .sort((first, second) => (ordered ? (first.order ?? 0) - (second.order ?? 0) : 0)
      || (first.name ?? "").localeCompare(second.name ?? "") || first.id.localeCompare(second.id))
    .map((row) => valueOfRow(list, row));
}

/** A stored reference as a view shows it, or null when nothing is stored or the user may not read the value. */
export function referenceRefOf(id: unknown, rows: ReadonlyMap<string, ReferenceRow>): ReferenceValueRef | null {
  if (typeof id !== "string") return null;
  const row = rows.get(id);
  return row === undefined ? null : { id: row.id, name: row.name ?? "", retired: !row.active };
}
