// The record store port: the interface hub code calls (FR-002, FR-003, FR-004; contracts/record-store-port.md).
// There is no delete and no restore. Every operation takes one record and returns a ConnectorResult.
import type { ConnectorResult } from "../shared/result";
import type { ConnectorIdentity } from "../shared/types";
import type { RequestContext } from "../shared/request-context";
import type { AccessLogEntryRow, Scope, Sensitivity, TableName } from "../../packages/canonical-model/types";
import type { ChangeHistoryEntry } from "./mapping";

/** Who is calling and with what, for every operation. */
export interface CallContext {
  /** Must be `signed-in`; a service identity is refused before any call. */
  identity: ConnectorIdentity;
  /** The signed-in user's own token. Never logged. */
  userToken: string;
  /** The request identifier of the web app, carried unchanged to the store. */
  requestContext: RequestContext;
}

// The private mark that only createServiceCallContext sets. A user's CallContext cannot carry it, so a function
// that takes a ServiceCallContext cannot be handed a user's token by mistake (AM-13, DEC-F006-20).
const SERVICE_MARK: unique symbol = Symbol("record-store-service-call");

/**
 * The BFF's backend service identity calling (F-006 constitution 1.2.0 P6). It is used for exactly two operations:
 * appending an access log entry and counting records by scope and sensitivity. It never reads record content.
 */
export interface ServiceCallContext {
  readonly [SERVICE_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The service identity's own token (a managed identity in Azure, a run-bound mock token in simulated mode). Never logged. */
  serviceToken: string;
  requestContext: RequestContext;
}

export function createServiceCallContext(reference: string, serviceToken: string, requestContext: RequestContext): ServiceCallContext {
  return { [SERVICE_MARK]: true, identity: { kind: "service", reference }, serviceToken, requestContext };
}

/** Whether a context was made by createServiceCallContext (a cast from a user's context is not). */
export function isServiceCallContext(context: unknown): context is ServiceCallContext {
  return typeof context === "object" && context !== null && (context as ServiceCallContext)[SERVICE_MARK] === true
    && (context as ServiceCallContext).identity?.kind === "service";
}

export type { AccessLogEntryRow };

/** One access log entry as the BFF sends it. `id` is the BFF's logEntryId; `time` and `writer` are set by the store. */
export type AccessLogEntryInput = Omit<AccessLogEntryRow, "time" | "writer"> & { id: string };

/** The cell a count-only read asks for (R-12): one scope and one sensitivity, never a record. */
export interface CountCell {
  scope: Scope;
  sensitivity: Sensitivity;
}

/** A record as the port returns it: canonical fields, with the row version the next change must send. */
export type RecordFields = Record<string, unknown>;
export type StoredRecord = RecordFields & { id: string; version: string };

export interface ListQuery {
  /** Canonical field equals value, all of them. */
  where?: Record<string, string | number | boolean>;
  /** The artefacts that have a link whose role is this role id (FR-019). */
  hasRole?: string;
  /** Canonical fields to return; the id and version always come back. */
  fields?: string[];
  includeArchived?: boolean;
  /** 1 to 100. */
  pageSize?: number;
  cursor?: string;
  /**
   * F-013 CR-F013-01: sort by one canonical field. The connector always adds the record id ascending after it, so
   * no record appears on two pages. A field hidden from the caller is refused by the store (bad_data, field named).
   */
  orderBy?: { field: string; direction: "asc" | "desc" };
}

export interface SearchOptions {
  /** 1 to 100. */
  top?: number;
  cursor?: string;
  /** Kept so a caller can ask for the count; it is always returned. */
  count?: boolean;
  /** F-013 CR-F013-01: the tables to search, 1 to 5. Absent, every searched table, as before. */
  tables?: TableName[];
  /** F-013 CR-F013-01: canonical fields each hit carries, 1 to 60. Absent, a hit carries only its display value. */
  fields?: string[];
}

export interface SearchHit {
  table: TableName;
  id: string;
  display: string;
  /** Present only when `fields` was asked for; a field hidden from the caller is null, as for readRecord. */
  fields?: RecordFields;
}

export type Relationship = "topics" | "consulted" | "informed";

/** Where a scope change moves a record: a team scope only (CHK019) and a level. */
export interface ScopeChangeTarget {
  scope: "network" | "retail-facing";
  sensitivity: Sensitivity;
}

/** What the bound action did: the record's new version, the counts it re-set, and the id of the entry it wrote. */
export interface ScopeChangeResult {
  version: string;
  childrenReset: number;
  linksReset: number;
  /** Documents the record links to that are now held mid-move (data-model section 13). */
  documentsHeld: number;
  logEntryId: string;
}

/**
 * F-006's addition to CON-08 (contracts/access-model-port.md section 4): the bound action that moves a record, its
 * children and its links in one store step and writes the `scope-change` access log entry in that step. It is its own
 * interface, beside RecordStorePort, so the stand-ins of RecordStorePort that F-005 and F-007 tests use stay as they are.
 * Sent once, never repeated: a timeout or a throttle leaves the outcome unknown.
 */
export interface ScopeChangePort {
  changeScopeAndSensitivity(
    context: CallContext, table: TableName, id: string, version: string,
    target: ScopeChangeTarget, log: { requestId: string; detail?: string },
  ): Promise<ConnectorResult<ScopeChangeResult>>;
}

/**
 * What the compliance reviewer asks the access log for (RS-15): the entries naming one record, or the entries of one
 * period (`from` inclusive, `to` exclusive), in the order they were written. Every value is checked before it is sent.
 */
export interface AccessLogListQuery {
  recordTable?: string;
  recordId?: string;
  from?: string;
  to?: string;
  /** 1 to 100. */
  pageSize?: number;
  cursor?: string;
}

export interface AccessLogEntryPage {
  /** Each entry as stored: `time` and `writer` are the store's. */
  entries: AccessLogEntryRow[];
  nextCursor?: string;
}

/**
 * F-006's list of access log entries (record-store-access.openapi.yaml listAccessLogEntries). Called as the signed-in
 * user, never the service identity, which reads nothing (DEC-F006-20); the store lets only a compliance reviewer read.
 * Its own interface beside RecordStorePort, like ScopeChangePort, so F-005's and F-007's stand-ins stay as they are.
 */
export interface AccessLogListPort {
  listAccessLogEntries(context: CallContext, query: AccessLogListQuery): Promise<ConnectorResult<AccessLogEntryPage>>;
}

export interface RecordStorePort {
  health(context: CallContext): Promise<ConnectorResult<{ status: "ok" | "unavailable"; mode: string }>>;
  capabilities(): ConnectorResult<string[]>;
  createRecord(context: CallContext, table: TableName, fields: RecordFields): Promise<ConnectorResult<{ id: string; version: string }>>;
  readRecord(context: CallContext, table: TableName, id: string, fields: string[]): Promise<ConnectorResult<StoredRecord>>;
  listRecords(context: CallContext, table: TableName, query: ListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
  updateRecord(context: CallContext, table: TableName, id: string, version: string, changes: RecordFields): Promise<ConnectorResult<{ version: string }>>;
  archiveRecord(context: CallContext, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  associate(context: CallContext, table: TableName, id: string, relationship: Relationship, targetId: string): Promise<ConnectorResult<Record<string, never>>>;
  searchRecords(context: CallContext, keyword: string, options?: SearchOptions): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string }>>;
  listChangesSince(context: CallContext, table: TableName, changeToken?: string): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>>;
  readChangeHistory(context: CallContext, table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>>;
}
