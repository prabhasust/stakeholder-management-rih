// AccessLog.write, hold and query (F-006 AM-13, AM-14, AM-15, R-04, R-05; FR-015, FR-017, FR-018, FR-030, FR-035,
// FR-038; data-model section 8). The query itself is in access-log-query.ts.
// Every access decision the BFF makes is written here, always with the backend service identity, so a refusal of a
// user who holds no role is logged too: logging never depends on the caller's own rights. Each entry gets an id the
// BFF makes itself (logEntryId); the security event for the entry is keyed on it, so a caller can never choose it.
import type { AccessLogEntryInput as StoredEntry, ServiceCallContext } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { ACCESS_SETTING_KEYS, kindClassOf } from "../../../../packages/access-model";
import type { AccessLogEntryRow } from "../../../../packages/canonical-model/types";
import { queryAccessLog, type AccessLogQuery, type AccessLogQueryResult, type AccessLogReviewer } from "./access-log-query";

/** At most this many record ids go in one entry; more are written as linked parts (R-04). */
export const IDS_PER_ENTRY = 100;

/**
 * The record table of an entry whose records are from more than one table: one read request has one entry (F-016
 * FR-011). A search for one record still finds it by the record's id (access-log-query.ts).
 */
export const SEVERAL_TABLES = "several_tables";

const TABLE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Who the entry is about: the verified token's object id, or `unverified` when the token failed verification. */
export type LoggedCaller = { objectId: string } | "unverified";

/**
 * What a route hands the writer. It never carries `actingUser` or an id: the acting user comes from `caller`, which
 * the route takes from the verified token, and the id is made here.
 */
export interface AccessLogEntryInput {
  caller: LoggedCaller;
  requestId: string;
  action: NonNullable<AccessLogEntryRow["action"]>;
  outcome: NonNullable<AccessLogEntryRow["outcome"]>;
  receipt?: AccessLogEntryRow["receipt"];
  recordTable?: string;
  recordIds?: readonly string[];
  /** The request's total; every linked part carries the same total. */
  recordCount?: number;
  fieldNames?: readonly string[];
  settingKey?: string;
  /**
   * F-034 CR-05: the old and new value of a change to a configuration or totals row, as text. The writer refuses them
   * for any other table and for an access setting (checkedValuesOf), so a business value can never reach the log.
   */
  oldValue?: string;
  newValue?: string;
  oldValueHash?: string;
  newValueHash?: string;
  oldScope?: AccessLogEntryRow["oldScope"];
  newScope?: AccessLogEntryRow["newScope"];
  oldSensitivity?: AccessLogEntryRow["oldSensitivity"];
  newSensitivity?: AccessLogEntryRow["newSensitivity"];
  childrenReset?: number;
  linksReset?: number;
  documentsHeld?: number;
  queryRecord?: string;
  queryFrom?: string;
  queryTo?: string;
  entriesReturned?: number;
  detail?: string;
  page?: number;
}

/** One written part: its number and the id the BFF gave it. */
export interface WrittenPart {
  partNumber: number;
  logEntryId: string;
}

export type AccessLogWriteResult = { written: true; parts: WrittenPart[] } | { written: false };

/** The one store operation the writer needs (CON-08's appendAccessLogEntry). */
export interface AccessLogStore {
  appendAccessLogEntry(context: ServiceCallContext, entry: StoredEntry): Promise<ConnectorResult<{ id: string }>>;
}

export interface AccessLogDependencies {
  store: AccessLogStore;
  /**
   * The backend service identity's context for the request that wrote the entry. It is given the entry's request id,
   * so the CON-08 append carries the same id as the rest of the request (T102). An entry with no request id gets a new one.
   */
  serviceContext: (requestId?: string) => ServiceCallContext;
  /** Makes a new uuid; injected so a test can count ids. */
  newId: () => string;
  /** Receives a payload-free diagnostic name, such as `queue_full`. */
  diagnostic?: (name: string) => void;
}

