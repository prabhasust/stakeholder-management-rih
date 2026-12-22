// The records mock: stands in for the Dataverse Web API slice CON-08 uses (SYS-006, FR-030, FR-033).
// Test code, never deployed to a client (SIM-MCK-18, SIM-CON-10). It answers only the routes of
// record-store-webapi.openapi.yaml, over TLS 1.2 or higher on loopback, to run-bound mock tokens only.
// What it applies and what it leaves out: see description.ts and mocks/record-store/SPEC.md.
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { resolveSeededUserId, seededUserAliasIds } from "../../data/synthetic/seeded-users";
import { getFaultBehavior } from "../shared/fault-modes";
import {
  findSeededUser, listSeededUsers, RECORDS_AI_LOG_WRITER_PERSONA_ID, RECORDS_AUDIT_PERSONA_ID, RECORDS_DIRECTORY_SYNC_PERSONA_ID,
  RECORDS_NOTIFICATION_JOB_PERSONA_ID, RECORDS_POLICY_WATCH_PERSONA_ID, RECORDS_REMINDER_CHECK_PERSONA_ID,
  RECORDS_SERVICE_PERSONA_ID, RECORDS_SERVICE_WRITER_ID, type SeededHubUser,
} from "../shared/persona";
import { aiLogWriterReply } from "./ai-suggestion-log-rule";
import { notificationJobReply } from "./notification-job-rule";
import { reminderCheckReply } from "./reminder-read";
import { policyWatchReply } from "./policy-watch-persona";
import { applyChangeSet } from "./change-set";
import { upsertInternalPerson } from "./directory-sync";
import { callerRequestIdentifier } from "../shared/request-log";
import type { MockRunManager } from "../shared/run-manager";
import type { MockSeed } from "../shared/seed-loader";
import { withSettingsAccess } from "./access-rules";
import { columnClass, isKnownEntitySet } from "./columns";
import { describeRecordStoreMock, type RecordStoreMockDescription } from "./description";
import { replyForFault } from "./faults";
import { readAuditedChangeHistory, searchOperation, readChangeHistory } from "./lookups";
import { listAccessLogEntries } from "./access-log-list";
import { hasHiddenLinks } from "./hidden-links";
import {
  associateRecords, countRecordsByScope, createAccessLogEntry, createWeeklyActivity, deleteRecord, disassociateRecords, listRecords,
  listRelated, readRecord, WEEKLY_ACTIVITY_ENTITY_SET, writeRecord, type AccessLogCaller,
} from "./operations";
import { API_BASE, type OperationContext } from "./operation-context";
import { POSITION_ACTIONS, runPositionAction } from "./position-actions";
import { accessLogChangeRefusal } from "./record-rules";
import { badRequestReply, ERROR_CODES, errorReply, forbiddenReply, notFoundReply, type Reply } from "./reply";
import { changeScopeAndSensitivity } from "./scope-change";
import { ACCESS_LOG_ENTITY_SET, RecordStore, type ColumnValues, type FailableTable } from "./store";
import { makeThrowAwayCertificate } from "./tls";

const SEED_NAME = "sys-006";
const SEARCH_PATH = "/api/search/v2.0/query";
const MAX_BODY_BYTES = 64 * 1024;
const BIND_SUFFIX = "@odata.bind";

/** The contract's address templates, so a test can check the mock serves exactly these. */
export const RECORD_STORE_MOCK_ROUTES: readonly string[] = [
  "/{entitySet}",
  "/{entitySet}({id})",
  "/{entitySet}({id})/{navigationProperty}/$ref",
  "/{entitySet}({id})/{navigationProperty}",
  "/audits",
  "/query",
  "/$batch",
  "/contacts(srih_hubuser={hubUser})",
];

