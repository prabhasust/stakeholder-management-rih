// The access test world (T040, T041, T048): a real AccessControlledRecords over F-005's real records gateway, with an
// in-memory record store underneath. The store holds the seeded access settings (sys-006, the pack's own seven rows)
// and whatever records a test puts in; it counts the calls that would change a record, so a test can show a refusal
// changed nothing. The access log and the events are captured as written. Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServiceCallContext, isServiceCallContext, type CallContext, type RecordFields, type RecordStorePort, type StoredRecord } from "../../connectors/record-store/port";
import { createSuccessResult, createFailureResult } from "../../connectors/shared/result";
import { accessSettingRows, readSeededAccessSettings } from "../../data/synthetic/access-settings-seed";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { MockSeed } from "../../data/synthetic/seed-access";
import type { TableName } from "../../packages/canonical-model/types";
import { createAccessControlledRecords, type AccessCaller, type AccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import type { SupportAccessDependency } from "../../services/bff/src/directory-access/support-access";

const SETTING_ROWS = accessSettingRows(readSeededAccessSettings(JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as MockSeed));

/** The caller a seeded user would be after sign-in: their hub user id and their groups, as the verified token gives them. */
export function accessCallerFor(user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">, requestId = "req-access-world"): AccessCaller {
  return {
    objectId: user.hubUserId,
    tokenGroups: user.groupIds,
    requestId,
    signedInUser: { reference: user.hubUserId, token: `test-only-token-${user.hubUserId}` },
  };
}

/** The change point an empty change feed returns. */
const FIRST_CHANGE_POINT = "0";

/** One record table in memory. Only what the access tests need: put, read by id, list by id, change, archive. */
class InMemoryRecordStore {
  private readonly records = new Map<string, { table: TableName; fields: RecordFields }>();
  private writes = 0;
  /** When set, the setting table cannot be read (the settings are then unusable). */
  settingsUnavailable = false;
  /** When set, an update or a create fails as the store being unavailable, after the decision allowed it. */
  writesFail = false;
  /**
   * When set, search finds every record whose subject holds the keyword, as the store does (T118). Off by default so
   * the suites written before search was logged keep the empty search they were written against.
   */
  searchFindsSubjects = false;
  /**
   * The search total also counts this many matches on later pages, as a store whose total covers more than one page
   * does; the page itself holds only its own hits (FR-029, pr review "Worth fixing" 1).
   */
  searchMatchesOnLaterPages = 0;
  /** When set, the search page says more pages follow, with this cursor (pr feedback 2, decision 14). */
  searchNextCursor: string | undefined = undefined;
  /**
   * F-009 (T040): when set, the change feed returns every record of the table as changed, so a test can show the
   * second check drops what the user may not see. Off by default: the earlier suites keep their empty feed.
   */
  changeFeedReturnsAll = false;

  put(table: TableName, fields: RecordFields): string {
    const id = randomUUID();
    this.records.set(id, { table, fields: { ...fields } });
    return id;
  }

  /** Calls that read a record (not the settings): read by id and list. */
  private recordCalls = 0;

  /** Calls that would have changed a record: create, update and archive. */
  writeCalls(): number {
    return this.writes;
  }

  /** Calls that read a record: a refusal decided before the store was asked leaves this at 0. */
  readCalls(): number {
    return this.recordCalls;
  }

  private stored(id: string, fields: RecordFields): StoredRecord {
    return { ...fields, id, version: "1" };
  }

  port(): RecordStorePort {
    const ok = createSuccessResult;
    const missing = (operation: string) => createFailureResult({ operation, category: "not_found", durationMilliseconds: 0, retryCount: 0 });
    return {
      health: async () => ok({ operation: "health", value: { status: "ok" as const, mode: "simulated" } }),
      capabilities: () => ok({ operation: "capabilities", value: [] }),
      createRecord: async (_context: CallContext, table, fields) => {
        this.writes += 1;
        if (this.writesFail) return createFailureResult({ operation: "createRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
        return ok({ operation: "createRecord", value: { id: this.put(table, fields), version: "1" } });
      },
      readRecord: async (_context, table, id) => {
        this.recordCalls += 1;
        const found = this.records.get(id);
        return found && found.table === table ? ok({ operation: "readRecord", value: this.stored(id, found.fields) }) : missing("readRecord");
      },
      listRecords: async (_context, table, query) => {
        // The settings reader lists the whole setting table; a test's own setting record is asked for by id.
        if (table === "setting" && query.where?.id === undefined) {
          // Reading the settings is not a record call a test counts.
          if (this.settingsUnavailable) return createFailureResult({ operation: "listRecords", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
          return ok({ operation: "listRecords", value: { records: SETTING_ROWS.map((row, index) => ({ id: `setting-${index}`, version: "1", key: row.key, value: row.value })) } });
        }
        this.recordCalls += 1;
        const records = [...this.records.entries()]
          .filter(([id, record]) => record.table === table && (query.where?.id === undefined || query.where.id === id))
          .map(([id, record]) => this.stored(id, record.fields));
        return ok({ operation: "listRecords", value: { records } });
      },
      updateRecord: async (_context, _table, id, version) => {
        this.writes += 1;
        if (this.writesFail) return createFailureResult({ operation: "updateRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
        return this.records.has(id) ? ok({ operation: "updateRecord", value: { version: String(Number(version) + 1) } }) : missing("updateRecord");
      },
      archiveRecord: async (_context, _table, id, version) => {
        this.writes += 1;
        return this.records.has(id) ? ok({ operation: "archiveRecord", value: { version: String(Number(version) + 1) } }) : missing("archiveRecord");
      },
      associate: async () => ok({ operation: "associate", value: {} }),
      searchRecords: async (_context, keyword) => {
        if (!this.searchFindsSubjects) return ok({ operation: "searchRecords", value: { hits: [], count: 0 } });
        const hits = [...this.records.entries()]
          .filter(([, record]) => String(record.fields.subject ?? "").includes(keyword))
          .map(([id, record]) => ({ table: record.table, id, display: String(record.fields.subject) }));
        const nextCursor = this.searchNextCursor === undefined ? {} : { nextCursor: this.searchNextCursor };
        return ok({ operation: "searchRecords", value: { hits, count: hits.length + this.searchMatchesOnLaterPages, ...nextCursor } });
      },
      listChangesSince: async (_context, table) => {
        const changed = this.changeFeedReturnsAll
          ? [...this.records.entries()].filter(([, record]) => record.table === table).map(([id, record]) => this.stored(id, record.fields))
          : [];
        return ok({ operation: "listChangesSince", value: { changed, nextChangeToken: FIRST_CHANGE_POINT } });
      },
      readChangeHistory: async () => ok({ operation: "readChangeHistory", value: [] }),
    };
  }
}

/** The entries the access log was asked to write, as stored (actingUser from the caller, never from the request). */
export interface CapturedEntry {
  id: string;
  actingUser: string;
  action: string;
  outcome: string;
  receipt?: string;
  recordTable?: string;
  recordIds?: string;
  recordCount?: number;
  requestId?: string;
  detail?: string;
  writer: "service";
}

export class AccessWorld {
  readonly store = new InMemoryRecordStore();
  /**
   * `acceptsAtMost`: when set, the log takes this many entries in all and cannot be written after that, so a test can
   * make only a later write of a request fail (pr review "Worth fixing" 2).
   */
  readonly log = { entries: [] as CapturedEntry[], unavailable: false, acceptsAtMost: undefined as number | undefined };
  readonly events: AccessEventFacts[] = [];
  /** The payload-free diagnostic lines written (`access.mismatch` and the rest). */
  readonly diagnostics: string[] = [];

  /** The payload-free diagnostic names the access log wrote (`queue_full`). */
  readonly logDiagnostics: string[] = [];

  /** One log for the world, as the BFF has one: entries it holds (AM-14) outlive the request that held them. */
  readonly accessLog = createAccessLog({
    store: {
      appendAccessLogEntry: async (context, entry) => {
        const isFull = this.log.acceptsAtMost !== undefined && this.log.entries.length >= this.log.acceptsAtMost;
        if (this.log.unavailable || isFull) return createFailureResult({ operation: "appendAccessLogEntry", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
        // Only the service identity writes the log; a signed-in context here would be a defect (AM-13).
        if (!isServiceCallContext(context)) throw new Error("the access log was written without the service identity");
        this.log.entries.push({ ...(entry as unknown as Omit<CapturedEntry, "writer">), writer: "service" });
        return createSuccessResult({ operation: "appendAccessLogEntry", value: { id: entry.id } });
      },
    },
    serviceContext: () => createServiceCallContext("srih-bff", "test-only-service-token", { requestIdentifier: "req-access-world" }),
    newId: randomUUID,
    diagnostic: (name) => this.logDiagnostics.push(name),
  });

  /** F-009 (T052): the support access step the records path takes; absent, F-006's decision is unchanged. */
  supportAccess: SupportAccessDependency | undefined = undefined;

  recordsFor(caller: AccessCaller): AccessControlledRecords {
    return createAccessControlledRecords({
      supportAccess: this.supportAccess,
      gateway: createRecordsGateway(this.store.port()),
      settingsReader: createAccessSettingsReader(),
      accessLog: this.accessLog,
      sendEvents: async (facts) => {
        this.events.push(facts);
      },
      diagnostics: createAccessDiagnostics((line) => this.diagnostics.push(line)),
    }).forCaller(caller);
  }
}
