// RS-23 of the records mock (F-021 CR-F021-01 part F; DEC-F021-01 option A, narrowed): what the background service's reminder
// check may read, and nothing else. A copy of the rule the real store's role enforces, so early warning only (NFR-INT-11).
//
//   Step 1: commitments, only the columns commitment.{responsiblePerson, dueDate, dueDateSetOn, status, removal, scope,
//           sensitivity}; the people a commitment names as informed or as consulted (F-032 CR-F032-03), only person.hubUser; the setting row
//           `commitment.reminders`, only setting.{key, value}.
//   Step 2: commitment.title, and only when every commitment asked about is general. One that is not is refused, never
//           left out, so a request can never be used to learn which commitments are above general.
//
// The persona sees every row (no scope or level step: it acts for no user), reads nothing but the above, and writes nothing.
import { canonicalFieldOf, idColumnOf } from "./columns";
import { malformedPage, pageSizeForFault, withDuplicateRow } from "./faults";
import {
  paginate, parseCounterToken, parseFilter, parsePrefer, parseSelect, QueryError, withoutQueryParameters, withQueryParameter,
} from "./odata-query";
import { API_BASE, etagOf, headerText } from "./operation-context";
import { badRequestReply, forbiddenReply, notFoundReply, type Reply } from "./reply";
import { accessOf, ARCHIVED_STATE, type ColumnValues, type RecordStore, type StoredRow } from "./store";
import type { IncomingHttpHeaders } from "node:http";
import type { FaultMode } from "../shared/fault-modes";

const STEP_1_COMMITMENT_FIELDS = new Set([
  "commitment.responsiblePerson", "commitment.dueDate", "commitment.dueDateSetOn", "commitment.status", "commitment.removal",
  "commitment.scope", "commitment.sensitivity",
]);
const STEP_2_COMMITMENT_FIELDS = new Set(["commitment.title"]);
const SETTING_FIELDS = new Set(["setting.key", "setting.value"]);
const INFORMED_FIELDS = new Set(["person.hubUser"]);
const REMINDER_SETTING_KEY = "commitment.reminders";
const INFORMED_NAVIGATION = "srih_commitment_informed";
/** F-032 CR-F032-03 (FS-COM-02): the consulted people are read exactly as the informed ones are, the catalogue lists both. */
const CONSULTED_NAVIGATION = "srih_commitment_consulted";

const refusal = (what: string): Reply => forbiddenReply(`SRIH:RS-23 The reminder check may not ${what}.`);

/** What the server knows of the call, so this file never reads a request itself. */
export interface ReminderCall {
  store: RecordStore;
  operationName: string;
  entitySet: string | undefined;
  /** The record a related list hangs from. */
  id?: string;
  navigation?: string;
  query: URLSearchParams;
  rawQuery: string;
  pathname: string;
  origin: string;
  headers: IncomingHttpHeaders;
  faultMode: FaultMode;
}

/** The columns the call asks for, as canonical fields; nothing when a column is not one the mock knows. */
export function askedFields(call: ReminderCall, entitySet: string): { columns: string[]; fields: string[] } | undefined {
  const idColumn = idColumnOf(entitySet);
  const columns = parseSelect(call.query.get("$select")).filter((column) => column !== idColumn);
  const fields = columns.map((column) => canonicalFieldOf(entitySet, column));
  return fields.every((field) => field !== undefined) ? { columns, fields: fields as string[] } : undefined;
}

export const onlyFrom = (fields: string[], allowed: ReadonlySet<string>) => fields.length > 0 && fields.every((field) => allowed.has(field));