const ID = "[0-9a-fA-F-]{36}";
const AUDITS_ROUTE = new RegExp(`^${API_BASE}/audits$`);
const LIST_ROUTE = new RegExp(`^${API_BASE}/([a-z_]+)$`);
const RECORD_ROUTE = new RegExp(`^${API_BASE}/([a-z_]+)\\((${ID})\\)$`);
const ASSOCIATE_ROUTE = new RegExp(`^${API_BASE}/([a-z_]+)\\((${ID})\\)/([a-z_]+)/\\$ref$`);
// F-016: the rows related to one record (an interaction's topics).
const RELATED_ROUTE = new RegExp(`^${API_BASE}/([a-z_]+)\\((${ID})\\)/([a-z_]+)$`);
const LOG_LIST_ROUTE = new RegExp(`^${API_BASE}/${ACCESS_LOG_ENTITY_SET}$`);
const LOG_ENTRY_ROUTE = new RegExp(`^${API_BASE}/${ACCESS_LOG_ENTITY_SET}\\((${ID})\\)$`);
const COUNT_ROUTE = new RegExp(`^${API_BASE}/([a-z_]+)/\\$count$`);
// F-016 CR-F016-09: the bound function that says whether a link of an interaction is hidden from the caller.
// F-021 CR-F021-13: a commitment answers the same question.
const HIDDEN_LINKS_ROUTE = new RegExp(`^${API_BASE}/(srih_interactions|srih_commitments)\\((${ID})\\)/Microsoft\\.Dynamics\\.CRM\\.srih_HasHiddenLinks\\(\\)$`);
// F-006's bound action (RS-14). A user route: the backend service identity is refused it like every other.
const SCOPE_CHANGE_ROUTE = new RegExp(`^${API_BASE}/([a-z_]+)\\((${ID})\\)/Microsoft\\.Dynamics\\.CRM\\.srih_ChangeScopeAndSensitivity$`);
// F-022's three bound actions on a position (RS-40, record-store-f022.openapi.yaml). User routes, as the scope change is.
const POSITION_ACTION_ROUTE = new RegExp(`^${API_BASE}/srih_positions\\((${ID})\\)/Microsoft\\.Dynamics\\.CRM\\.(srih_[A-Za-z]+)$`);
// F-014: a change set (a user route), and the directory sync's upsert by hub user (its only route, RS-18).
const BATCH_ROUTE = new RegExp(`^${API_BASE}/\\$batch$`);
const UPSERT_ROUTE = new RegExp(`^${API_BASE}/contacts\\(srih_hubuser=(${ID})\\)$`);

export interface RecordStoreMockOptions {
  manager: MockRunManager;
  /**
   * The mode the mock stands in for (F-006). The backend service persona's run-bound token is accepted only in
   * `simulated` mode, the default: in any other mode the real managed identity is used, never a mock token.
   */
  mode?: "simulated" | "sandbox";
  /** The `slow` fault delay. Defaults to the F-002 value, 10 seconds. */
  slowDelayMilliseconds?: number;
  /** The `Retry-After` of the `throttled` fault, in seconds. Defaults to the F-002 value, 30; a test may shorten it. */
  retryAfterSeconds?: number;
}


type Level = SeededHubUser["hubWideClearance"];

/**
 * A test's change to a seeded user's access for the rest of a run. `clearance` is either one level, applied to every
 * scope the user holds and to its hub-wide clearance (one level for every record, as before F-006), or the per-scope
 * form, which changes only the scopes it names (tasks feedback 5 item 2).
 */
export interface UserAccessChanges {
  scopes?: SeededHubUser["scopes"];
  clearance?: Level | SeededHubUser["clearance"];
  hubWideClearance?: Level;
  holdsColumnProfile?: boolean;
}

/** The user as a run's changes leave it. */
function withChanges(user: SeededHubUser, changes: UserAccessChanges | undefined): SeededHubUser {
  if (!changes) return user;
  const scopes = changes.scopes ?? user.scopes;
  const changed: SeededHubUser = { ...user, scopes, holdsColumnProfile: changes.holdsColumnProfile ?? user.holdsColumnProfile };
  if (typeof changes.clearance === "string") {
    const level = changes.clearance;
    changed.clearance = Object.fromEntries(scopes.map((scope) => [scope, level]));
    changed.hubWideClearance = level;
  } else if (changes.clearance) {
    changed.clearance = { ...user.clearance, ...changes.clearance };
  }
  if (changes.hubWideClearance) changed.hubWideClearance = changes.hubWideClearance;
  return changed;
}

