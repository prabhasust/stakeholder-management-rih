// The record store port: the interface hub code calls (FR-002, FR-003, FR-004; contracts/record-store-port.md).
// There is no delete and no restore. Every operation takes one record and returns a ConnectorResult.
import type { ConnectorResult } from "../shared/result";
import type { ConnectorIdentity } from "../shared/types";
import type { RequestContext } from "../shared/request-context";
import type { AccessLogEntryRow, Scope, Sensitivity, TableName } from "../../packages/canonical-model/types";
import type { ChangeHistoryEntry } from "./mapping";
import { AUDIT_MARK } from "./audit-call-mark";

export type { AuditedChangeHistoryEntry, ChangedValue, ChangeHistoryEntry } from "./mapping";
// F-045 CR-F045-02: the policy watch read's call context and its three-operation port.
export {
  createPolicyWatchCallContext, isPolicyWatchCallContext, POLICY_WATCH_OPERATIONS, type PolicyWatchCallContext, type PolicyWatchStorePort,
  type StoredReadPosition, type StoredWatchItemKey, type WatchItemWrite,
} from "./policy-watch-store";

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
 * The BFF's backend service identity calling (F-006 constitution 1.2.0 P6). It is used for exactly three operations:
 * appending an access log entry, counting records (by scope and sensitivity, or by a CountQuery, F-034 CR-04), and
 * creating a usage mark (F-034 CR-04, create only). It never reads record content and never changes or deletes a row.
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

// ----- F-014 CR-F014-01: the directory sync's context (RS-18) and the audit call context (RS-19) -----

const DIRECTORY_SYNC_MARK: unique symbol = Symbol("record-store-directory-sync-call");

/**
 * The directory sync calling (ADR-F014-03): its one operation is writeInternalPerson. Like ServiceCallContext it has
 * a private mark, so neither a user's context nor the service's can be passed where this is asked for.
 */