export interface AccessLog {
  write(input: AccessLogEntryInput): Promise<AccessLogWriteResult>;
  /**
   * AM-14: holds the entry of a general read that could not be written, to be written on the next successful write
   * with `lateWrite=true`. After a write of the same input that wrote some of its parts, only the parts still
   * missing are held. `held: false` when the queue is full: the caller then fails closed.
   */
  hold(input: AccessLogEntryInput): { held: true } | { held: false };
  /**
   * The compliance reviewer's "who saw what" for one record or one period, one page at a time, with gaps for a period
   * (access-log-query.ts). Read through `reviewer`, the signed-in reviewer's own access, never the service identity.
   */
  query(reviewer: AccessLogReviewer, query: AccessLogQuery, page: { cursor?: string; pageSize: number }): Promise<AccessLogQueryResult>;
}

/** The most entries held at once (AM-14). The queue is in memory: a restart loses it, and the reads it held are general. */
export const HELD_ENTRY_LIMIT = 50;

export function createAccessLog(dependencies: AccessLogDependencies): AccessLog {
  // Each held entry is already split into parts with its ids made; it holds metadata only, never a field value.
  const held: StoredEntry[] = [];
  // The parts a failed write did not write, by the input it was given (pr feedback 2 item 3, decision 20). A split
  // entry can fail after part 1 was written; holding that input then holds only the parts still missing, so no part
  // is written twice. Weak, so an input nobody holds is forgotten with it.
  const unwrittenPartsOf = new WeakMap<AccessLogEntryInput, StoredEntry[]>();

  /** Writes the held entries in order, each once; stops at the first failure and keeps the rest for next time. */
  async function writeHeld(): Promise<void> {
    while (held.length > 0) {
      const late = { ...held[0], detail: held[0].detail === undefined ? "lateWrite=true" : `${held[0].detail};lateWrite=true` };
      if (!(await appendOne(dependencies, late))) return;
      held.shift();
    }
  }

  return {
    async write(input) {
      const entries = entriesFor(input, dependencies.newId);
      const parts: WrittenPart[] = [];
      // Parts are written in order, so a reader sees part 1 first. A failure stops the rest; the caller then
      // refuses the request or holds the entry (AM-14), and never throws.
      for (const [index, entry] of entries.entries()) {
        if (!(await appendOne(dependencies, entry))) {
          unwrittenPartsOf.set(input, entries.slice(index));
          return { written: false };
        }
        parts.push({ partNumber: entry.partNumber as number, logEntryId: entry.id });
      }
      unwrittenPartsOf.delete(input);
      // The log is writable again, so what was held is written now (FR-017).
      await writeHeld();
      return { written: true, parts };
    },
    hold(input) {
      const entries = unwrittenPartsOf.get(input) ?? entriesFor(input, dependencies.newId);
      if (held.length + entries.length > HELD_ENTRY_LIMIT) {
        dependencies.diagnostic?.("queue_full");
        return { held: false };
      }
      held.push(...entries);
      unwrittenPartsOf.delete(input);
      return { held: true };
    },
    query: queryAccessLog,
  };
}

async function appendOne(dependencies: AccessLogDependencies, entry: StoredEntry): Promise<boolean> {
  try {
    const result = await dependencies.store.appendAccessLogEntry(dependencies.serviceContext(entry.requestId), entry);
    return result.status === "success";
  } catch {
    return false;
  }
}

/** The entries one input becomes: one per 100 record ids, each with its own new id. */
export function entriesFor(input: AccessLogEntryInput, newId: () => string): StoredEntry[] {
  const ids = (input.recordIds ?? []).map(safeId);
  const chunks = chunk(ids, IDS_PER_ENTRY);
  const shared = sharedFieldsOf(input);
  return chunks.map((chunkIds, index) => withoutEmpty({
    ...shared,
    id: newId(),
    recordIds: chunkIds.length > 0 ? chunkIds.join("\n") : undefined,
    partNumber: index + 1,
    partCount: chunks.length,
  }) as StoredEntry);
}

