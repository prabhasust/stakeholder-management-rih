// RS-45 to RS-47 of the records mock (F-045 CR-F045-02; record-store-f045-delta.md section 2, rules RS-W1 to RS-W3; ADR-F045-01):
// what the policy watch read's identity (`MOCK-RECORDS-POLICY-WATCH-PERSONA`) may do, and nothing else. A copy of the rule the
// real store's role enforces, so early warning only (NFR-INT-11): the evidence comes from the sandbox hand-off (T110).
//
//   RS-45 (RS-W1)  The persona reads a watch item by (source id, source item id) or by id, creates and updates a watch item with
//                  the listed fields, and reads, creates and updates its own read position. Every other table, filter, `$expand`,
//                  action or column is refused 403 before the store is read.
//   RS-46 (RS-W2)  Only this persona writes a watch item (the user rule is in watch-rules.ts). Scope, sensitivity, responsible
//                  person, source id and source item id never change after create (400). Nobody archives or deletes one (403).
//   RS-47 (RS-W3)  One watch item per (source id, source item id): a create that repeats the pair is 412.
//
// The persona sees every row (it acts for no user) and reads no business record.
import type { IncomingHttpHeaders } from "node:http";
import { alternateKeyOf, idColumnOf, requiredOnCreate } from "./columns";
import { malformedPage } from "./faults";
import { API_BASE, etagOf, headerText } from "./operation-context";
import { checkShape, ruleRefusal, targetOf } from "./record-rules";
import { owningTeamOf } from "./owning-team";
import { badRequestReply, forbiddenReply, notFoundReply, preconditionFailedReply, type Reply } from "./reply";
import type { ColumnValues, RecordStore, StoredRow } from "./store";
import type { FaultMode } from "../shared/fault-modes";

export const WATCH_ITEMS = "srih_watchitems";
export const WATCH_READ_POSITIONS = "srih_watchreadpositions";

/** What the store writes as the creator of a row the policy watch read makes (a fixed synthetic uuid, as for F-020's writer). */
export const POLICY_WATCH_WRITER_ID = "00000000-0000-4000-8000-00000000f045";

/** The columns the persona may write on a watch item: data-model 1.1 and nothing else. `state` is not among them (RS-46). */
const ITEM_WRITE_COLUMNS: readonly string[] = [
  "srih_kind", "srih_sourceid", "srih_sourceitemid", "srih_title", "srih_organisationname", "srih_publishedat", "srih_link",
  "srih_opensat", "srih_closesat", "srih_questions", "srih_paperlink", "srih_papertitle", "srih_paperpublishedat", "srih_lastseenat",
  "srih_scope", "srih_sensitivity", "srih_responsibleperson@odata.bind",
];
const POSITION_WRITE_COLUMNS: readonly string[] = [
  "srih_sourceid", "srih_feed", "srih_since", "srih_seenatsince", "srih_lastsuccessat", "srih_lastattemptat", "srih_lastoutcome",
  "srih_lastfailurecategory", "srih_scope", "srih_sensitivity",
];
/** The columns that name a row and the values it was given at create: a change to one is refused (RS-46). */
const ITEM_FIXED_COLUMNS: readonly string[] = ["srih_scope", "srih_sensitivity", "srih_responsibleperson@odata.bind", "srih_sourceid", "srih_sourceitemid"];
const POSITION_FIXED_COLUMNS: readonly string[] = ["srih_scope", "srih_sensitivity", "srih_sourceid", "srih_feed"];

const WRITE_COLUMNS: Record<string, readonly string[]> = { [WATCH_ITEMS]: ITEM_WRITE_COLUMNS, [WATCH_READ_POSITIONS]: POSITION_WRITE_COLUMNS };
const FIXED_COLUMNS: Record<string, readonly string[]> = { [WATCH_ITEMS]: ITEM_FIXED_COLUMNS, [WATCH_READ_POSITIONS]: POSITION_FIXED_COLUMNS };