export interface RecordStoreRun {
  runId: string;
  /** One mock token for each seeded user, by persona id. */
  tokens: Record<string, string>;
  /** The backend service persona's token for this run (F-006): it may append an access log entry, nothing else yet. */
  serviceToken: string;
  /** F-014: the directory sync's token for this run (RS-18). Accepted in simulated mode only. */
  directorySyncToken: string;
  /** F-014: the audit call context's token for this run (RS-19). Accepted in simulated mode only; contract tests only. */
  auditToken: string;
  /** F-021: the commitment reminder check's token for this run (RS-23). Accepted in simulated mode only. */
  reminderCheckToken: string;
  /** F-020: the AI Suggestion log writer's token for this run (RS-28). Accepted in simulated mode only. */
  aiLogWriterToken: string;
  /** F-032: the notification job's token for this run (RS-48, RS-49, RS-51). Accepted in simulated mode only. */
  notificationJobToken: string;
  /** F-045: the policy watch read's token for this run (RS-W1). Accepted in simulated mode only. */
  policyWatchToken: string;
}

export interface ListeningRecordStoreMock {
  url: string;
  /** The throw-away certificate, so a client can trust this one server and nothing else. */
  certificatePem: string;
  close(): Promise<void>;
}

export interface RecordStoreMock {
  createRun(personaId: string, simulationNow?: Date): RecordStoreRun;
  /** Test hook: change a seeded user's access for the rest of the run (a reset undoes it), to show no decision is cached. */
  changeUserAccess(runId: string, personaId: string, changes: UserAccessChanges): void;
  /** Returns the run to its seed state, as the control service's reset does. */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningRecordStoreMock>;
  describe(): RecordStoreMockDescription;
  /** The packVersion and size of the seed a run starts from. */
  seedSummary(runId: string): { packVersion: string; itemCount: number } | undefined;
  /** Test hooks: read the run's tables directly, bypassing access rules. */
  rowCount(runId: string, entitySet: string): number;
  readRow(runId: string, entitySet: string, id: string): ColumnValues | undefined;
  /** The version (`If-Match` text) of one row, for a test that sends a change to a row no door reads back (F-016 T032). */
  readVersion(runId: string, entitySet: string, id: string): string | undefined;
  /** Every row of one table, as copies (F-006: the tests read every access log entry a suite wrote). */
  readRows(runId: string, entitySet: string): ColumnValues[];
  /** Test hook (F-023 FR-004): removes one row, to show what a store without it gives. A reset puts it back. */
  removeRow(runId: string, entitySet: string, id: string): void;
  /** Test hook (F-015 TS-06): adds seed rows after the start, as the pack's rows are added. A reset removes them. */
  addSeedRows(runId: string, forms: ReadonlyArray<ColumnValues>): void;
  /**
   * Test hook (F-027 T-RF-03): changes columns of one row in place, as a change made after the report's last refresh,
   * with no door, rule or history. A reset puts it back.
   */
  changeRow(runId: string, entitySet: string, id: string, columns: ColumnValues): void;
  /** Test hook (F-033 export volume): adds rows as stored, each given its own id; a reset removes them. */
  addRows(runId: string, entitySet: string, rows: ColumnValues[], idOf: (row: ColumnValues, position: number) => string): void;
  auditActions(runId: string, id: string): string[];
  /** F-020 (RS-28e): the security events raised by refused writes to the AI Suggestion log (row id, rule id, time; no value). */
  securityEvents(runId: string): Array<{ rowId: string; ruleId: string; time: string }>;
  associationCount(runId: string, id: string, navigation: string): number;
  /** Test hook (F-006 RS-14): makes the access log or the held-move table refuse writes, until set writable again. */
  setWritable(runId: string, entitySet: FailableTable, writable: boolean): void;
  /** Test hook standing in for F-007's completeMove (RS-16): completes the held moves of one Document. */
  completeHeldMoves(runId: string, documentId: string): number;
  /**
   * Test hook (F-006 T084): appends many access log entries at once, as the service identity would one by one, so a
   * test can fill the log with tens of thousands of entries. Each row is kept under its `srih_accesslogentryid`.
   */
  appendAccessLogEntries(runId: string, rows: readonly ColumnValues[]): void;
}

interface Operation {
  name: string;
  /** `recordWrite` logs one store write inside the call: each write of a change set is logged (SIM-CON-08). */
  run: (context: OperationContext, body: ColumnValues, recordWrite: (status: number) => void) => Reply;
}