/**
 * The fields every part carries. Only the data-model section 8 fields are copied, one by one, so nothing else a
 * caller puts on the input can reach the store (BE-20).
 */
function sharedFieldsOf(input: AccessLogEntryInput): Omit<StoredEntry, "id"> {
  return {
    actingUser: input.caller === "unverified" ? "unknown" : input.caller.objectId,
    requestId: input.requestId,
    action: input.action,
    outcome: input.outcome,
    receipt: input.receipt,
    recordTable: input.recordTable === undefined ? undefined : safeTable(input.recordTable),
    recordCount: input.recordCount,
    fieldNames: input.fieldNames && input.fieldNames.length > 0 ? input.fieldNames.join(",") : undefined,
    settingKey: input.settingKey,
    ...checkedValuesOf(input),
    oldValueHash: input.oldValueHash,
    newValueHash: input.newValueHash,
    oldScope: input.oldScope,
    newScope: input.newScope,
    oldSensitivity: input.oldSensitivity,
    newSensitivity: input.newSensitivity,
    childrenReset: input.childrenReset,
    linksReset: input.linksReset,
    documentsHeld: input.documentsHeld,
    queryRecord: input.queryRecord,
    queryFrom: input.queryFrom,
    queryTo: input.queryTo,
    entriesReturned: input.entriesReturned,
    detail: input.detail,
    page: input.page,
  };
}

/** What the column holds at most, and what a longer stored old value is cut to end with (data-model section 8). */
export const LOG_VALUE_LIMIT = 4000;
export const CUT_MARK = "…(cut)";

/** Thrown when an entry carries a value it may not. It is a programming error in a door, so the request fails closed. */
export class AccessLogValueRefused extends Error {}

/**
 * F-034 CR-05 (FR-017 holds): `oldValue` and `newValue` are accepted only for a configuration or totals table and not for
 * an access setting; any other entry carrying one is refused, whatever its text. A stored old value from outside the
 * doors may be longer than the column: it is cut, so it never blocks a change. A new value is what a door has just
 * checked, so one over the limit is a door's mistake and is refused too.
 */
function checkedValuesOf(input: AccessLogEntryInput): { oldValue?: string; newValue?: string } {
  if (input.oldValue === undefined && input.newValue === undefined) return {};
  const kindClass = input.recordTable === undefined ? undefined : kindClassOf(input.recordTable);
  if (kindClass !== "configuration" && kindClass !== "totals") throw new AccessLogValueRefused("a value may be logged only for a configuration or totals table");
  if (input.settingKey !== undefined && (ACCESS_SETTING_KEYS as readonly string[]).includes(input.settingKey)) {
    throw new AccessLogValueRefused("a value may not be logged for an access setting");
  }
  if (input.newValue !== undefined && input.newValue.length > LOG_VALUE_LIMIT) throw new AccessLogValueRefused("a new value is longer than the log holds");
  const oldValue = input.oldValue !== undefined && input.oldValue.length > LOG_VALUE_LIMIT
    ? `${input.oldValue.slice(0, LOG_VALUE_LIMIT - CUT_MARK.length)}${CUT_MARK}` : input.oldValue;
  return { oldValue, newValue: input.newValue };
}

/** AM-15: a value that does not match its pattern is written as its length only, never as the text sent. */
function safeTable(table: string): string {
  return TABLE_PATTERN.test(table) ? table : `invalid:${table.length}`;
}

function safeId(id: string): string {
  return ID_PATTERN.test(id) ? id.toLowerCase() : `invalid:${id.length}`;
}

/** At least one chunk, so a request about no record still gives one entry. */
function chunk<T>(items: readonly T[], size: number): T[][] {
  if (items.length === 0) return [[]];
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

function withoutEmpty<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as Partial<T>;
}
