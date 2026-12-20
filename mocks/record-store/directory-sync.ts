// F-014 CR-F014-01 C, rule RS-18 (FR-023, NFR-SEC-A11, SIM-CON-06; ADR-F014-03): the directory sync's one
// operation, the upsert of an internal person by its hub user. The first write creates the person with the fixed
// values of data-model §2; later writes change the directory fields only; a write that changes nothing is not saved
// and adds no history entry. Anything else in a body is refused 403 with nothing changed. The server refuses this
// identity every other route, and refuses this route to every other identity.
import { randomUUID } from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";
import { scopeOptionOf, sensitivityOptionOf } from "./columns";
import { API_BASE, etagOf, headerText } from "./operation-context";
import { owningTeamOf } from "./owning-team";
import { badRequestReply, forbiddenReply, notFoundReply, preconditionFailedReply, type Reply } from "./reply";
import type { ColumnValues, RecordStore, StoredRow } from "./store";

/** The id the history names as the writer of a directory sync change (a fixed synthetic uuid, as for F-006's writer). */
export const DIRECTORY_SYNC_WRITER_ID = "00000000-0000-4000-8000-00000000f014";

/**
 * The columns the directory owns: the only ones a later write may change. F-031 (CR-F031-04 part A) adds one: `srih_personstatus`,
 * which the sync sets on a leaver (`left`) and a rejoiner (`active`). Nothing else is widened.
 */
const DIRECTORY_COLUMNS = ["firstname", "lastname", "jobtitle", "srih_branch", "emailaddress1", "telephone1", "srih_personstatus"];
const MAX_TEXT = { firstname: 100, lastname: 100, jobtitle: 200, srih_branch: 200, emailaddress1: 100, telephone1: 50, srih_personstatus: 10 } as const;
const PERSON_STATUSES = ["active", "moved", "left"];

/** The values every internal person is created with (data-model §2): hub-wide, general, from the directory, confirmed. */
function fixedValuesFor(hubUser: string): ColumnValues {
  return {
    srih_persontype: "internal",
    srih_scope: scopeOptionOf("hub-wide"),
    srih_sensitivity: sensitivityOptionOf("general"),
    srih_source: "directory",
    srih_verified: true,
    "srih_responsibleperson@odata.bind": `/systemusers(${hubUser})`,
    "srih_hubuser@odata.bind": `/systemusers(${hubUser})`,
  };
}

function refusal(): Reply {
  return forbiddenReply("SRIH:RS-18 The directory sync may write only the directory fields of an internal person.");
}

/** Whether every directory field sent is text within its limit. */
function directoryFieldsAreText(body: ColumnValues): boolean {
  return DIRECTORY_COLUMNS.every((column) => body[column] === undefined
    || (typeof body[column] === "string" && (body[column] as string).length <= MAX_TEXT[column as keyof typeof MAX_TEXT]));
}

function internalPersonOf(store: RecordStore, hubUser: string): StoredRow | undefined {
  return store.rowsOf("contacts").find((row) => row.columns._srih_hubuser_value === hubUser);
}

function savedReply(origin: string, row: StoredRow): Reply {
  return { status: 204, headers: { "OData-EntityId": `${origin}${API_BASE}/contacts(${row.id})`, ETag: etagOf(row) } };
}

/**
 * writeInternalPerson: `If-None-Match: *` creates (412 when the hub user already has an internal person);
 * `If-Match: *` changes directory fields (404 when it has none). Any column outside the directory fields, or a fixed
 * value other than the fixed one, is 403.
 */
export function upsertInternalPerson(store: RecordStore, hubUser: string, headers: IncomingHttpHeaders, body: ColumnValues, origin: string): Reply {
  if (!directoryFieldsAreText(body)) return badRequestReply("A directory field is not text within its limit.");
  if (body.srih_personstatus !== undefined && !PERSON_STATUSES.includes(String(body.srih_personstatus))) return badRequestReply("The person status is not one of the three.");
  const existing = internalPersonOf(store, hubUser);

  if (headerText(headers["if-none-match"]) === "*") {
    const fixed = fixedValuesFor(hubUser);
    const allowed = Object.entries(body).every(([column, value]) => DIRECTORY_COLUMNS.includes(column) || (column in fixed && fixed[column] === value));
    if (!allowed) return refusal();
    if (existing) return preconditionFailedReply("This hub user already has an internal person.");
    if (typeof body.lastname !== "string" || body.lastname === "") return badRequestReply("SRIH:RS-06:lastname A value is required when the record is created.");
    const columns = { ...body, ...fixed };
    return savedReply(origin, store.insert("contacts", randomUUID(), { ...columns, _ownerid_value: owningTeamOf(columns) }, DIRECTORY_SYNC_WRITER_ID));
  }

  if (headerText(headers["if-match"]) === "*") {
    if (Object.keys(body).some((column) => !DIRECTORY_COLUMNS.includes(column))) return refusal();
    if (!existing) return notFoundReply();
    if (!store.changesNothing(existing, body)) store.change(existing, body, DIRECTORY_SYNC_WRITER_ID);
    return savedReply(origin, existing);
  }
  return badRequestReply("The upsert sends If-None-Match: * to create or If-Match: * to change.");
}
