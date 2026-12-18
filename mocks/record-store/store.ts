// The per-run record tables of the records mock, in memory: rows with versions (`@odata.etag`),
// archive state and a change history of action, user and time, with no field name or value
// (FR-030, FR-028, FR-034, SIM-MCK-15). Built from the seed, so a reset builds it again.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { MockSeed } from "../shared/seed-loader";
import type { RowAccess } from "./access-rules";
import { idColumnOf, scopeKeyOf, sensitivityKeyOf } from "./columns";
import { canberraDateOf } from "../../packages/commitment-rules/canberra-date";
import { weekShiftBetween, weekStartOf } from "../../packages/canonical-model/weeks";
import { owningTeamOf } from "./owning-team";

export type AuditAction = "create" | "change" | "archive" | "delete";
export type ColumnValues = Record<string, unknown>;

export const ACTIVE_STATE = 0;
export const ARCHIVED_STATE = 1;

const ENTITY_SET_MARKER = "@srih.entitySet";
/** F-016: the seed column that lists an interaction's topic ids, and the relationship the store attaches them on. */
const TOPICS_MARKER = "@srih.topics";
/** The topics relationship of each table that has one: an interaction (F-016) and a document (F-024). */
const TOPIC_NAVIGATION_OF_SET: Record<string, string> = { srih_interactions: "srih_interaction_topic", srih_documents: "srih_document_topic" };
/** F-021: the seed columns that list a commitment's consulted and informed people (internal person ids), and their relationships. */
const COMMITMENT_PEOPLE_MARKERS: ReadonlyArray<{ marker: string; navigation: string }> = [
  { marker: "@srih.consulted", navigation: "srih_commitment_consulted" },
  { marker: "@srih.informed", navigation: "srih_commitment_informed" },
];
const PACK_FILE = "data/synthetic/generated/pack.json";
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;
/** The tables F-034 counts by week; their seed moves by whole weeks so a row stays in the week the pack gave it. */
const WEEK_SHIFTED_ENTITY_SETS: readonly string[] = ["srih_weeklyactivities", "srih_captureitems", "srih_aisuggestions"];
const DATE_VALUE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z)?$/;
const BIND_SUFFIX = "@odata.bind";
const RECORD_URI = /^\/[a-z_]+\(([0-9a-f-]{36})\)$/;
const RECORD_URI_END = /\(([0-9a-fA-F-]{36})\)$/;
/** F-006's access log table (record-store-access.openapi.yaml); not a table of F-005's slice. */
export const ACCESS_LOG_ENTITY_SET = "srih_accesslogentries";
/**
 * F-006's held moves of Documents (RS-16, data-model section 13). No route serves this table: a held move is made only
 * by the scope-change action and is read only through the visibility of its Document.
 */
export const INCOMPLETE_MOVE_ENTITY_SET = "srih_incompletemoves";
/**
 * The tables a test may make unwritable: the access log and the held-move table, to prove a failed write undoes the whole scope change
 * (RS-14); and, for F-030's "log writer down" case, the AI Suggestion log, for the log writer only (RS-28).
 */
export type FailableTable = typeof ACCESS_LOG_ENTITY_SET | typeof INCOMPLETE_MOVE_ENTITY_SET | "srih_aisuggestions";
const HELD = "held";
const COMPLETED = "completed";

export interface StoredRow {
  entitySet: string;
  id: string;
  /** The columns as the contract names them; never `@odata.etag`, which comes from `version`. */
  columns: ColumnValues;
  /** The value of the run's change counter when the row was last saved. */
  version: number;
}

export interface DeletionNotice {
  entitySet: string;
  id: string;
  /** Kept so the change feed can leave out the deletion of a record the caller could not see. */
  access: RowAccess;
  sequence: number;
}

/** The earlier and new value of one audited column (F-014 CR-F014-01 B). */
export interface ChangedAttribute {
  logicalName: string;
  oldValue: unknown;
  newValue: unknown;
}

export interface AuditRecord {
  auditId: string;
  action: AuditAction;
  createdOn: string;
  userId: string;
  objectId: string;
  entitySet: string;
  /** The audited columns a change changed, with earlier and new values. Read only by the audit identity (RS-19). */
  changedAttributes: ChangedAttribute[];
}

