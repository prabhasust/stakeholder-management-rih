// The record store port: the interface hub code calls (FR-002, FR-003, FR-004; contracts/record-store-port.md).
// There is no delete and no restore. Every operation takes one record and returns a ConnectorResult.
import type { ConnectorResult } from "../shared/result";
import type { ConnectorIdentity } from "../shared/types";
import type { RequestContext } from "../shared/request-context";
import type { TableName } from "../../packages/canonical-model/types";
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
}

export interface SearchOptions {
  /** 1 to 100. */
  top?: number;
  cursor?: string;
  /** Kept so a caller can ask for the count; it is always returned. */
  count?: boolean;
}

export interface SearchHit {
  table: TableName;
  id: string;
  display: string;
}

export type Relationship = "topics" | "consulted" | "informed";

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