export interface DirectorySyncCallContext {
  readonly [DIRECTORY_SYNC_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The directory sync identity's own token (a run-bound mock token in simulated mode). Never logged. */
  directorySyncToken: string;
  requestContext: RequestContext;
}

export function createDirectorySyncCallContext(reference: string, directorySyncToken: string, requestContext: RequestContext): DirectorySyncCallContext {
  return { [DIRECTORY_SYNC_MARK]: true, identity: { kind: "service", reference }, directorySyncToken, requestContext };
}

/** Whether a context was made by createDirectorySyncCallContext (a cast is not). */
export function isDirectorySyncCallContext(context: unknown): context is DirectorySyncCallContext {
  return typeof context === "object" && context !== null && (context as DirectorySyncCallContext)[DIRECTORY_SYNC_MARK] === true
    && (context as DirectorySyncCallContext).identity?.kind === "service";
}

// ----- F-021 CR-F021-06 / RS-23: the commitment reminder check's context -----

const REMINDER_CHECK_MARK: unique symbol = Symbol("record-store-reminder-check-call");

/**
 * The background service's reminder check calling (DEC-F021-01, option A narrowed; RS-23): read only, in two steps. Like the
 * directory sync's context it has a private mark, so neither a user's context nor another service's can be passed where
 * this is asked for, and the four reminder reads below refuse anything else before a request is built.
 */
export interface ReminderCheckCallContext {
  readonly [REMINDER_CHECK_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The reminder check identity's own token (a run-bound mock token in simulated mode). Never logged. */
  reminderCheckToken: string;
  requestContext: RequestContext;
}

export function createReminderCheckCallContext(reference: string, reminderCheckToken: string, requestContext: RequestContext): ReminderCheckCallContext {
  return { [REMINDER_CHECK_MARK]: true, identity: { kind: "service", reference }, reminderCheckToken, requestContext };
}

/** Whether a context was made by createReminderCheckCallContext (a cast is not). */
export function isReminderCheckCallContext(context: unknown): context is ReminderCheckCallContext {
  return typeof context === "object" && context !== null && (context as ReminderCheckCallContext)[REMINDER_CHECK_MARK] === true
    && (context as ReminderCheckCallContext).identity?.kind === "service";
}

// ----- F-020 CR-F020-01 / RS-28: the AI Suggestion log writer's context (DEC-F020-02, ADR-F020-05) -----

const AI_LOG_WRITER_MARK: unique symbol = Symbol("record-store-ai-log-writer-call");

/**
 * The `ai-suggestion-log-writer` calling. It writes rows of the AI Suggestion log and nothing else: a user's token never
 * writes that log, and this identity reads no record (RS-28a to RS-28d). Like the other service contexts it has a private
 * mark, so a user's context cannot be passed where this is asked for.
 */
export interface AiLogWriterCallContext {
  readonly [AI_LOG_WRITER_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The writer identity's own token (a run-bound mock token in simulated mode). Never logged. */
  aiLogWriterToken: string;
  requestContext: RequestContext;
}

export function createAiLogWriterCallContext(reference: string, aiLogWriterToken: string, requestContext: RequestContext): AiLogWriterCallContext {
  return { [AI_LOG_WRITER_MARK]: true, identity: { kind: "service", reference }, aiLogWriterToken, requestContext };
}

/** Whether a context was made by createAiLogWriterCallContext (a cast is not). */
export function isAiLogWriterCallContext(context: unknown): context is AiLogWriterCallContext {
  return typeof context === "object" && context !== null && (context as AiLogWriterCallContext)[AI_LOG_WRITER_MARK] === true
    && (context as AiLogWriterCallContext).identity?.kind === "service";
}

/** One row of the AI Suggestion log as the writer creates it: no outcome, and no scope or level (the store copies the item's). */
export interface NewAiSuggestionRow {
  /** Made by the caller from the item, the request and the row's place, so a retried write never doubles a row. */
  id: string;
  targetRecord: string;
  field: string;
  suggestedValue: string;
  sources: string;
  time: string;
  user: string;
  /** F-015 (DEC-F015-COORD-02): set only on a role suggestion, whose target is `interaction:<id>` and whose field is `roles`. */
  suggestedPerson?: string;
  /**
   * F-030 (CR-F030-04, ADR-F030-04): set at create only on a briefing row (`person:`, `organisation:` or `issue:` target, field
   * `briefing-pack.body`), which is written once and never updated. Left out, the row has no outcome yet.
   */
  action?: "accepted" | "edited" | "rejected";
}

/**
 * What the writer sets on one row when the item is closed (RS-28b): its outcome, once. `targetRecord` moves the row to the
 * record the same confirm made, and `emptied` clears the value and the sources; the store allows that only with `rejected`.
 */
export interface AiSuggestionOutcome {
  id: string;
  action: "accepted" | "edited" | "rejected";
  targetRecord?: string;
  emptied?: boolean;
  /** F-015: who decided a role suggestion and when. The hub sets both; the store accepts them only on a role suggestion. */
  user?: string;
  time?: string;
}

/** The writer's operations of CON-08. The rows of one call are written together, all or none. */
export interface AiLogWriterPort {
  createAiSuggestionRows(context: AiLogWriterCallContext, rows: NewAiSuggestionRow[]): Promise<ConnectorResult<{ written: number }>>;
  /** The outcome set of a confirm, and the dismissal set of a dismiss (at most 52 rows). */
  setAiSuggestionOutcomes(context: AiLogWriterCallContext, outcomes: AiSuggestionOutcome[]): Promise<ConnectorResult<{ written: number }>>;
}

// ----- F-032 CR-F032-01 / RS-47 to RS-49, RS-51: the notification job's context -----

const NOTIFICATION_JOB_MARK: unique symbol = Symbol("record-store-notification-job-call");

/**
 * The background service's notification job calling. It reads the rows it works on (only the columns RS-48 lists), claims a
 * row with the row's version (RS-49), raises commitment reminders (RS-47) and reads Teams choices (RS-51). A private mark
 * keeps a user's context, and any other service's, from being passed where this is asked for.
 */
export interface NotificationJobCallContext {
  readonly [NOTIFICATION_JOB_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The job identity's own token (a run-bound mock token in simulated mode). Never logged. */
  notificationJobToken: string;
  requestContext: RequestContext;
}

export function createNotificationJobCallContext(reference: string, notificationJobToken: string, requestContext: RequestContext): NotificationJobCallContext {
  return { [NOTIFICATION_JOB_MARK]: true, identity: { kind: "service", reference }, notificationJobToken, requestContext };
}

/** Whether a context was made by createNotificationJobCallContext (a cast is not). */
export function isNotificationJobCallContext(context: unknown): context is NotificationJobCallContext {
  return typeof context === "object" && context !== null && (context as NotificationJobCallContext)[NOTIFICATION_JOB_MARK] === true
    && (context as NotificationJobCallContext).identity?.kind === "service";
}

/** One row of work for the job: references and the delivery state only (RS-48's columns), with the version a claim must send. */
export interface NotificationWorkRow {
  id: string;
  version: string;
  eventKey: string;
  kind: string;
  recordTable: string;
  record: string;
  recipient: string;
  raisedOn: string;
  teamsAllowed: "yes" | "no";
  teamsState: "pending" | "sending" | "held-aside" | "outcome-unknown";
  scope: string;
  sensitivity: string;
}

/** What a claim may write: the new state and, with it, the reason or the delivery time. Nothing else (RS-49). */
export interface NotificationClaim {
  teamsState: "sending" | "sent" | "not-sent" | "held-aside" | "outcome-unknown" | "discarded";
  notSentReason?: "muted" | "teams-not-allowed" | "not-a-hub-user" | "stale";
  teamsSentOn?: string;
}

/** The reminder the job raises (RS-47): references only, no raising user. The store works `teamsAllowed` and the scope out. */
export interface NewReminderNotification {
  id: string;
  eventKey: string;
  record: string;
  recipient: string;
  raisedOn: string;
}

/** One user's Teams choice, as the job reads it (RS-51). */
export interface TeamsChoiceRow { user: string; kind: string; teams: boolean }

/** The notification job's operations of CON-08. */
export interface NotificationJobPort {
  /** Every row in `pending`, `sending`, `held-aside` or `outcome-unknown`, all pages. */
  readNotificationWork(context: NotificationJobCallContext): Promise<ConnectorResult<NotificationWorkRow[]>>;
  /** One conditional claim with the row's version. A stale version is `conflict`; an unlisted move is `conflict`. */
  claimNotification(context: NotificationJobCallContext, id: string, version: string, claim: NotificationClaim): Promise<ConnectorResult<{ version: string }>>;
  /** Creates one reminder row under its once-only id. A second create of the same id is `conflict`. */
  createReminderNotification(context: NotificationJobCallContext, row: NewReminderNotification): Promise<ConnectorResult<{ version: string }>>;
  /** The Teams choices of the recipients of rows the job is working on. */
  readTeamsChoices(context: NotificationJobCallContext): Promise<ConnectorResult<TeamsChoiceRow[]>>;
}

/** What step 1 of the reminder read gives for one commitment: facts only, never a title, description, note, link or history. */
export interface ReminderFacts {
  id: string;
  responsiblePerson: string;
  dueDate: string;
  dueDateSetOn: string;
  status: "open" | "in-progress" | "done" | "cancelled";
  removal: "archived" | "soft-deleted" | null;
  scope: string;
  sensitivity: Sensitivity;
}

/**
 * The reminder check's reads of CON-08 (F-021 FR-016). Read only. Step 1: `readReminderFacts`, `readReminderInformed` and
 * `readReminderSetting`. Step 2: `readReminderTitles`, which the store gives only for general commitments.
 */
export interface ReminderCheckPort {
  readReminderFacts(context: ReminderCheckCallContext): Promise<ConnectorResult<ReminderFacts[]>>;
  /** The hub user ids of the commitment's informed people. */
  readReminderInformed(context: ReminderCheckCallContext, commitmentId: string): Promise<ConnectorResult<string[]>>;
  /** F-032 (CR-F032-03, FS-COM-02): the hub user ids of the commitment's consulted people, read the same way and nothing more about them. */
  readReminderConsulted(context: ReminderCheckCallContext, commitmentId: string): Promise<ConnectorResult<string[]>>;
  /** The text of the setting `commitment.reminders`, or nothing when there is no row. */
  readReminderSetting(context: ReminderCheckCallContext): Promise<ConnectorResult<string | undefined>>;
  /** The titles of general commitments, by commitment id. A commitment above general is refused, not left out. */
  readReminderTitles(context: ReminderCheckCallContext, commitmentIds: string[]): Promise<ConnectorResult<Record<string, string>>>;
}

/**
 * The audit call context (DEC-F014-13): the only context whose history read carries the earlier and new values.
 * It is made only by `connectors/record-store/testing/audit-call-context.ts`, in CON-08's contract tests, and is
 * answered `unavailable` outside simulated mode. No register door and no user route can get one.
 */
export interface AuditCallContext {
  readonly [AUDIT_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The audit identity's token (`records-audit`, run-bound, simulated only). Never logged. */
  auditToken: string;
  requestContext: RequestContext;
}

/** Whether a context was made by createAuditCallContext (a cast, or any other context, is not). */
export function isAuditCallContext(context: unknown): context is AuditCallContext {
  return typeof context === "object" && context !== null && (context as AuditCallContext)[AUDIT_MARK] === true
    && (context as AuditCallContext).identity?.kind === "service";
}

/**
 * What the directory sync writes for one hub user's internal person: the directory fields only, and (F-031 CR-F031-04 part A) the
 * person's status when the directory shows an event: `left` for a leaver, `active` for a rejoiner. Left out, the status stays as it is.
 */
export interface InternalPersonFields {
  hubUser: string;
  givenName?: string;
  familyName: string;
  positionTitle?: string;
  branch?: string;
  workEmail?: string;
  workPhone?: string;
  personStatus?: "active" | "left";
}

/**
 * One write of a change set (ADR-F014-02): a create with a client-made id, a change on a version read, or the end of
 * a relationship assignment on its version. F-016 (CR-F016-01 F) adds taking a topic on and off an interaction.
 */
export type ChangeSetWrite =
  | { action: "create"; table: TableName; id: string; fields: RecordFields }
  | { action: "update"; table: TableName; id: string; version: string; changes: RecordFields }
  | { action: "end-assignment"; id: string; version: string; end: string }
  | { action: "associate" | "disassociate"; table: TableName; id: string; relationship: Relationship; targetId: string };

/** Every write of an applied change set, in the order sent, with the version each record is now at. */
export interface ChangeSetResult {
  written: Array<{ table: TableName; id: string; version: string }>;
}

/** A page of the organisations under one, as listRecords pages. */
export interface HierarchyPageQuery {
  fields?: string[];
  /** 1 to 100. */
  pageSize?: number;
  cursor?: string;
}

/**
 * F-014's additions to CON-08, beside RecordStorePort as F-006's are, so the stand-ins of RecordStorePort earlier
 * features use stay as they are.
 */
export interface RegisterStorePort {
  /** 2 to 200 writes (F-034 CR-06; F-016 allowed 60 and F-014 10), all or none, as the signed-in user. */
  applyChangeSet(context: CallContext, writes: ChangeSetWrite[]): Promise<ConnectorResult<ChangeSetResult>>;
  /** The organisations above one that the user may see, in no promised order; no count of the rest. */
  listAbove(context: CallContext, table: "organisation", id: string, fields: string[]): Promise<ConnectorResult<{ records: StoredRecord[] }>>;
  /** One page of the organisations under one that the user may see; no count of the rest. */
  listUnder(context: CallContext, table: "organisation", id: string, query: HierarchyPageQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
  /** The directory sync's upsert of one hub user's internal person (RS-18). */
  writeInternalPerson(context: DirectorySyncCallContext, person: InternalPersonFields): Promise<ConnectorResult<{ id: string; version: string }>>;
}

export type { AccessLogEntryRow };

/** One access log entry as the BFF sends it. `id` is the BFF's logEntryId; `time` and `writer` are set by the store. */
export type AccessLogEntryInput = Omit<AccessLogEntryRow, "time" | "writer"> & { id: string };

/** The cell a count-only read asks for (R-12): one scope and one sensitivity, never a record. */
export interface CountCell {
  scope: Scope;
  sensitivity: Sensitivity;
}

/**
 * F-034 CR-04: what a count-only read asks for, beyond a scope cell. Every part narrows the count; none returns a row.
 * At least one part is needed, and `isSet` takes at most 3 fields. The table must be one of COUNTABLE_TABLES.
 */
export interface CountQuery {
  /** Each canonical field equals its value. */
  where?: Record<string, string | number | boolean>;
  /** The field is one of these 1 to 100 values, as `ListQuery.whereIn`. */
  whereIn?: { field: string; values: string[] };
  /** These fields (at most 3) are not empty. */
  isSet?: string[];
  /** One date or date-time field from `from` (included) to `to` (not included); dates `YYYY-MM-DD` or UTC date-times. */
  range?: { field: string; from: string; to: string };
  /** Count archived rows as well as active ones. */
  includeArchived?: boolean;
}

/** F-034 CR-04: one usage mark. A week is named by its Monday; the user is the directory object id. */
export interface UsageMark {
  weekStart: string;
  user: string;
  mark: "held-business-role" | "opened";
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
   * F-016 CR-F016-01 C: one term, or an array of one or two; the id is added after them. More is refused bad_data.
   */
  orderBy?: OrderTerm | OrderTerm[];
  /**
   * F-014 CR-F014-01 F: the field is one of these 1 to 100 values (the store's `In`). More, or none, is refused
   * bad_data before any call.
   */
  whereIn?: { field: string; values: string[] };
  /** F-016 (interaction only): the interactions with an active link to any of these 1 to 100 people. */
  linkedPersonIn?: string[];
  /** F-016 (interaction only): `occurredAt` from this time (included) to this time (not included), as UTC date-times. */
  occurredBetween?: { from: string; to: string };
  /** F-016 (interaction only): 1 to 100 characters, found without regard to case in the subject and summary, never in the notes. A field hidden from the caller is never matched. */
  textContains?: string;
  /** F-016 (interaction only): fields `textContains` must not search, because the hub hides them from the caller. */
  textSkips?: string[];
  /** F-016 (interaction), F-024 (document): the records of one topic. */
  relatedTo?: { topics: string };
  /** F-016 CR-F016-09 (interaction), F-024 (document): each record also carries `topics`, its topic rows, read in the same call. */
  expandTopics?: boolean;
  /** F-016: the keyset to continue from, matching `orderBy`: that row's values for each sort field, and its id. */
  after?: { values: Array<string | number>; id: string };
  /** F-016 (interaction only): every confirmed interaction, and the drafts this hub user owns, and no other draft. */
  draftOwner?: string;
  /** F-016 (interaction only): only the interactions removed this way; needs `includeArchived`. */
  removal?: "archived" | "soft-deleted";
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
  /**
   * F-016 CR-F016-02 A: the hub user asking. The connector does not send it (the store's search takes no such term);
   * the hub drops another user's draft from the hits itself, and a store that can leave drafts out may use this.
   */
  draftOwner?: string;
}

export interface SearchHit {
  table: TableName;
  id: string;
  display: string;
  /** Present only when `fields` was asked for; a field hidden from the caller is null, as for readRecord. */
  fields?: RecordFields;
}

/** `documents` (F-018) leads from an interaction to the documents stored for it. */
export type Relationship = "topics" | "documents" | "consulted" | "informed" | "documentTopics";

/**
 * F-016's additions to CON-08 (CR-F016-01 parts B and D), beside RecordStorePort as F-014's are, so the stand-ins of
 * RecordStorePort that earlier features use stay as they are.
 */
export interface InteractionStorePort {
  /** The rows related to a record, as the user may see them: an interaction's topics or documents (all of them, no cursor), or a commitment's consulted and informed people (F-021; one page, no cursor needed for a short list). */
  listRelated(context: CallContext, table: TableName, id: string, relationship: Relationship, query?: RelatedQuery): Promise<ConnectorResult<{ records: StoredRecord[] }>>;
  /** Takes one record off a relationship. A pair that is not attached is `not_found`. */
  disassociate(context: CallContext, table: TableName, id: string, relationship: Relationship, targetId: string): Promise<ConnectorResult<Record<string, never>>>;
  /** Makes a removed interaction or commitment (F-021) active again and clears its `removal`. The store refuses any other restore (RS-12). */
  restoreRecord(context: CallContext, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  /**
   * F-016 CR-F016-09: whether the interaction has a link in use that the caller may not read. It says yes or no and
   * nothing else: no name and no count. F-021 CR-F021-13: `table` may also be `commitment`; it is `interaction` when left out.
   * F-015 CR-F015-03 B: `hiddenWithoutRole` is true only when a link the caller may not read has no role; it is always
   * false for a commitment, which has no such question.
   */
  hasHiddenLinks(context: CallContext, id: string, table?: "interaction" | "commitment"): Promise<ConnectorResult<{ hidden: boolean; hiddenWithoutRole: boolean }>>;
}

export interface RelatedQuery {
  /** Canonical fields of the related rows to return; the id and version always come back. */
  fields?: string[];
  /** 1 to 100. */
  pageSize?: number;
}

/** One column to sort by. */
export interface OrderTerm {
  field: string;
  direction: "asc" | "desc";
}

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

/** What every one of F-022's three actions carries so the store can write its own access log entry (`LogRequestId`, `LogDetail`). */
export interface PositionActionLog {
  /** The request id of the door's call; 1 to 64 characters. */
  requestId: string;
  /** `key=value` pairs joined by `;`. It may not hold `positionEvent`: the store sets that. */
  detail?: string;
}

/** What `openVersionState` says: whether a version is open, whether the caller can see it, and whether it may be set aside. */
export interface OpenVersionState {
  open: boolean;
  visibleToCaller: boolean;
  /** Present only when the caller can see the open version. */
  openStatus?: "draft" | "in-review";
  /** True only for an S&E Lead with the position's scope and clearance, when the open version is a Draft on an approved position. */
  canDiscardUnseen: boolean;
}

/**
 * F-032 (CR-F032-04, ADR-F032-04): one notification the store writes in the same step as a submit, approve or return. It holds references
 * only: the ids, the event key and the kind, never a title, a name or a comment (D12). The store works out `teamsAllowed` itself (RS-47).
 */
export interface PositionNotificationRow {
  id: string;
  eventKey: string;
  kind: "position-submitted" | "position-approved" | "position-returned";
  recipient: string;
  /** The causing user, who is also the signed-in caller (RS-47). */
  raisedBy: string;
  /** An ISO date-time. */
  raisedOn: string;
}

/** One lifecycle change `changePositionState` can make, with the inputs it needs (record-store-f022.openapi.yaml x-srih-inputs-by-change). */
export type PositionStateRequest =
  | { change: "submit"; versionId: string; notifications?: PositionNotificationRow[] }
  | { change: "discard"; versionId: string }
  | { change: "approve"; versionId: string; submissionNumber: number; notifications?: PositionNotificationRow[] }
  | { change: "return"; versionId: string; comment: string; notifications?: PositionNotificationRow[] }
  | { change: "return-to-draft"; versionId: string; comment: string }
  | { change: "retire" }
  | { change: "name-approver"; approver: string };

/** The new row versions after a change. `version` is absent for `retire` and `name-approver`, which change the position row alone. */
export interface PositionStateResult {
  version?: string;
  positionVersion: string;
  logEntryId: string;
}

/**
 * F-022's addition to CON-08 (CR-F022-03): the three actions bound to a position, called as the signed-in user with the
 * correlation id. Its own interface, beside RecordStorePort, so the stand-ins of RecordStorePort stay as they are.
 * Outside simulated mode every operation answers `unavailable` with no store call (record-store-delta.md section 4).
 */
export interface PositionStorePort {
  /** A read: retried like F-005's reads. Gives nothing to a caller who may not change the position. */
  openVersionState(context: CallContext, positionId: string, log: PositionActionLog): Promise<ConnectorResult<OpenVersionState>>;
  /** A write: resent once when the store did not apply it, never after a timeout. `version` is the position row's version (If-Match). */
  discardOpenDraft(context: CallContext, positionId: string, version: string, log: PositionActionLog): Promise<ConnectorResult<{ discarded: true }>>;
  /** A write, all or nothing. `ifMatch` is the version row's version for a version change, the position row's for `retire` and `name-approver`. */
  changePositionState(
    context: CallContext, positionId: string, request: PositionStateRequest, ifMatch: string, log: PositionActionLog,
  ): Promise<ConnectorResult<PositionStateResult>>;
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
  /** `callerId` (F-016 FR-017): the new record's id, when the caller must be able to send the same create twice. */
  createRecord(context: CallContext, table: TableName, fields: RecordFields, callerId?: string): Promise<ConnectorResult<{ id: string; version: string }>>;
  readRecord(context: CallContext, table: TableName, id: string, fields: string[]): Promise<ConnectorResult<StoredRecord>>;
  listRecords(context: CallContext, table: TableName, query: ListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
  updateRecord(context: CallContext, table: TableName, id: string, version: string, changes: RecordFields): Promise<ConnectorResult<{ version: string }>>;
  archiveRecord(context: CallContext, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  associate(context: CallContext, table: TableName, id: string, relationship: Relationship, targetId: string): Promise<ConnectorResult<Record<string, never>>>;
  searchRecords(context: CallContext, keyword: string, options?: SearchOptions): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string }>>;
  listChangesSince(context: CallContext, table: TableName, changeToken?: string): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>>;
  readChangeHistory(context: CallContext, table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>>;
}
