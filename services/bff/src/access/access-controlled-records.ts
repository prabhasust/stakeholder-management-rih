// AccessControlledRecords (T048, T059; FR-002, FR-003, FR-006, FR-008 to FR-010, FR-015, FR-029, FR-035;
// contracts/access-model-port.md section 3): the only way BFF code reaches records. It wraps F-005's
// RecordsGateway.forUser. For each request it reads the access settings, works out the user's access from the token's
// groups (accessOf) and decides (decideAction) before the store is asked to change anything. A refusal writes a
// `refused` entry with the backend service identity and sends `access.denied` with `door=backend-for-frontend;...`.
//
// This file joins the parts; read them in this order:
// - access-request.ts: who is asking, the store as that user, and the request's settings read (one per forCaller);
// - record-facts.ts: the facts a decision reads, and the masking of hidden fields;
// - access-logging-steps.ts: the entries and events of a read, a change and a refusal, in the order of port section 3;
// - access-reads.ts: read, list, search, changesSince, readChangeHistory and export, each with the second check;
// - access-changes.ts: create, edit, archive, approve, and the role step for a kind with no table;
// - access-scope-change.ts: the scope change (T077, AM-07), whose entry the store's bound action writes.
import type {
  ListQuery, RecordFields, Relationship, ScopeChangeResult, SearchHit, SearchOptions, StoredRecord,
} from "../../../../connectors/record-store/port";
import type { ChangeHistoryEntry } from "../../../../connectors/record-store/mapping";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { Action, KindClass, ScopeChangeTarget } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { approveRecord, archiveRecord, associateRecord, createRecord, decideWithoutRecord, disassociateRecord, updateRecord } from "./access-changes";
import { changesSince, exportRows, listRecords, readChangeHistory, readOne, searchRecords } from "./access-reads";
import { createAccessRequest, type AccessCaller, type AccessControlledRecordsDependencies } from "./access-request";
import { changeScopeAndSensitivity } from "./access-scope-change";

export type { AccessCaller, AccessControlledRecordsDependencies } from "./access-request";
export { storeTableOf } from "./record-facts";

export interface AccessControlledRecords {
  read(table: TableName, id: string, fields?: string[]): Promise<ConnectorResult<StoredRecord>>;
  list(table: TableName, query: ListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
  /** Keyword search across the business record kinds. */
  search(keyword: string, options?: SearchOptions): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string; droppedAHit?: boolean }>>;
  changesSince(table: TableName, changeToken?: string): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>>;
  readChangeHistory(table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>>;
  exportRows(table: TableName, query: ListQuery): Promise<ConnectorResult<{ rows: StoredRecord[]; count: number }>>;
  create(table: TableName, fields: RecordFields): Promise<ConnectorResult<{ id: string; version: string }>>;
  update(table: TableName, id: string, version: string, changes: RecordFields): Promise<ConnectorResult<{ version: string }>>;
  archive(table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  /** F-016 CR-F016-02 D: puts a record on a relationship (an interaction's topic); decided as an edit, logged first. */
  associate(table: TableName, id: string, relationship: Relationship, targetId: string): Promise<ConnectorResult<Record<string, never>>>;
  /** F-016 CR-F016-02 D: takes a record off a relationship; decided and logged as `associate` is. */
  disassociate(table: TableName, id: string, relationship: Relationship, targetId: string): Promise<ConnectorResult<Record<string, never>>>;
  /** The approval decision only; the approval workflow is F-022's. */
  approve(table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  /** The role step for a kind no store table holds (job actions, run history): allowed only by the roles' rights. */
  decideWithoutRecord(action: Action, kindClass: KindClass): Promise<{ allowed: boolean }>;
  /**
   * Moves a record, its children and its links to another team scope or level (AM-07; FR-013, FR-014). Fails with
   * `bad_data` naming `scope` for a child or a link, and with `timeout` or `throttled` when the outcome is unknown.
   */
  changeScopeAndSensitivity(table: TableName, id: string, version: string, target: ScopeChangeTarget): Promise<ConnectorResult<ScopeChangeResult>>;
}

/**
 * Builds the access-controlled way to the records. `forCaller` opens one request for a verified caller; every
 * operation of that request shares its store and its latest settings read.
 */
export function createAccessControlledRecords(
  dependencies: AccessControlledRecordsDependencies,
): { forCaller(caller: AccessCaller): AccessControlledRecords } {
  return {
    forCaller(caller: AccessCaller): AccessControlledRecords {
      const request = createAccessRequest(dependencies, caller);
      return {
        read: (table, id, fields) => readOne(request, table, id, fields),
        list: (table, query) => listRecords(request, table, query),
        search: (keyword, options) => searchRecords(request, keyword, options),
        changesSince: (table, changeToken) => changesSince(request, table, changeToken),
        readChangeHistory: (table, id) => readChangeHistory(request, table, id),
        exportRows: (table, query) => exportRows(request, table, query),
        create: (table, fields) => createRecord(request, table, fields),
        update: (table, id, version, changes) => updateRecord(request, table, id, version, changes),
        archive: (table, id, version) => archiveRecord(request, table, id, version),
        associate: (table, id, relationship, targetId) => associateRecord(request, table, id, relationship, targetId),
        disassociate: (table, id, relationship, targetId) => disassociateRecord(request, table, id, relationship, targetId),
        approve: (table, id, version) => approveRecord(request, table, id, version),
        decideWithoutRecord: (action, kindClass) => decideWithoutRecord(request, action, kindClass),
        changeScopeAndSensitivity: (table, id, version, target) => changeScopeAndSensitivity(request, table, id, version, target),
      };
    },
  };
}