/**
 * The columns whose earlier and new values the history keeps (F-014 CR-F014-01 B, DEC-F014-13): an organisation's
 * name, parent, responsible person, verified flag and state; a person's responsible person, verified flag, state and
 * type. Any other column's change is recorded with no values.
 */
const AUDITED_COLUMNS: Readonly<Record<string, readonly string[]>> = {
  // F-031 CR-F031-02 part D: who looks after a record, when it is next reviewed, when it was last recertified, and a
  // person's status are also kept with earlier and new values.
  accounts: ["name", "_parentaccountid_value", "_srih_responsibleperson_value", "srih_verified", "statecode", "_srih_steward_value", "srih_nextreviewdate", "srih_lastrecertifiedon"],
  contacts: ["_srih_responsibleperson_value", "srih_verified", "statecode", "srih_persontype", "_srih_steward_value", "srih_nextreviewdate", "srih_lastrecertifiedon", "srih_personstatus"],
  srih_issues: ["_srih_steward_value"],
  srih_positions: ["_srih_steward_value", "srih_nextreviewdate", "srih_lastrecertifiedon"],
  // F-023 FR-021: who owned a risk, whether it was escalated and to which level.
  srih_risks: ["_srih_responsibleperson_value", "statecode", "srih_status", "srih_escalated", "srih_escalatedto"],
  // F-016 (FR-017, FR-019, FR-035, TS-37): every column of an interaction and of a link that the hub can change, the
  // text fields included, so the history says what each change was. Only the audit identity is given values (RS-19).
  srih_interactions: [
    "srih_subject", "srih_interactiontype", "srih_occurredat", "srih_status", "_srih_responsibleperson_value",
    "srih_summary", "srih_notes", "srih_decisions", "srih_outcomes", "srih_stakeholderviews",
    "srih_sourcetype", "srih_sourcelink", "statecode", "srih_removal",
  ],
  srih_links: ["_srih_person_value", "_srih_role_value", "srih_linktype", "srih_linkdate", "statecode"],
};

interface SeedRow {
  mockSeedForm: ColumnValues;
}

/** The record id at the end of an address such as `https://host/api/data/v9.2/srih_topics(<id>)`, in lower case. */
function idOfAddress(address: string): string {
  return (RECORD_URI_END.exec(address)?.[1] ?? address).toLowerCase();
}

let anchorMilliseconds: number | undefined;

// The pack's day T. A date in the seed is T plus an offset (SYN-TIM-01), so the whole seed moves by
// the days between T and the run's simulation day.
function packAnchorMilliseconds(): number {
  if (anchorMilliseconds === undefined) {
    const pack = JSON.parse(readFileSync(PACK_FILE, "utf8")) as { calendarAnchorT: string };
    anchorMilliseconds = Date.parse(pack.calendarAnchorT);
  }
  return anchorMilliseconds;
}

function daysFromPackAnchor(simulationNow: Date): number {
  // The Canberra day, as the doors use (canberraDateOf), so a due date agrees with "today" at every hour of the UTC day.
  const simulationDay = Date.parse(canberraDateOf(simulationNow));
  return Math.round((simulationDay - packAnchorMilliseconds()) / MILLISECONDS_PER_DAY);
}

function shiftDate(value: string, days: number): string {
  const shifted = new Date(Date.parse(value) + days * MILLISECONDS_PER_DAY).toISOString();
  return value.length === "YYYY-MM-DD".length ? shifted.slice(0, "YYYY-MM-DD".length) : shifted;
}

/** F-018: a capture item keeps the times of its email or meeting inside one text column; they move with the rest. */
function rebaseCaptureTimes(text: string, days: number): string {
  const fields = JSON.parse(text) as Record<string, unknown>;
  for (const name of ["occurredAt", "endsAt"]) {
    const value = fields[name];
    if (typeof value === "string") fields[name] = shiftDate(value, days);
  }
  return JSON.stringify(fields);
}

function rebaseDates(columns: ColumnValues, days: number): ColumnValues {
  const rebased: ColumnValues = {};
  for (const [name, value] of Object.entries(columns)) {
    if (name === "srih_proposedsummaryandfields" && typeof value === "string") {
      rebased[name] = rebaseCaptureTimes(value, days);
      continue;
    }
    rebased[name] = typeof value === "string" && DATE_VALUE.test(value) ? shiftDate(value, days) : value;
  }
  return rebased;
}