/** The only two list filters: by source and source item, and by source and feed. Anything else is refused. */
const ITEM_KEY_FILTER = /^srih_sourceid eq '([A-Za-z0-9-]{1,64})' and srih_sourceitemid eq '([A-Za-z0-9-]{1,100})'$/;
const POSITION_KEY_FILTER = /^srih_sourceid eq '([A-Za-z0-9-]{1,64})' and srih_feed eq 'policy_items'$/;
const ALLOWED_QUERY = new Set(["$filter", "$select", "$top"]);
const RECORD_ROUTE = /^\/api\/data\/v9\.2\/([a-z_]+)\(([0-9a-fA-F-]{36})\)$/;
const LIST_ROUTE = /^\/api\/data\/v9\.2\/([a-z_]+)$/;

const refusal = (ruleId: string, what: string): Reply => forbiddenReply(`SRIH:${ruleId} The policy watch read may not ${what}.`);

/** What the server knows of the call, so this file never reads a request itself. */
export interface PolicyWatchCall {
  store: RecordStore;
  method: string;
  pathname: string;
  query: URLSearchParams;
  headers: IncomingHttpHeaders;
  body: ColumnValues;
  origin: string;
  faultMode: FaultMode;
}

const isWatchTable = (entitySet: string | undefined): entitySet is string => entitySet === WATCH_ITEMS || entitySet === WATCH_READ_POSITIONS;

/** A row as the real service shapes it: its etag and the selected columns (all of them when none is named). */
function shaped(row: StoredRow, select: string | null): ColumnValues {
  const names = select === null ? Object.keys(row.columns) : select.split(",").map((name) => name.trim());
  const out: ColumnValues = { "@odata.etag": etagOf(row) };
  for (const name of names) if (name in row.columns) out[name] = row.columns[name];
  return out;
}

/** Whether every `$select` name is a column of the table (an unknown name would be a guess at another table's column). */
function selectIsKnown(entitySet: string, select: string | null): boolean {
  if (select === null) return true;
  const columns = WRITE_COLUMNS[entitySet].map((name) => name.replace("@odata.bind", ""));
  const known = new Set([idColumnOf(entitySet), "statecode", ...columns, ...columns.map((name) => `_${name}_value`)]);
  return select.split(",").map((name) => name.trim()).every((name) => known.has(name));
}

function readReply(call: PolicyWatchCall, entitySet: string, id: string | undefined): Reply {
  if (call.faultMode === "bad_data") return malformedPage(call.store.malformedFixture());
  const keys = [...call.query.keys()];
  if (keys.some((key) => !ALLOWED_QUERY.has(key))) return refusal("RS-45", "use that query option");
  const select = call.query.get("$select");
  if (!selectIsKnown(entitySet, select)) return refusal("RS-45", "read that column");
  if (id !== undefined) {
    if (call.query.get("$filter") !== null) return refusal("RS-45", "filter a read by id");
    const row = call.store.find(entitySet, id);
    return row ? { status: 200, body: shaped(row, select), headers: { ETag: etagOf(row) } } : notFoundReply();
  }
  const filter = call.query.get("$filter");
  const match = filter === null ? null : (entitySet === WATCH_ITEMS ? ITEM_KEY_FILTER : POSITION_KEY_FILTER).exec(filter);
  if (match === null) return refusal("RS-45", entitySet === WATCH_ITEMS ? "list watch items except by source and source item id" : "list read positions except by source and feed");
  const column = entitySet === WATCH_ITEMS ? "srih_sourceitemid" : "srih_feed";
  const rows = call.store.rowsOf(entitySet).filter((row) => row.columns.srih_sourceid === match[1] && row.columns[column] === (match[2] ?? "policy_items"));
  return { status: 200, body: { "@odata.context": `${call.origin}${API_BASE}/$metadata#${entitySet}`, value: rows.map((row) => shaped(row, select)) } };
}

function bodyOutsideList(entitySet: string, body: ColumnValues): string | undefined {
  return Object.keys(body).find((column) => !WRITE_COLUMNS[entitySet].includes(column));
}

