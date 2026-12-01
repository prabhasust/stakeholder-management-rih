// The two read-only lookups of the records mock that name no single table: the change history of
// one record and keyword search (FR-028, FR-029, FR-002, SIM-MCK-13). RS-09 applies to both.
import { canSeeRow } from "./access-rules";
import { API_BASE, type OperationContext } from "./operation-context";
import { QueryError } from "./odata-query";
import { badRequestReply, notFoundReply, type Reply } from "./reply";
import { entityNameOf, isSearchableEntityName, MAX_SEARCH_RESULTS, searchRecords, type SearchQuery } from "./search";
import { accessOf, type AuditAction, type AuditRecord, type ColumnValues } from "./store";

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
  if (!row || !canSeeRow(context.user, accessOf(row))) return notFoundReply();
  return {
    status: 200,
    body: {
      "@odata.context": `${context.origin}${API_BASE}/$metadata#audits`,
      value: context.store.auditEntriesOf(objectId).map(toAuditEntry),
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

function tablesToSearch(entities: unknown): string[] {
  let names: unknown;
  try {
    names = typeof entities === "string" ? JSON.parse(entities) : undefined;
  } catch {
    names = undefined;
  }
  if (!Array.isArray(names) || names.length === 0 || !names.every((name) => typeof name === "string" && isSearchableEntityName(name))) {
    throw new QueryError("entities must be a JSON array naming the tables to search.");
  }
  return names as string[];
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
    entityNames: tablesToSearch(body.entities),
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