/** The rows of a page, each with its etag and the selected columns, as the real service shapes them. */
export function pageOf(call: ReminderCall, entitySet: string, rows: StoredRow[], columns: string[]): Reply {
  if (call.faultMode === "bad_data") return malformedPage(call.store.malformedFixture());
  const idColumn = idColumnOf(entitySet);
  const entries = rows.map((row): ColumnValues => {
    const shaped: ColumnValues = { "@odata.etag": etagOf(row), [idColumn]: row.id };
    for (const column of columns) if (column in row.columns) shaped[column] = row.columns[column];
    return shaped;
  });
  const prefer = parsePrefer(headerText(call.headers.prefer));
  const page = paginate(entries, parseCounterToken(call.query.get("$skiptoken")), pageSizeForFault(call.faultMode, prefer.pageSize));
  const body: Record<string, unknown> = {
    "@odata.context": `${call.origin}${API_BASE}/$metadata#${entitySet}`,
    value: call.faultMode === "duplicate" ? withDuplicateRow(page.items) : page.items,
  };
  if (page.nextSkip !== undefined) {
    // Built as an ordinary list builds it, so `$skiptoken` keeps its dollar sign and the caller's other parameters stay as sent.
    const withoutSkip = withoutQueryParameters(call.rawQuery, ["$skiptoken"]);
    body["@odata.nextLink"] = `${call.origin}${call.pathname}?${withQueryParameter(withoutSkip, "$skiptoken", String(page.nextSkip))}`;
  }
  return { status: 200, body };
}

/** The rows the call's `$filter` keeps (a missing filter keeps every row), archived ones left out as for any caller. */
export function filteredRows(call: ReminderCall, entitySet: string): StoredRow[] {
  const filterText = call.query.get("$filter");
  const predicate = filterText === null ? undefined : parseFilter(filterText);
  const noContext = { linksOf: () => [], relatedOf: () => [], hierarchyOf: undefined };
  return call.store.rowsOf(entitySet)
    .filter((row) => row.columns.statecode !== ARCHIVED_STATE)
    .filter((row) => predicate === undefined || predicate(row.columns, noContext));
}

function commitmentsReply(call: ReminderCall, entitySet: string): Reply {
  const asked = askedFields(call, entitySet);
  if (!asked) return refusal("read a column it does not know");
  const step2 = onlyFrom(asked.fields, STEP_2_COMMITMENT_FIELDS);
  if (!step2 && !onlyFrom(asked.fields, STEP_1_COMMITMENT_FIELDS)) return refusal("read that column of a commitment");
  const rows = filteredRows(call, entitySet);
  if (step2) {
    // The title is read only for named general commitments: a filter must narrow the read, and one above general refuses it all.
    if (call.query.get("$filter") === null) return refusal("read every title");
    if (rows.some((row) => accessOf(row).sensitivity !== "general")) return refusal("read the title of a commitment above general");
  }
  return pageOf(call, entitySet, rows, asked.columns);
}

function settingReply(call: ReminderCall, entitySet: string): Reply {
  const asked = askedFields(call, entitySet);
  if (!asked || !onlyFrom(asked.fields, SETTING_FIELDS)) return refusal("read that column of a setting");
  const keyColumn = asked.columns.find((column) => canonicalFieldOf(entitySet, column) === "setting.key");
  const rows = filteredRows(call, entitySet);
  if (call.query.get("$filter") === null || keyColumn === undefined || rows.some((row) => row.columns[keyColumn] !== REMINDER_SETTING_KEY)) {
    return refusal("read a setting other than commitment.reminders");
  }
  return pageOf(call, entitySet, rows, asked.columns);
}

function namedPeopleReply(call: ReminderCall, navigation: string): Reply {
  const asked = askedFields(call, "contacts");
  if (!asked || !onlyFrom(asked.fields, INFORMED_FIELDS)) return refusal("read that column of a person");
  const owner = call.store.find("srih_commitments", call.id as string);
  if (!owner) return notFoundReply();
  const rows = call.store.associatedIds(owner.id, navigation)
    .flatMap((targetId) => call.store.find("contacts", targetId) ?? []);
  return pageOf(call, "contacts", rows, asked.columns);
}

/** The reply to one call by the reminder check persona (RS-23). Every route and column not listed above is refused. */
export function reminderCheckReply(call: ReminderCall): Reply {
  try {
    if (call.operationName === "listRecords" && call.entitySet === "srih_commitments") return commitmentsReply(call, call.entitySet);
    if (call.operationName === "listRecords" && call.entitySet === "srih_settings") return settingReply(call, call.entitySet);
    if (call.operationName === "listRelated" && call.entitySet === "srih_commitments" && (call.navigation === INFORMED_NAVIGATION || call.navigation === CONSULTED_NAVIGATION)) {
      return namedPeopleReply(call, call.navigation);
    }
    return refusal("use this route");
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(error.message);
    throw error;
  }
}