/** RS-47: the alternate key of the table, as the real store holds it. A create that repeats it is 412 so the caller updates instead. */
function holdsKey(store: RecordStore, entitySet: string, body: ColumnValues): boolean {
  const key = alternateKeyOf(entitySet);
  return key.length > 0 && store.rowsOf(entitySet).some((row) => key.every((column) => row.columns[column] === body[column]));
}

function createReply(call: PolicyWatchCall, entitySet: string, id: string): Reply {
  const body = call.body;
  const outside = bodyOutsideList(entitySet, body);
  if (outside !== undefined) return refusal("RS-45", `write the column ${outside}`);
  const shape = checkShape(entitySet, body);
  if (shape) return shape;
  const missing = requiredOnCreate(entitySet).find((column) => body[column] === undefined || body[column] === null);
  if (missing) return ruleRefusal("RS-06", missing, "A value is required when the record is created.");
  if (call.store.find(entitySet, id)) return preconditionFailedReply("A record with this id already exists.");
  if (holdsKey(call.store, entitySet, body)) return preconditionFailedReply("SRIH:RS-47 duplicate_item: a row with this source and source item already exists.");
  const row = call.store.insert(entitySet, id, { ...body, _ownerid_value: owningTeamOf(body) }, POLICY_WATCH_WRITER_ID);
  return { status: 204, headers: { "OData-EntityId": `${call.origin}${API_BASE}/${entitySet}(${row.id})`, ETag: etagOf(row) } };
}

/** RS-46: a fixed column may be sent again with the value it holds, and never with another. */
function changedFixedColumn(row: StoredRow, entitySet: string, body: ColumnValues): string | undefined {
  return FIXED_COLUMNS[entitySet].find((column) => {
    if (body[column] === undefined) return false;
    if (column.endsWith("@odata.bind")) return targetOf(body[column])?.id !== row.columns[`_${column.replace("@odata.bind", "")}_value`];
    return body[column] !== row.columns[column];
  });
}

function changeReply(call: PolicyWatchCall, entitySet: string, id: string): Reply {
  const outside = bodyOutsideList(entitySet, call.body);
  if (outside !== undefined) return refusal("RS-45", `change the column ${outside}`);
  const row = call.store.find(entitySet, id);
  if (!row) return notFoundReply();
  const sent = headerText(call.headers["if-match"]);
  if (sent !== undefined && sent !== "*" && sent !== etagOf(row)) return preconditionFailedReply("The version of the record has changed.");
  const fixed = changedFixedColumn(row, entitySet, call.body);
  if (fixed !== undefined) return ruleRefusal("RS-46", fixed.replace("@odata.bind", ""), "This value is fixed when the record is created and never changes.");
  const shape = checkShape(entitySet, call.body);
  if (shape) return shape;
  call.store.change(row, call.body, POLICY_WATCH_WRITER_ID);
  return { status: 204, headers: { ETag: etagOf(row) } };
}

/**
 * The reply to one call by the policy watch read's identity. Every route not named in RS-45 is refused 403 and, for a read,
 * before any row is looked at. A write to a watch item names a PATCH with `If-None-Match: *` (create) or `If-Match` (update).
 */
export function policyWatchReply(call: PolicyWatchCall): Reply {
  const record = RECORD_ROUTE.exec(call.pathname);
  const list = LIST_ROUTE.exec(call.pathname);
  const entitySet = record?.[1] ?? list?.[1];
  if (!isWatchTable(entitySet)) return refusal("RS-45", "use any table except watch items and its read position");
  const id = record?.[2].toLowerCase();
  if (call.method === "GET") return readReply(call, entitySet, id);
  if (id === undefined) return refusal("RS-45", "write except one record at a time");
  if (call.method === "DELETE") return refusal("RS-46", "delete a record");
  if (call.method !== "PATCH") return refusal("RS-45", "use that method");
  if (call.body.statecode !== undefined) return refusal("RS-46", "archive or restore a record");
  if (headerText(call.headers["if-none-match"]) === "*") return createReply(call, entitySet, id);
  if (headerText(call.headers["if-match"]) === undefined) return badRequestReply("A change sends If-Match and a create sends If-None-Match: *.");
  return changeReply(call, entitySet, id);
}
