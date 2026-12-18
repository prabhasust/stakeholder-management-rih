// The filter of a count-only read with a CountQuery (F-034 CR-04, FR-019, FR-025; cross-feature-deltas D-04).
// A CountQuery can only ever become a `$filter` for `$count`: it names columns of one table and never asks for a row.
// Every part is checked here, so a malformed query is refused as bad_data before any request is built.
import type { TableName } from "../../packages/canonical-model/types";
import { equalsTerm, FieldError, includeArchivedTerm, inTerm, vendorColumnOf } from "./mapping";
import type { CountCell, CountQuery } from "./port";

/** The tables a count may name: the ones whose whole-hub figures the administration area shows (D-04 item 2). */
export const COUNTABLE_TABLES: readonly TableName[] = ["capture-item", "ai-suggestion", "commitment", "weekly-activity", "interaction", "assessment"];

/** At most this many "is set" fields in one query. */
export const MAX_IS_SET_FIELDS = 3;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UTC_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

/** A CountCell (F-006's impact preview) names a scope or a sensitivity; a CountQuery never does. */
export function isCountCell(value: CountCell | CountQuery): value is CountCell {
  return "scope" in value || "sensitivity" in value;
}

/** A date (`2026-11-30`) or a UTC date-time, which the filter writes without quotes. */
function dateLiteralOf(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !(DATE.test(value) || UTC_DATE_TIME.test(value)) || Number.isNaN(Date.parse(value))) {
    throw new FieldError(fieldName, `${fieldName} is not a date or a UTC date-time`);
  }
  return value;
}

function columnOf(table: TableName, field: string): string {
  const column = typeof field === "string" ? vendorColumnOf(table, field) : undefined;
  if (!column) throw new FieldError(String(field), `${table} has no field ${String(field)} to count by`);
  return column;
}

/**
 * The `$filter` of a CountQuery: its parts joined with `and`. A query with no part is refused, because the store reads
 * a count with no filter as a scope count, and "count everything" is not something the administration area needs.
 */
export function countQueryFilterOf(table: TableName, query: CountQuery): string {
  if (typeof query !== "object" || query === null) throw new FieldError("query", "a count query is an object");
  const terms: string[] = [];
  for (const [field, value] of Object.entries(query.where ?? {})) terms.push(equalsTerm(table, field, value));
  if (query.whereIn) terms.push(inTerm(table, query.whereIn.field, query.whereIn.values));
  const isSet = query.isSet ?? [];
  if (!Array.isArray(isSet) || isSet.length > MAX_IS_SET_FIELDS) throw new FieldError("isSet", `isSet takes at most ${MAX_IS_SET_FIELDS} fields`);
  for (const field of isSet) terms.push(`${columnOf(table, field)} ne null`);
  if (query.range) {
    const column = columnOf(table, query.range.field);
    const from = dateLiteralOf(query.range.from, "range");
    const to = dateLiteralOf(query.range.to, "range");
    if (Date.parse(from) >= Date.parse(to)) throw new FieldError("range", "range must run forward: from is before to");
    terms.push(`${column} ge ${from}`, `${column} lt ${to}`);
  }
  if (query.includeArchived === true) terms.push(includeArchivedTerm());
  if (terms.length === 0) throw new FieldError("query", "a count query needs at least one part");
  return terms.join(" and ");
}
