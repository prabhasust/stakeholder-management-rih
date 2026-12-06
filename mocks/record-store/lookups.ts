// The two read-only lookups of the records mock that name no single table: the change history of
// one record and keyword search (FR-028, FR-029, FR-002, SIM-MCK-13). RS-09 applies to both.
import { API_BASE, canSeeStoredRow, type OperationContext } from "./operation-context";
import { QueryError } from "./odata-query";
import { badRequestReply, notFoundReply, type Reply } from "./reply";
import { columnNamesOf } from "./columns";
import { entityNameOf, entitySetOf, isSearchableEntityName, MAX_SEARCH_RESULTS, searchRecords, type SearchQuery } from "./search";
import type { AuditAction, AuditRecord, ColumnValues, RecordStore } from "./store";
import type { FaultMode } from "../shared/fault-modes";
import { malformedPage } from "./faults";

const AUDIT_FILTER = /^_objectid_value eq ([0-9a-f-]{36})$/;
const SEARCH_REQUEST_FIELDS = ["search", "entities", "top", "skip", "count"];
const MAX_SEARCH_TEXT_LENGTH = 100;
const MAX_SEARCH_SKIP = 10000;

// Mock action numbers. The real codes, and how an archive is recorded, are a [Confirm] item (DEC-F005-15).
const AUDIT_ACTION_CODES: Record<AuditAction, number> = { create: 1, change: 2, delete: 3, archive: 4 };

function toAuditEntry(entry: AuditRecord): ColumnValues {
  // An entry holds the action, the user and the time, and no field name or value (FR-028).
  return {
    auditid: entry.auditId,
    action: AUDIT_ACTION_CODES[entry.action],
    createdon: entry.createdOn,
    _userid_value: entry.userId,
    _objectid_value: entry.objectId,
    objecttypecode: entityNameOf(entry.entitySet),
  };
}

/**
 * readChangeHistory: the history of one record, oldest first. A record the caller may not see and an
 * id that does not exist both get 404 with the same body, never an empty list, so the history cannot
 * show that a hidden record exists (RS-09, L-04).
 */
export function readChangeHistory(context: OperationContext): Reply {
  const objectId = AUDIT_FILTER.exec(context.query.get("$filter") ?? "")?.[1];
  if (!objectId) return badRequestReply("$filter must be `_objectid_value eq <record id>`.");
  const row = context.store.findById(objectId);
  if (!row || !canSeeStoredRow(context, row)) return notFoundReply();
  return {
    status: 200,
    body: {
      "@odata.context": `${context.origin}${API_BASE}/$metadata#audits`,
      value: context.store.auditEntriesOf(objectId).map(toAuditEntry),
    },
  };
}

/**
 * F-014 RS-19: the history read of the audit identity (`records-audit`), the only caller given `changedata`, the
 * earlier and new values of the audited columns. It is the one route that identity may use. It is not a user's read,
 * so no row rule applies; an id that does not exist is 404 as for a user.
 */
export function readAuditedChangeHistory(store: RecordStore, query: URLSearchParams, origin: string, faultMode: FaultMode): Reply {
  const objectId = AUDIT_FILTER.exec(query.get("$filter") ?? "")?.[1];
  if (!objectId) return badRequestReply("$filter must be `_objectid_value eq <record id>`.");
  if (faultMode === "bad_data") return malformedPage(store.malformedFixture());
  if (!store.findById(objectId) && store.auditEntriesOf(objectId).length === 0) return notFoundReply();
  return {
    status: 200,
    body: {
      "@odata.context": `${origin}${API_BASE}/$metadata#audits`,
      value: store.auditEntriesOf(objectId).map((entry) => ({
        ...toAuditEntry(entry),
        changedata: JSON.stringify({ changedAttributes: entry.changedAttributes }),
      })),
    },
  };
}

function integerWithin(value: unknown, fallback: number, minimum: number, maximum: number, name: string): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new QueryError(`${name} must be a whole number from ${minimum} to ${maximum}.`);
  }
  return value;
}

const ENTITY_FIELDS = ["name", "selectColumns"];
const MAX_SELECT_COLUMNS = 60;

/** One `entities` item: a table name (F-005's form) or `{ name, selectColumns }` (F-013 CR-F013-01). */
function readEntity(item: unknown): { name: string; selectColumns?: string[] } {
  if (typeof item === "string") {
    if (!isSearchableEntityName(item)) throw new QueryError("entities must be a JSON array naming the tables to search.");
    return { name: item };
  }
  if (item === null || typeof item !== "object" || Object.keys(item).some((field) => !ENTITY_FIELDS.includes(field))) {
    throw new QueryError("Each entities item must be a table name or { name, selectColumns }.");
  }
  const { name, selectColumns } = item as { name?: unknown; selectColumns?: unknown };
  if (typeof name !== "string" || !isSearchableEntityName(name)) throw new QueryError("entities must be a JSON array naming the tables to search.");
  if (selectColumns === undefined) return { name };
  if (!Array.isArray(selectColumns) || selectColumns.length < 1 || selectColumns.length > MAX_SELECT_COLUMNS
    || !selectColumns.every((column) => typeof column === "string" && columnNamesOf(entitySetOf(name)).includes(column))) {
    throw new QueryError(`selectColumns must name 1 to ${MAX_SELECT_COLUMNS} columns the table declares.`);
  }
  return { name, selectColumns: selectColumns as string[] };
}

function tablesToSearch(entities: unknown): { entityNames: string[]; selectColumns: Record<string, string[]> } {
  let items: unknown;
  try {
    items = typeof entities === "string" ? JSON.parse(entities) : undefined;
  } catch {
    items = undefined;
  }
  if (!Array.isArray(items) || items.length === 0) throw new QueryError("entities must be a JSON array naming the tables to search.");
  const read = items.map(readEntity);
  const selectColumns: Record<string, string[]> = {};
  for (const entity of read) if (entity.selectColumns) selectColumns[entity.name] = entity.selectColumns;
  return { entityNames: read.map((entity) => entity.name), selectColumns };
}

function readSearchRequest(body: ColumnValues): SearchQuery {
  const undeclared = Object.keys(body).find((field) => !SEARCH_REQUEST_FIELDS.includes(field));
  if (undeclared) throw new QueryError(`The search request has no field '${undeclared}'.`);
  const text = body.search;
  if (typeof text !== "string" || text.length < 1 || text.length > MAX_SEARCH_TEXT_LENGTH) {
    throw new QueryError("search must be text of 1 to 100 characters.");
  }
  return {
    text,
    ...tablesToSearch(body.entities),
    top: integerWithin(body.top, MAX_SEARCH_RESULTS, 1, MAX_SEARCH_RESULTS, "top"),
    skip: integerWithin(body.skip, 0, 0, MAX_SEARCH_SKIP, "skip"),
  };
}

/** searchRecords: records the caller may see that match the text; `Count` is sent only when asked for. */
export function searchOperation(context: OperationContext, body: ColumnValues): Reply {
  try {
    const result = searchRecords(context.store, context.user, readSearchRequest(body));
    return { status: 200, body: { ...(body.count === true ? { Count: result.count } : {}), Value: result.hits } };
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(error.message);
    throw error;
  }
}