// A lookup arrives as `srih_responsibleperson@odata.bind: "/systemusers(<id>)"` and is read back as
// `_srih_responsibleperson_value: "<id>"`. The `_account` suffix is the real name of a polymorphic lookup.
function columnsFromBody(body: ColumnValues): ColumnValues {
  const columns: ColumnValues = {};
  for (const [name, value] of Object.entries(body)) {
    if (name === "@odata.etag") continue;
    if (!name.endsWith(BIND_SUFFIX)) {
      columns[name] = value;
      continue;
    }
    const target = typeof value === "string" ? RECORD_URI.exec(value)?.[1] : undefined;
    const lookup = name.slice(0, -BIND_SUFFIX.length).replace(/_account$/, "");
    // A null bind empties the lookup (F-023: clearing an escalation empties who set it).
    if (target || value === null) columns[`_${lookup}_value`] = target ?? null;
  }
  return columns;
}

/** The scope and sensitivity RS-09 judges, read from a row's choice columns, and the row's table for the role step (T046). */
export function accessOf(row: StoredRow): RowAccess {
  return { scope: scopeKeyOf(row.columns.srih_scope), sensitivity: sensitivityKeyOf(row.columns.srih_sensitivity), entitySet: row.entitySet };
}

export class RecordStore {
  private readonly tables = new Map<string, Map<string, StoredRow>>();
  private readonly deletions: DeletionNotice[] = [];
  private readonly auditTrail: AuditRecord[] = [];
  private readonly associations: Array<{ entitySet: string; id: string; navigation: string; target: string }> = [];
  private readonly faultFixtures: ColumnValues[] = [];
  private readonly unwritableTables = new Set<FailableTable>();
  private readonly seededIds = new Set<string>();
  private readonly actionReplies = new Map<string, { status: number; body: unknown }>();
  // F-020 (RS-28e): the security events the log rules raised. Kept outside `snapshot`, so a refused write's event
  // stays when the change set it was in is put back.
  private readonly securityEventList: Array<{ rowId: string; ruleId: string; time: string }> = [];
  // One counter serves as row version and as the position in the change feed.
  private sequence = 0;