// Which operation a call is, from its method and address. Nothing else is served.
function findOperation(method: string, pathname: string): Operation | undefined {
  if (method === "POST" && BATCH_ROUTE.test(pathname)) return { name: "applyChangeSet", run: applyChangeSet };
  if (method === "PATCH" && UPSERT_ROUTE.test(pathname)) {
    // Served only to the directory sync, which `handle` routes before any user operation; a user is refused.
    return { name: "writeInternalPerson", run: () => forbiddenReply("SRIH:RS-18 Only the directory sync may use this route.") };
  }
  const audits = AUDITS_ROUTE.test(pathname);
  const list = LIST_ROUTE.exec(pathname);
  const record = RECORD_ROUTE.exec(pathname);
  const associate = ASSOCIATE_ROUTE.exec(pathname);
  const related = RELATED_ROUTE.exec(pathname);
  if (method === "POST" && pathname === SEARCH_PATH) return { name: "searchRecords", run: searchOperation };
  if (method === "GET" && audits) return { name: "readChangeHistory", run: (context) => readChangeHistory(context) };
  if (method === "GET" && list && isKnownEntitySet(list[1])) {
    return { name: "listRecords", run: (context) => listRecords(context, list[1]) };
  }
  if (record && isKnownEntitySet(record[1])) {
    const [, entitySet, id] = record;
    if (method === "GET") return { name: "readRecord", run: (context) => readRecord(context, entitySet, id.toLowerCase()) };
    if (method === "PATCH") return { name: "writeRecord", run: (context, body) => writeRecord(context, entitySet, id.toLowerCase(), body) };
    if (method === "DELETE") return { name: "deleteRecord", run: (context) => deleteRecord(context, entitySet, id.toLowerCase()) };
  }
  if (method === "POST" && associate && isKnownEntitySet(associate[1])) {
    const [, entitySet, id, navigation] = associate;
    return { name: "associateRecords", run: (context, body) => associateRecords(context, entitySet, id.toLowerCase(), navigation, body) };
  }
  if (method === "DELETE" && associate && isKnownEntitySet(associate[1])) {
    const [, entitySet, id, navigation] = associate;
    return { name: "disassociateRecords", run: (context) => disassociateRecords(context, entitySet, id.toLowerCase(), navigation, context.query.get("$id")) };
  }
  if (method === "GET" && related && isKnownEntitySet(related[1])) {
    const [, entitySet, id, navigation] = related;
    return { name: "listRelated", run: (context) => listRelated(context, entitySet, id.toLowerCase(), navigation) };
  }
  const hiddenLinks = HIDDEN_LINKS_ROUTE.exec(pathname);
  if (method === "GET" && hiddenLinks) {
    return { name: "hasHiddenLinks", run: (context) => hasHiddenLinks(context, hiddenLinks[1], hiddenLinks[2].toLowerCase()) };
  }
  const scopeChange = SCOPE_CHANGE_ROUTE.exec(pathname);
  if (method === "POST" && scopeChange && isKnownEntitySet(scopeChange[1])) {
    const [, entitySet, id] = scopeChange;
    return { name: "changeScopeAndSensitivity", run: (context, body) => changeScopeAndSensitivity(context, entitySet, id.toLowerCase(), body) };
  }
  const positionAction = POSITION_ACTION_ROUTE.exec(pathname);
  const actionName = POSITION_ACTIONS.find((name) => name === positionAction?.[2]);
  if (method === "POST" && positionAction && actionName) {
    return { name: actionName, run: (context, body) => runPositionAction(context, actionName, positionAction[1].toLowerCase(), body) };
  }
  return undefined;
}

interface AccessLogOperation {
  name: string;
  run: (caller: AccessLogCaller, body: ColumnValues, query: URLSearchParams) => Reply;
}

// F-006's routes for the backend service identity (record-store-access.openapi.yaml): the access log, where change
// and delete exist only to be refused, and the count-only read (RS-17).
function findAccessLogOperation(method: string, pathname: string): AccessLogOperation | undefined {
  const count = COUNT_ROUTE.exec(pathname);
  if (method === "GET" && count && isKnownEntitySet(count[1])) {
    return { name: "countRecordsByScope", run: (caller, _body, query) => countRecordsByScope(caller, count[1], query.get("$filter")) };
  }
  if (LOG_LIST_ROUTE.test(pathname)) {
    if (method === "POST") return { name: "createAccessLogEntry", run: createAccessLogEntry };
    if (method === "GET") return { name: "listAccessLogEntries", run: (caller, _body, query) => listAccessLogEntries(caller, query) };
  }
  if (LOG_ENTRY_ROUTE.test(pathname) && (method === "PATCH" || method === "DELETE")) {
    return { name: method === "PATCH" ? "changeAccessLogEntry" : "deleteAccessLogEntry", run: () => accessLogChangeRefusal() };
  }
  return undefined;
}

