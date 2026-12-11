// F-027: what a personal view may be made of (contracts/reports-bff.openapi.yaml, PersonalViewCreate, PersonalViewUpdate
// and SavedFilter; data-model section 8.1). Each check names the field at fault and never repeats a value.
import { TABLE_NAMES, type TableName } from "../../../../packages/canonical-model/types";

export interface SavedFilter {
  name: string;
  value: string;
  /** Set when `value` is a record id: the table it names, so the record is re-checked each time the view is opened. */
  recordTable?: TableName;
}

export interface ViewValues {
  name: string;
  filters: SavedFilter[];
  chartColumn: string | null;
}

/** A refused input names its field; an accepted one carries its values. */
export type Checked<Value> = { value: Value } | { field: string };

const LIST_ID = /^[a-z][a-z0-9-]{0,49}$/;
const FILTER_NAME = /^[a-zA-Z][a-zA-Z0-9]{0,39}$/;
const CHART_COLUMN = /^[a-zA-Z][a-zA-Z0-9]{0,49}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOST_NAME_CHARACTERS = 80;
const MOST_FILTERS = 20;
const MOST_VALUE_CHARACTERS = 200;
/** The store's column holds the filters as JSON text of this size. */
const MOST_FILTER_TEXT_CHARACTERS = 4000;

export const isListId = (value: unknown): value is string => typeof value === "string" && LIST_ID.test(value);
export const isViewId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const holdsOnly = (value: Record<string, unknown>, names: readonly string[]) => Object.keys(value).every((key) => names.includes(key));

function isSavedFilter(entry: unknown): entry is SavedFilter {
  if (!isObject(entry) || !holdsOnly(entry, ["name", "value", "recordTable"])) return false;
  const { name, value, recordTable } = entry;
  if (typeof name !== "string" || !FILTER_NAME.test(name)) return false;
  if (typeof value !== "string" || value.length > MOST_VALUE_CHARACTERS) return false;
  if (recordTable === undefined) return true;
  return (TABLE_NAMES as readonly unknown[]).includes(recordTable) && UUID.test(value);
}

function filtersOf(value: unknown): SavedFilter[] | undefined {
  if (!Array.isArray(value) || value.length > MOST_FILTERS || !value.every(isSavedFilter)) return undefined;
  return JSON.stringify(value).length <= MOST_FILTER_TEXT_CHARACTERS ? value : undefined;
}

/** The name without surrounding spaces, or nothing when it is empty or too long. */
function nameOf(value: unknown): string | undefined {
  const name = typeof value === "string" ? value.trim() : "";
  return name.length >= 1 && name.length <= MOST_NAME_CHARACTERS ? name : undefined;
}

const isChartColumn = (value: unknown): value is string | null => value === null || (typeof value === "string" && CHART_COLUMN.test(value));

/** The values of a new view. The client never names a scope, a sensitivity or an owner: an extra property is refused. */
export function viewCreateOf(body: unknown): Checked<ViewValues & { listId: string }> {
  if (!isObject(body) || !holdsOnly(body, ["listId", "name", "filters", "chartColumn"])) return { field: "body" };
  const { listId, chartColumn = null } = body;
  const name = nameOf(body.name);
  const filters = filtersOf(body.filters);
  if (!isListId(listId)) return { field: "listId" };
  if (name === undefined) return { field: "name" };
  if (filters === undefined) return { field: "filters" };
  if (!isChartColumn(chartColumn)) return { field: "chartColumn" };
  return { value: { listId, name, filters, chartColumn } };
}

/** The values a rename or change sends: at least one, and only these. */
export function viewChangeOf(body: unknown): Checked<Partial<ViewValues>> {
  if (!isObject(body) || !holdsOnly(body, ["name", "filters", "chartColumn"]) || Object.keys(body).length === 0) return { field: "body" };
  const changes: Partial<ViewValues> = {};
  if ("name" in body) {
    changes.name = nameOf(body.name);
    if (changes.name === undefined) return { field: "name" };
  }
  if ("filters" in body) {
    changes.filters = filtersOf(body.filters);
    if (changes.filters === undefined) return { field: "filters" };
  }
  if ("chartColumn" in body) {
    if (!isChartColumn(body.chartColumn)) return { field: "chartColumn" };
    changes.chartColumn = body.chartColumn;
  }
  return { value: changes };
}