  private readonly daysFromAnchor: number;
  // F-034 CR-14: how far the usage tables move, in whole weeks (as days).
  private readonly weekShiftDays: number;
  private readonly seededOn: string;

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.daysFromAnchor = daysFromPackAnchor(simulationNow);
    this.weekShiftDays = weekShiftBetween(weekStartOf(new Date(packAnchorMilliseconds())), weekStartOf(simulationNow)) * DAYS_PER_WEEK;
    this.seededOn = simulationNow.toISOString();
    this.loadSeedRecords((seed.records ?? []) as SeedRow[]);
  }

  /**
   * Test hook (F-015 TS-06): adds seed rows after the start, as the pack's own rows are added, so a test can hold more rows
   * than the Local pack does (101 records of one role, more than 1,000 links) without a bigger seed. A reset removes them.
   */
  public addSeedRecordsForTest(records: readonly SeedRow[]): void {
    this.loadSeedRecords(records);
  }

  private loadSeedRecords(records: readonly SeedRow[]): void {
    const days = this.daysFromAnchor;
    const weekShiftDays = this.weekShiftDays;
    const createdOn = this.seededOn;
    for (const record of records) {
      const form = record.mockSeedForm;
      // The fault fixtures are not records: they are used only when a fault asks for them.
      if (form.faultFixtureId !== undefined) {
        this.faultFixtures.push(form);
        continue;
      }
      const entitySet = form[ENTITY_SET_MARKER] as string;
      const markers = [ENTITY_SET_MARKER, TOPICS_MARKER, ...COMMITMENT_PEOPLE_MARKERS.map((one) => one.marker)];
      const columns = Object.fromEntries(Object.entries(form).filter(([name]) => !markers.includes(name)));
      // The store sets every record's owning team, seeded rows included (FR-009, record owner = owning team).
      // F-034 CR-14 (data-model.md 5.1a): the usage tables move by whole weeks, every other table by whole days. A seeded
      // `createdon` or `modifiedon` is kept (shifted with the rest); a row without them gets the start time.
      const rowDays = WEEK_SHIFTED_ENTITY_SETS.includes(entitySet) ? weekShiftDays : days;
      const seeded = this.addRow(entitySet, {
        statecode: ACTIVE_STATE, _ownerid_value: owningTeamOf(columns), createdon: createdOn, modifiedon: createdOn, ...rebaseDates(columns, rowDays),
      });
      this.seededIds.add(seeded.id);
      // F-016: an interaction's topics are many-to-many rows, which a seed row cannot hold as a column, so the seed names
      // them in a marker column and the store attaches them here, as a write to the relationship would.
      const topicIds = Array.isArray(form[TOPICS_MARKER]) ? (form[TOPICS_MARKER] as string[]) : [];
      for (const topicId of topicIds) this.associate(seeded, TOPIC_NAVIGATION_OF_SET[entitySet] ?? "srih_interaction_topic", `/srih_topics(${topicId})`);
      // F-021: a commitment's consulted and informed people are many-to-many rows too, attached the same way.
      for (const { marker, navigation } of COMMITMENT_PEOPLE_MARKERS) {
        const personIds = Array.isArray(form[marker]) ? (form[marker] as string[]) : [];
        for (const personId of personIds) this.associate(seeded, navigation, `/contacts(${personId})`);
      }
    }
  }

  private addRow(entitySet: string, columns: ColumnValues): StoredRow {
    const id = columns[idColumnOf(entitySet)] as string;
    const row: StoredRow = { entitySet, id, columns, version: this.nextSequence() };
    if (!this.tables.has(entitySet)) this.tables.set(entitySet, new Map());
    this.tables.get(entitySet)?.set(id, row);
    return row;
  }

  private nextSequence(): number {
    this.sequence += 1;
    return this.sequence;
  }

  private audit(row: StoredRow, action: AuditAction, userId: string, changedAttributes: ChangedAttribute[] = []): void {
    this.auditTrail.push({
      auditId: randomUUID(), action, createdOn: new Date().toISOString(), userId, objectId: row.id, entitySet: row.entitySet, changedAttributes,
    });
  }

  /**
   * F-014 (`$batch`): a copy of everything a write can change, and a function that puts it all back. A change set
   * takes one before its first write and puts it back if any write fails, so none of its writes is kept.
   */
  public snapshot(): () => void {
    const tables = new Map([...this.tables].map(([name, rows]) => [name, new Map([...rows].map(([id, row]) => [id, { ...row, columns: { ...row.columns } }]))]));
    const lengths = { deletions: this.deletions.length, auditTrail: this.auditTrail.length };
    // F-016: a change set may take an association away, so the associations are copied, not only counted.
    const associations = this.associations.map((entry) => ({ ...entry }));
    const sequence = this.sequence;
    return () => {
      // F-022: the access log is append-only, so an entry written inside the change set (the `refused` entry of a refused
      // write, RS-39 and RS-41 to RS-44) stays when the change set is put back.
      const log = this.tables.get(ACCESS_LOG_ENTITY_SET);
      this.tables.clear();
      for (const [name, rows] of tables) this.tables.set(name, rows);
      if (log) this.tables.set(ACCESS_LOG_ENTITY_SET, log);
      this.deletions.length = lengths.deletions;
      this.auditTrail.length = lengths.auditTrail;
      this.associations.splice(0, this.associations.length, ...associations);
      this.sequence = sequence;
    };
  }

  /**
   * F-022 (RS-40): the reply a store action gave to an accepted call, kept by the caller, the action and the LogRequestId, so a
   * repeat of the same call gets the first reply and writes nothing more. Only an accepted call is kept.
   */
  public rememberActionReply(key: string, reply: { status: number; body: unknown }): void {
    this.actionReplies.set(key, reply);
  }

  public actionReplyOf(key: string): { status: number; body: unknown } | undefined {
    return this.actionReplies.get(key);
  }

  /** F-020 (RS-28e): one security event for a refused write. It holds the row id, the rule id and the time, never a value. */
  public raiseSecurityEvent(rowId: string, ruleId: string): void {
    this.securityEventList.push({ rowId, ruleId, time: new Date().toISOString() });
  }

  public securityEvents(): ReadonlyArray<{ rowId: string; ruleId: string; time: string }> {
    return this.securityEventList.map((event) => ({ ...event }));
  }

  /** F-016 (RS-20): whether the row came from the pack's seed, not from a call to the mock. */
  public isSeeded(id: string): boolean {
    return this.seededIds.has(id);
  }

  /** F-016 (RS-20): the hub user who created the row through the mock, or nothing for a seeded row. */
  public creatorOf(id: string): string | undefined {
    return this.auditEntriesOf(id).find((entry) => entry.action === "create")?.userId;
  }

  /** The malformed fixture `bad_data` mode returns in place of rows (FAULT-SYS-006-MALFORMED). */
  public malformedFixture(): ColumnValues {
    return this.faultFixtures.find((fixture) => fixture.fault === "malformed") ?? { unexpected: "shape" };
  }

  /** Every row of a table, in the order the rows were saved. */
  public rowsOf(entitySet: string): StoredRow[] {
    return [...(this.tables.get(entitySet)?.values() ?? [])];
  }

  public rowCount(entitySet: string): number {
    return this.tables.get(entitySet)?.size ?? 0;
  }

  /** Test hook only: the hub has no delete door, so a test that needs a row to be absent removes it here. */
  public removeForTest(entitySet: string, id: string): void {
    this.tables.get(entitySet)?.delete(id);
  }

  public find(entitySet: string, id: string): StoredRow | undefined {
    return this.tables.get(entitySet)?.get(id);
  }

  /** Finds a row by id alone, for the change history, which names no table. */
  public findById(id: string): StoredRow | undefined {
    for (const table of this.tables.values()) {
      const row = table.get(id);
      if (row) return row;
    }
    return undefined;
  }

  /** The links whose artefact is this record: what the `any()` filter reads. */
  public linksOfArtefact(artefactId: string): StoredRow[] {
    return this.rowsOf("srih_links").filter((link) => link.columns._srih_artefact_value === artefactId);
  }

  /** The current value of the change counter; a delta link carries it. */
  public currentSequence(): number {
    return this.sequence;
  }

  public insert(entitySet: string, id: string, body: ColumnValues, userId: string): StoredRow {
    const now = new Date().toISOString();
    const row = this.addRow(entitySet, {
      statecode: ACTIVE_STATE, ...columnsFromBody(body), [idColumnOf(entitySet)]: id, createdon: now, modifiedon: now,
    });
    this.audit(row, "create", userId);
    return row;
  }

  /** Saves a change; setting `statecode` to archived is audited as an archive (RS-12). */
  public change(row: StoredRow, body: ColumnValues, userId: string): void {
    const wasArchived = row.columns.statecode === ARCHIVED_STATE;
    const changes = columnsFromBody(body);
    const changedAttributes = (AUDITED_COLUMNS[row.entitySet] ?? [])
      .filter((column) => column in changes && changes[column] !== (row.columns[column] ?? null))
      .map((column) => ({ logicalName: column, oldValue: row.columns[column] ?? null, newValue: changes[column] }));
    Object.assign(row.columns, changes, { [idColumnOf(row.entitySet)]: row.id, modifiedon: new Date().toISOString() });
    row.version = this.nextSequence();
    const isArchiving = !wasArchived && changes.statecode === ARCHIVED_STATE;
    this.audit(row, isArchiving ? "archive" : "change", userId, changedAttributes);
  }

  /** F-014 (RS-18): whether a change would leave every column as it is, so the directory sync skips it. */
  public changesNothing(row: StoredRow, body: ColumnValues): boolean {
    return Object.entries(columnsFromBody(body)).every(([column, value]) => (row.columns[column] ?? null) === value);
  }

  public remove(row: StoredRow, userId: string): void {
    this.tables.get(row.entitySet)?.delete(row.id);
    this.deletions.push({ entitySet: row.entitySet, id: row.id, access: accessOf(row), sequence: this.nextSequence() });
    this.audit(row, "delete", userId);
  }

  /**
   * RS-15: keeps one access log entry under the id the create sent, with `createdon` and `createdby` set here,
   * never by the caller. There is no method to change or remove one: the log is append-only (NFR-DAT-02).
   * An id already used is not overwritten: the answer is undefined and the caller refuses the create.
   */
  public appendAccessLogEntry(id: string, columns: ColumnValues, writerId: string): StoredRow | undefined {
    if (!this.tables.has(ACCESS_LOG_ENTITY_SET)) this.tables.set(ACCESS_LOG_ENTITY_SET, new Map());
    const log = this.tables.get(ACCESS_LOG_ENTITY_SET) as Map<string, StoredRow>;
    if (log.has(id)) return undefined;
    const row: StoredRow = {
      entitySet: ACCESS_LOG_ENTITY_SET, id, version: this.nextSequence(),
      columns: { ...columns, srih_accesslogentryid: id, createdon: new Date().toISOString(), _createdby_value: writerId },
    };
    log.set(id, row);
    return row;
  }

  /** Test hook (F-006): makes the access log or the held-move table refuse every write until set writable again. */
  public setWritable(entitySet: FailableTable, writable: boolean): void {
    if (writable) this.unwritableTables.delete(entitySet);
    else this.unwritableTables.add(entitySet);
  }

  public isWritable(entitySet: FailableTable): boolean {
    return !this.unwritableTables.has(entitySet);
  }

  /** RS-16: keeps one held move of a Document. Only the scope-change action calls this. */
  public addHeldMove(columns: ColumnValues): StoredRow {
    if (!this.tables.has(INCOMPLETE_MOVE_ENTITY_SET)) this.tables.set(INCOMPLETE_MOVE_ENTITY_SET, new Map());
    const id = randomUUID();
    const row: StoredRow = {
      entitySet: INCOMPLETE_MOVE_ENTITY_SET, id, version: this.nextSequence(),
      columns: { ...columns, srih_incompletemoveid: id, srih_state: HELD },
    };
    this.tables.get(INCOMPLETE_MOVE_ENTITY_SET)?.set(id, row);
    return row;
  }

  /** RS-16: the move a Document is held in, while it is not completed. */
  public heldMoveOf(documentId: string): StoredRow | undefined {
    return this.rowsOf(INCOMPLETE_MOVE_ENTITY_SET).find((move) => move.columns.srih_documentid === documentId && move.columns.srih_state === HELD);
  }

  /** What F-007's completeMove does to the held rows of one Document (a test stand-in calls it). Returns how many. */
  public completeHeldMoves(documentId: string): number {
    const held = this.rowsOf(INCOMPLETE_MOVE_ENTITY_SET)
      .filter((move) => move.columns.srih_documentid === documentId && move.columns.srih_state === HELD);
    for (const move of held) {
      move.columns.srih_state = COMPLETED;
      move.version = this.nextSequence();
    }
    return held.length;
  }

  /** Attaches a record to another. Attaching the same pair twice leaves one association ([Confirm], DEC-F005-15). */
  public associate(row: StoredRow, navigation: string, target: string): void {
    const exists = this.associations.some((entry) => entry.id === row.id && entry.navigation === navigation && entry.target === target);
    if (!exists) this.associations.push({ entitySet: row.entitySet, id: row.id, navigation, target });
  }

  public associationCount(id: string, navigation: string): number {
    return this.associations.filter((entry) => entry.id === id && entry.navigation === navigation).length;
  }

  /** F-016: the ids of the records attached to one record on a relationship, in the order they were attached. */
  public associatedIds(id: string, navigation: string): string[] {
    return this.associations.filter((entry) => entry.id === id && entry.navigation === navigation).map((entry) => idOfAddress(entry.target));
  }

  /** F-016: takes one record off a relationship. False when the two were not attached, so nothing changed. */
  public disassociate(row: StoredRow, navigation: string, target: string): boolean {
    const targetId = idOfAddress(target);
    const position = this.associations.findIndex((entry) => entry.id === row.id && entry.navigation === navigation && idOfAddress(entry.target) === targetId);
    if (position < 0) return false;
    this.associations.splice(position, 1);
    return true;
  }

  /** Rows saved and records deleted in one table after the given point of the change counter. */
  public changesSince(entitySet: string, sequence: number): { saved: StoredRow[]; deleted: DeletionNotice[] } {
    return {
      saved: this.rowsOf(entitySet).filter((row) => row.version > sequence),
      deleted: this.deletions.filter((notice) => notice.entitySet === entitySet && notice.sequence > sequence),
    };
  }

  /** The change history of one record, oldest first. A deleted record keeps its history. */
  public auditEntriesOf(id: string): AuditRecord[] {
    return this.auditTrail.filter((entry) => entry.objectId === id);
  }

  public auditActionsOf(id: string): AuditAction[] {
    return this.auditEntriesOf(id).map((entry) => entry.action);
  }
}