function sendReply(response: ServerResponse, reply: Reply): void {
  response.statusCode = reply.status;
  response.setHeader("OData-Version", "4.0");
  for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value);
  if (reply.body === undefined) {
    response.end();
    return;
  }
  // A count is plain text, as the real `$count` reply is.
  if (reply.headers?.["content-type"] === "text/plain") {
    response.end(String(reply.body));
    return;
  }
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify(reply.body));
}

function readBody(request: IncomingMessage): Promise<ColumnValues> {
  return new Promise((resolve, reject) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received > MAX_BODY_BYTES) {
        reject(new Error("Input limit exceeded"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      if (text === "") return resolve({});
      try {
        const parsed: unknown = JSON.parse(text);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("not an object");
        resolve(parsed as ColumnValues);
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    request.on("error", reject);
  });
}

// The data class of a received field, so the log shows which classes reached the mock and never a value.
function dataClassOfField(entitySet: string | undefined, field: string): string {
  const column = field.endsWith(BIND_SUFFIX) ? `_${field.slice(0, -BIND_SUFFIX.length).replace(/_account$/, "")}_value` : field;
  return (entitySet ? columnClass(entitySet, column) : undefined) ?? "general";
}

// The change history names the hub user row, the same id the seed uses for the user. An alias resolves to its hub
// user; a persona that is not a seeded user (the mock and service personas) keeps its own id.
function hubUserIdOf(personaId: string): string {
  return resolveSeededUserId(personaId) ?? personaId;
}

function bearerToken(request: IncomingMessage): string | undefined {
  const authorization = request.headers.authorization;
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
}

export function createRecordStoreMock(options: RecordStoreMockOptions): RecordStoreMock {
  const { manager } = options;
  const mode = options.mode ?? "simulated";
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new RecordStore(seed, simulationNow));
  const userChanges = new Map<string, UserAccessChanges>();
  const storeOf = (runId: string): RecordStore | undefined => manager.getBackendState<RecordStore>(runId);

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const logOperation = findAccessLogOperation(request.method ?? "", url.pathname);
    const operation = logOperation ? undefined : findOperation(request.method ?? "", url.pathname);
    if (!logOperation && !operation) return sendReply(response, notFoundReply());

    // 1. Only a token this manager issued for a run of this seed is accepted; a real token is not (SIM-M365-04).
    // The backend service persona's token is accepted in simulated mode only (F-006, T-LOG-11).
    const token = bearerToken(request);
    const found = token?.startsWith("MOCK-TOKEN-") ? manager.findRunByCredential(token) : undefined;
    const isServiceIdentity = found?.personaId === RECORDS_SERVICE_PERSONA_ID && mode === "simulated";
    // F-014: the directory sync (RS-18) and the audit call context (RS-19), each accepted in simulated mode only.
    const isDirectorySync = found?.personaId === RECORDS_DIRECTORY_SYNC_PERSONA_ID && mode === "simulated";
    const isAuditIdentity = found?.personaId === RECORDS_AUDIT_PERSONA_ID && mode === "simulated";
    // F-021 (RS-23): the background service's reminder check, accepted in simulated mode only.
    const isReminderCheck = found?.personaId === RECORDS_REMINDER_CHECK_PERSONA_ID && mode === "simulated";
    // F-020 (RS-28): the AI Suggestion log writer, accepted in simulated mode only.
    const isAiLogWriter = found?.personaId === RECORDS_AI_LOG_WRITER_PERSONA_ID && mode === "simulated";
    // F-032 (RS-48, RS-49, RS-51): the background service's notification job, accepted in simulated mode only.
    const isNotificationJob = found?.personaId === RECORDS_NOTIFICATION_JOB_PERSONA_ID && mode === "simulated";
    // F-045 (RS-W1): the policy watch read, accepted in simulated mode only.
    const isPolicyWatch = found?.personaId === RECORDS_POLICY_WATCH_PERSONA_ID && mode === "simulated";
    const seededUser = found && found.run.seedName === SEED_NAME ? findSeededUser(found.personaId) : undefined;
    // A test may have changed this user's access in this run; it is read on every call, so no decision is cached.
    // Changes are keyed by hub user id, so a change made through an alias applies whichever id the user calls with.
    // The user's access is first worked out from their groups and the seeded settings (RS-09, RS-10 as changed).
    const user = seededUser && found
      ? withChanges(withSettingsAccess(seededUser), userChanges.get(`${found.run.runId}:${seededUser.personaId}`))
      : undefined;
    const store = found ? storeOf(found.run.runId) : undefined;
    if (!found || !store || (!user && !isServiceIdentity && !isDirectorySync && !isAuditIdentity && !isReminderCheck && !isAiLogWriter && !isNotificationJob && !isPolicyWatch)) {
      return sendReply(response, errorReply(401, ERROR_CODES.unauthorised, "The access token is missing or not accepted."));
    }
    const { run } = found;
    const operationName = logOperation?.name ?? operation?.name ?? "";

    // 2. The body, then the log entry: names and classes of what arrived, never a value or a record id.
    let body: ColumnValues = {};
    let bodyProblem: string | undefined;
    try {
      body = request.method === "GET" || request.method === "DELETE" ? {} : await readBody(request);
    } catch (error) {
      bodyProblem = (error as Error).message;
    }
    const entitySet = LIST_ROUTE.exec(url.pathname)?.[1] ?? RECORD_ROUTE.exec(url.pathname)?.[1] ?? ASSOCIATE_ROUTE.exec(url.pathname)?.[1]
      ?? RELATED_ROUTE.exec(url.pathname)?.[1] ?? SCOPE_CHANGE_ROUTE.exec(url.pathname)?.[1];
    const receivedFields = [...Object.keys(body), ...url.searchParams.keys()];
    const finish = (reply: Reply): void => {
      manager.recordRequest(run.runId, {
        requestIdentifier: callerRequestIdentifier(request.headers),
        fieldNames: receivedFields,
        dataClasses: [...new Set(Object.keys(body).map((field) => dataClassOfField(entitySet, field)))],
        outcome: `${operationName}:${reply.status}`,
        // F-045 CR-F045-07: the caller's persona, so a test can list every call one identity made.
        persona: found.personaId,
      });
      sendReply(response, reply);
    };
    if (bodyProblem) return finish(badRequestReply("The request body is not valid."));

    // 3. The fault mode set on the run: down and throttled answer at once, slow waits first.
    const slowDelay = options.slowDelayMilliseconds ?? getFaultBehavior("slow").delayMilliseconds;
    const faultReply = await replyForFault(run.faultMode, slowDelay, options.retryAfterSeconds);
    if (faultReply) return finish(faultReply);
    // A caller that gave up during a slow reply has left; the mock applies nothing for it. The real service may
    // still apply such a change, which is why repeating a timed-out save is safe only because a repeat is one call.
    if (request.socket.destroyed) return;

    const origin = `https://${request.headers.host ?? "127.0.0.1"}`;
    // 4. F-014: the directory sync may use its upsert and nothing else (RS-18); the audit identity may read a change
    // history with its values and nothing else (RS-19). Every other route is refused to them with nothing changed.
    const upsertHubUser = request.method === "PATCH" ? UPSERT_ROUTE.exec(url.pathname)?.[1]?.toLowerCase() : undefined;
    if (isDirectorySync) {
      return finish(upsertHubUser
        ? upsertInternalPerson(store, upsertHubUser, request.headers, body, origin)
        : forbiddenReply("SRIH:RS-18 The directory sync may only upsert an internal person."));
    }
    if (isAuditIdentity) {
      return finish(operation?.name === "readChangeHistory"
        ? readAuditedChangeHistory(store, url.searchParams, origin, run.faultMode)
        : forbiddenReply("SRIH:RS-19 The audit identity may only read a change history."));
    }

    // F-020 (RS-28): the log writer creates log rows and sets each row's outcome once; every other call is refused to it.
    if (isAiLogWriter) {
      return finish(aiLogWriterReply({
        store, faultMode: run.faultMode, headers: request.headers, method: request.method ?? "", pathname: url.pathname, body,
        onWrite: (status) => {
          manager.recordRequest(run.runId, {
            requestIdentifier: callerRequestIdentifier(request.headers), fieldNames: [], dataClasses: [], outcome: `aiLogWriter:write:${status}`,
          });
        },
      }));
    }

    // F-032 (RS-47 to RS-49, RS-51): the notification job reads the listed columns, claims a row and raises a reminder, and
    // does nothing else; every other route, table and column is refused to it with nothing changed.
    if (isNotificationJob) {
      const recordRoute = RECORD_ROUTE.exec(url.pathname);
      return finish(operation
        ? notificationJobReply({
          store, operationName: operation.name, entitySet, id: undefined, recordId: recordRoute?.[2]?.toLowerCase(), method: request.method ?? "",
          body, query: url.searchParams, rawQuery: url.search.replace(/^\?/, ""), pathname: url.pathname, origin, headers: request.headers,
          faultMode: run.faultMode,
        })
        : forbiddenReply("SRIH:RS-48 The notification job may not use this route."));
    }

    // F-045 (RS-W1): the policy watch read reads and writes watch items and its read position, and nothing else.
    if (isPolicyWatch) {
      return finish(policyWatchReply({
        store, method: request.method ?? "", pathname: url.pathname, query: url.searchParams,
        headers: request.headers, body, origin, faultMode: run.faultMode,
      }));
    }

    // F-021 (RS-23): the reminder check reads the listed commitment facts and nothing else; a write, a log route or any other
    // read is refused to it with nothing changed.
    if (isReminderCheck) {
      const related = request.method === "GET" ? RELATED_ROUTE.exec(url.pathname) : null;
      return finish(request.method === "GET" && operation
        ? reminderCheckReply({
          store, operationName: operation.name, entitySet, id: related?.[2]?.toLowerCase(), navigation: related?.[3], query: url.searchParams,
          rawQuery: url.search.replace(/^\?/, ""), pathname: url.pathname, origin, headers: request.headers, faultMode: run.faultMode,
        })
        : forbiddenReply("SRIH:RS-23 The reminder check may only read."));
    }

    // 4a. An access log route, judged by RS-15 for the service identity or the user.
    if (logOperation) {
      const caller: AccessLogCaller = {
        store, isServiceIdentity, writerId: isServiceIdentity ? RECORDS_SERVICE_WRITER_ID : "", origin, groupIds: user?.groupIds,
      };
      return finish(logOperation.run(caller, body, url.searchParams));
    }
    // F-034 RS-35: no user token touches usage marks, whatever the route or method.
    if (user && entitySet === WEEKLY_ACTIVITY_ENTITY_SET) {
      return finish(forbiddenReply("SRIH:RS-35:srih_mark Usage marks are written and counted by the backend service only."));
    }
    // F-034 RS-35: the one record write the service identity makes is the create of a usage mark.
    const markId = isServiceIdentity && operation?.name === "writeRecord" && entitySet === WEEKLY_ACTIVITY_ENTITY_SET
      ? RECORD_ROUTE.exec(url.pathname)?.[2]?.toLowerCase() : undefined;
    if (markId !== undefined) {
      const caller: AccessLogCaller = { store, isServiceIdentity, writerId: RECORDS_SERVICE_WRITER_ID, origin };
      return finish(createWeeklyActivity(caller, markId, body, request.headers));
    }
    // The service identity reads no record (constitution 1.2.0 P6): every user route refuses it.
    if (!user || !operation) {
      return finish(forbiddenReply("The backend service identity may not use this route."));
    }

    // 4b. The operation, judged for the caller's seeded user (RS-09, RS-10).
    return finish(operation.run({
      store,
      user,
      userId: hubUserIdOf(user.personaId),
      origin,
      pathname: url.pathname,
      rawQuery: url.search.replace(/^\?/, ""),
      query: url.searchParams,
      headers: request.headers,
      faultMode: run.faultMode,
    }, body, (status) => {
      manager.recordRequest(run.runId, {
        requestIdentifier: callerRequestIdentifier(request.headers), fieldNames: [], dataClasses: [], outcome: `${operationName}:write:${status}`,
        persona: found.personaId,
      });
    }));
  }

  return {
    createRun(personaId, simulationNow = new Date()) {
      const run = manager.create(personaId, SEED_NAME, simulationNow);
      const tokens: Record<string, string> = {};
      // One token per seeded user by hub user id, and one per alias by alias id; each credential remembers the id
      // it was issued for, so a test that names SEED-USER-00n keeps working (T031 (b)).
      for (const id of [...listSeededUsers().map((user) => user.personaId), ...seededUserAliasIds()]) {
        const issued = manager.issueCredential(run.runId, id);
        if (issued) tokens[id] = issued.credential;
      }
      const serviceToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_SERVICE_PERSONA_ID)?.credential ?? "";
      const directorySyncToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_DIRECTORY_SYNC_PERSONA_ID)?.credential ?? "";
      const auditToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_AUDIT_PERSONA_ID)?.credential ?? "";
      const reminderCheckToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_REMINDER_CHECK_PERSONA_ID)?.credential ?? "";
      const aiLogWriterToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_AI_LOG_WRITER_PERSONA_ID)?.credential ?? "";
      const notificationJobToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_NOTIFICATION_JOB_PERSONA_ID)?.credential ?? "";
      const policyWatchToken = manager.issueFixedPersonaCredential(run.runId, RECORDS_POLICY_WATCH_PERSONA_ID)?.credential ?? "";
      return { runId: run.runId, tokens, serviceToken, directorySyncToken, auditToken, reminderCheckToken, aiLogWriterToken, notificationJobToken, policyWatchToken };
    },
    changeUserAccess(runId, personaId, changes) {
      userChanges.set(`${runId}:${hubUserIdOf(personaId)}`, changes);
    },
    resetRun(runId) {
      for (const key of [...userChanges.keys()]) if (key.startsWith(`${runId}:`)) userChanges.delete(key);
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    async listen(port) {
      const { keyPem, certificatePem } = makeThrowAwayCertificate();
      const server: Server = createServer({ key: keyPem, cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
        void handle(request, response).catch(() => {
          sendReply(response, errorReply(500, ERROR_CODES.unavailable, "The records mock failed."));
        });
      });
      // A client that offers only an old TLS version fails the handshake; that is the refusal, not an error to report.
      server.on("tlsClientError", () => undefined);
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      const { port: boundPort } = server.address() as AddressInfo;
      return {
        url: `https://127.0.0.1:${boundPort}`,
        certificatePem,
        close: () => new Promise<void>((resolve) => {
          server.closeAllConnections();
          server.close(() => resolve());
        }),
      };
    },
    describe: describeRecordStoreMock,
    seedSummary(runId) {
      const seed = manager.getRun(runId)?.seed;
      return seed ? { packVersion: seed.packVersion ?? "", itemCount: seed.records?.length ?? 0 } : undefined;
    },
    rowCount: (runId, entitySet) => storeOf(runId)?.rowCount(entitySet) ?? 0,
    readRow: (runId, entitySet, id) => {
      const row = storeOf(runId)?.find(entitySet, id);
      return row ? { ...row.columns } : undefined;
    },
    readVersion: (runId, entitySet, id) => {
      const row = storeOf(runId)?.find(entitySet, id);
      return row ? `W/"${row.version}"` : undefined;
    },
    readRows: (runId, entitySet) => (storeOf(runId)?.rowsOf(entitySet) ?? []).map((row) => ({ ...row.columns })),
    removeRow: (runId, entitySet, id) => storeOf(runId)?.removeForTest(entitySet, id),
    addSeedRows: (runId, forms) => storeOf(runId)?.addSeedRecordsForTest(forms.map((mockSeedForm) => ({ mockSeedForm }))),
    changeRow: (runId, entitySet, id, columns) => {
      const row = storeOf(runId)?.find(entitySet, id);
      if (!row) throw new Error(`The records run holds no ${entitySet} row ${id}.`);
      Object.assign(row.columns, columns);
    },
    securityEvents: (runId) => [...(storeOf(runId)?.securityEvents() ?? [])],
    addRows(runId, entitySet, rows, idOf) {
      const store = storeOf(runId);
      rows.forEach((row, position) => { store?.insert(entitySet, idOf(row, position), row, "test-hook"); });
    },
    auditActions: (runId, id) => storeOf(runId)?.auditActionsOf(id) ?? [],
    associationCount: (runId, id, navigation) => storeOf(runId)?.associationCount(id, navigation) ?? 0,
    setWritable: (runId, entitySet, writable) => storeOf(runId)?.setWritable(entitySet, writable),
    completeHeldMoves: (runId, documentId) => storeOf(runId)?.completeHeldMoves(documentId) ?? 0,
    appendAccessLogEntries(runId, rows) {
      const store = storeOf(runId);
      for (const row of rows) store?.appendAccessLogEntry(String(row.srih_accesslogentryid), row, RECORDS_SERVICE_WRITER_ID);
    },
  };
}
