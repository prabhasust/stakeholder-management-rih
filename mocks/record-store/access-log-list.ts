// RS-15's read side in the records mock (F-006 T087; data-model sections 8 and 10; record-store-access.openapi.yaml
// listAccessLogEntries): only a user holding compliance_reviewer lists access log entries; every other user and the
// backend service identity get 403 (the service identity creates entries and reads nothing, DEC-F006-20).
// The filter is the overlay's small subset: srih_recordtable eq, contains(srih_recordids, '<id>'), createdon ge and lt,
// and srih_action eq, joined by `and`. Anything else is 400, as the real service refuses what it does not read.
// The roles come from the mock's own copy of the role rights (role-rights-copy.ts), never from packages/access-model.
import { MAX_PAGE_SIZE, paginate, parseCounterToken, QueryError } from "./odata-query";
import { API_BASE } from "./operation-context";
import { badRequestReply, forbiddenReply, type Reply } from "./reply";
import { rolesOfGroups } from "./role-rights-copy";
import { ACCESS_LOG_ENTITY_SET, type ColumnValues, type RecordStore } from "./store";

const READER_ROLE = "compliance_reviewer";
const MAX_FILTER_CHARACTERS = 500;
const ONLY_ORDER = "createdon asc";

type EntryPredicate = (row: ColumnValues) => boolean;

/** One term of the filter: its pattern and the test it stands for. Each value is checked by its pattern first. */
const FILTER_TERMS: ReadonlyArray<{ pattern: RegExp; predicate: (value: string) => EntryPredicate }> = [
  { pattern: /^srih_recordtable eq '([a-z][a-z0-9_]{0,63})'$/, predicate: (table) => (row) => row.srih_recordtable === table },
  {
    pattern: /^contains\(srih_recordids, ?'([0-9a-f-]{36})'\)$/,
    predicate: (id) => (row) => String(row.srih_recordids ?? "").split("\n").includes(id),
  },
  { pattern: /^createdon ge (\d{4}-\d{2}-\d{2}T[0-9:.]+Z)$/, predicate: (time) => (row) => Date.parse(String(row.createdon)) >= Date.parse(time) },
  { pattern: /^createdon lt (\d{4}-\d{2}-\d{2}T[0-9:.]+Z)$/, predicate: (time) => (row) => Date.parse(String(row.createdon)) < Date.parse(time) },
  { pattern: /^srih_action eq '([a-z-]{1,20})'$/, predicate: (action) => (row) => row.srih_action === action },
];

/** Reads the `$filter` subset into one test; no filter keeps every entry. */
function parseEntryFilter(text: string | null): EntryPredicate {
  if (text === null || text === "") return () => true;
  if (text.length > MAX_FILTER_CHARACTERS) throw new QueryError("$filter is longer than 500 characters.");
  const predicates = text.split(" and ").map((term) => {
    for (const { pattern, predicate } of FILTER_TERMS) {
      const match = pattern.exec(term.trim());
      if (match) return predicate(match[1]);
    }
    throw new QueryError("$filter names a column or an operator the access log does not support.");
  });
  return (row) => predicates.every((test) => test(row));
}

/** Reads `$top`: 1 to 100, 100 when not sent. */
function parseTop(text: string | null): number {
  if (text === null) return MAX_PAGE_SIZE;
  const top = Number(text);
  if (!Number.isInteger(top) || top < 1 || top > MAX_PAGE_SIZE) throw new QueryError("$top must be a whole number from 1 to 100.");
  return top;
}

/** Who is reading: a seeded user's groups, or the backend service identity. */
export interface AccessLogReader {
  store: RecordStore;
  isServiceIdentity: boolean;
  /** The groups of the signed-in seeded user; absent for the service identity. */
  groupIds?: readonly string[];
  origin: string;
}

/**
 * listAccessLogEntries (RS-15): one page of entries in the order they were written (createdon ascending), for a
 * compliance reviewer only. Paged by `$skiptoken`, which here is the number of entries already given.
 */
export function listAccessLogEntries(reader: AccessLogReader, query: URLSearchParams): Reply {
  const roles = reader.isServiceIdentity ? [] : rolesOfGroups(reader.groupIds ?? []);
  if (!roles.includes(READER_ROLE)) {
    return forbiddenReply("SRIH:RS-15:srih_accesslogentryid Only the compliance reviewer reads the access log.");
  }
  try {
    const orderBy = query.get("$orderby");
    if (orderBy !== null && orderBy !== ONLY_ORDER) throw new QueryError("$orderby must be `createdon asc`.");
    const matches = parseEntryFilter(query.get("$filter"));
    const top = parseTop(query.get("$top"));
    const skip = parseCounterToken(query.get("$skiptoken"));
    // Rows are kept in the order they were written, so their order is createdon ascending.
    const entries = reader.store.rowsOf(ACCESS_LOG_ENTITY_SET).map((row) => ({ ...row.columns })).filter(matches);
    const page = paginate(entries, skip, top);
    const body: ColumnValues = { value: page.items };
    if (page.nextSkip !== undefined) body["@odata.nextLink"] = nextLinkOf(reader.origin, query, page.nextSkip);
    return { status: 200, body };
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(error.message);
    throw error;
  }
}

/** The address of the next page: the same query with the new `$skiptoken`. */
function nextLinkOf(origin: string, query: URLSearchParams, nextSkip: number): string {
  const next = new URLSearchParams(query);
  next.set("$skiptoken", String(nextSkip));
  return `${origin}${API_BASE}/${ACCESS_LOG_ENTITY_SET}?${next.toString()}`;
}
