// F-033 T041 (FR-001, FR-002, FR-003, FR-008, FR-010, FR-016; contracts/migration-bff.openapi.yaml): the stage doors.
//   GET  /migration/templates                    listMappingTemplates
//   GET  /migration/batches                      listMigrationBatches
//   POST /migration/batches                      startMigrationBatch
//   GET  /migration/batches/{batchId}            getMigrationBatch
//   GET  /migration/batches/{batchId}/rows       listMigrationRows
// Every door first asks F-006 whether the user may work on a migration batch (the `migration` grant condition, held by the
// data steward alone); any other user is refused 403 and the refusal is logged. Reads are made as the user, so a batch in
// a scope they do not hold is the same 404 as a missing id (FS-ACC-04). A change takes an Idempotency-Key and is served once.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { createSuccessResult } from "../../../../connectors/shared/result";
import type { SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { refuse, withChangeLogged } from "../access/access-logging-steps";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import type { AreaDoor, AreaDoorCall, AreaDoorServices } from "../api/area-doors";
import { issueCursor, readCursor } from "../api/record-cursor";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { clock, keyOf, once, problem, problemOfWrite, readyReader, refused, unavailable, versionOf } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { hubUserNamesOf } from "../register/register-facts";
import { actionFields, checkedRowAction, recordNamedBy } from "./act";
import { withMigrationChangeRecorded, type MigrationRecording } from "./audit";
import { actionsOf, batchView, COUNTED_ROW_FIELDS, countsOf, rowView, type BatchCounts, type RowViewer } from "./batch-views";
import { runLoadStep } from "./load";
import { reconciliationOf } from "./reconcile";
import { signOffFields, signOffRefusal } from "./sign-off";
import { runCheckStep } from "./check";
import type { StoredConflictLine } from "./matching";
import { MIGRATION_SETTING_KEYS, readMigrationSettings, type MappingTemplate } from "./migration-settings";
import { checkedBatchStart, newBatchFields, planCsvStage, planWorkbookStage, stageChangeSets, workbookColumnsFor, type StagePlan } from "./stage";
import { findTemplate } from "./templates";
import { MIGRATION_ROUTES } from "./routes";
import { randomUUID } from "node:crypto";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PAGE_SIZE = 100;
/** A batch holds at most 2,000 rows, which are 20 pages of the store's 100. */
const ROW_PAGES = 20;
const BATCH_PAGES = 10;
const ROW_VIEWS = ["all", "exceptions", "loaded", "merged", "rejected"] as const;

const BATCH_FIELDS = ["source", "status", "templateCode", "fileKind", "sourceName", "startedBy", "rowCount", "discardedColumns", "signedOffBy", "signedOffAt", "createdOn", "scope"];
const ROW_FIELDS = [
  "migrationBatch", "status", "matchResult", "verified", "rowData", "rowNumber", "sourceKey", "checkResult", "exceptionReason", "outcome", "reason",
  "stewardAction", "stewardActionBy", "stewardActionAt", "stewardNote", "chosenOrganisation", "mergeTarget", "loadedRecord", "conflicts",
];

/**
 * Whether the user may work on a migration batch at all, asked of F-006 on a batch in their own first scope. A refusal is
 * logged and answered 403. A user with no scope has nothing to stage in, so is refused the same way.
 */
async function refusalOfNonSteward(reader: RegisterReader, operation: string, action: "view" | "create"): Promise<RegisterDoorOutcome | undefined> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const facts = factsOf("migration-batch", { scope: user.scopes[0] ?? "none", sensitivity: "general", responsiblePerson: user.hubUserId });
  const decision = decideAction(user, "create", facts);
  if (decision.allowed) return undefined;
  const logged = await refuse(reader.request, operation, action, storeTableOf("migration-batch"), decision);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
}

/** A door that takes no query string: any property is refused by name. */
function noQuery(call: AreaDoorCall): RegisterDoorOutcome | undefined {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/** The mapping templates in force: the setting's, or the four shipped; null when the stored setting does not validate. */
async function templatesOf(reader: RegisterReader): Promise<{ templates: readonly MappingTemplate[] } | { refusal: RegisterDoorOutcome }> {
  const read = await reader.readSettingText(MIGRATION_SETTING_KEYS.mappingTemplates);
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  const settings = readMigrationSettings(read.value === undefined ? [] : [{ key: MIGRATION_SETTING_KEYS.mappingTemplates, value: read.value }]);
  // A template setting that does not validate stops the import (fail closed); nothing is repaired.
  return settings.mappingTemplates === null ? { refusal: unavailable } : { templates: settings.mappingTemplates };
}

/** The rows of one batch the user may open (all of them: a batch holds at most 2,000). */
async function rowsOfBatch(reader: RegisterReader, batchId: string) {
  return reader.listAll("migration-row", { where: { migrationBatch: batchId }, fields: ROW_FIELDS }, ROW_PAGES);
}

const byRowNumber = (first: StoredRecord, second: StoredRecord): number => Number(first.rowNumber ?? 0) - Number(second.rowNumber ?? 0);

/** The page size of a list: the request's `pageSize` (1 to 100) or the user's default. */
async function pageSizeOf(reader: RegisterReader, call: AreaDoorCall): Promise<number | RegisterDoorOutcome> {
  const sent = call.query.get("pageSize");
  if (sent === null) return Math.min(await reader.defaultPageSize(), MAX_PAGE_SIZE);
  return /^\d{1,3}$/.test(sent) && Number(sent) >= 1 && Number(sent) <= MAX_PAGE_SIZE ? Number(sent) : refused("pageSize");
}

/** Where a page starts: the cursor holds the offset, and only a cursor issued for this same query is accepted. */
function startOf(services: AreaDoorServices, call: AreaDoorCall, bound: Record<string, unknown>): number | RegisterDoorOutcome {
  const cursor = call.query.get("cursor");
  if (cursor === null) return 0;
  const text = services.cursorKey === undefined ? undefined : readCursor(services.cursorKey, cursor, bound);
  return text === undefined || !/^\d{1,5}$/.test(text) ? refused("cursor") : Number(text);
}

const nextCursorOf = (services: AreaDoorServices, next: number, total: number, bound: Record<string, unknown>): string | undefined =>
  next < total && services.cursorKey !== undefined ? issueCursor(services.cursorKey, String(next), bound) : undefined;

const isOutcome = (value: unknown): value is RegisterDoorOutcome => typeof value === "object" && value !== null && "kind" in value;

// ---------------------------------------------------------------------------------------------------- the doors

const listMappingTemplates: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const refusal = await refusalOfNonSteward(reader, "listMappingTemplates", "view");
  if (refusal) return refusal;
  const found = await templatesOf(reader);
  if ("refusal" in found) return found.refusal;
  // The key column and target table are the hub's own and not part of the contract's shape.
  const templates = found.templates.map(({ code, source, fileKind, columns }) => ({ code, source, fileKind, columns: columns.map(({ sourceColumn, hubField, required }) => ({ sourceColumn, hubField, required })) }));
  return { kind: "ok", body: { templates } };
};

/** The batch with the counts of its rows and the names of who started and signed it off. */
async function batchPageOf(reader: RegisterReader, batches: readonly StoredRecord[]): Promise<unknown[] | RegisterDoorOutcome> {
  const names = await hubUserNamesOf(reader, [...new Set(batches.flatMap((batch) => [batch.startedBy, batch.signedOffBy].filter((id): id is string => typeof id === "string")))]);
  if (!names.ok) return problemOfWrite(reader, names.failure);
  const views: unknown[] = [];
  for (const batch of batches) {
    const rows = await rowsOfBatch(reader, batch.id);
    if (!rows.ok) return problemOfWrite(reader, rows.failure);
    const counts: BatchCounts = countsOf(rows.value.rows);
    views.push(batchView(batch, counts, names.value(String(batch.startedBy)), typeof batch.signedOffBy === "string" ? names.value(batch.signedOffBy) : undefined));
  }
  return views;
}

const listMigrationBatches: AreaDoor = async (services, call) => {
  for (const parameter of call.query.keys()) if (!["pageSize", "cursor"].includes(parameter)) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const refusal = await refusalOfNonSteward(reader, "listMigrationBatches", "view");
  if (refusal) return refusal;
  const pageSize = await pageSizeOf(reader, call);
  if (isOutcome(pageSize)) return pageSize;
  const bound = { operation: "listMigrationBatches", pageSize };
  const start = startOf(services, call, bound);
  if (isOutcome(start)) return start;
  const read = await reader.listAll("migration-batch", { fields: BATCH_FIELDS }, BATCH_PAGES);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  // Newest first; the id breaks a tie so a page never repeats a batch.
  const newestFirst = [...read.value.rows].sort((first, second) => String(second.createdOn ?? "").localeCompare(String(first.createdOn ?? "")) || (first.id < second.id ? -1 : 1));
  const page = newestFirst.slice(start, start + pageSize);
  const views = await batchPageOf(reader, page);
  if (isOutcome(views)) return views;
  const nextCursor = nextCursorOf(services, start + pageSize, newestFirst.length, bound);
  return { kind: "ok", body: { batches: views, ...(nextCursor ? { nextCursor } : {}) } };
};

/** One batch the user may open, or the problem: a malformed id and a hidden or missing batch are the same 404. */
async function openBatch(reader: RegisterReader, id: string | undefined): Promise<{ refusal: RegisterDoorOutcome } | { batch: StoredRecord }> {
  if (id === undefined || !UUID.test(id)) return { refusal: problem("not_found") };
  const read = await reader.readOne("migration-batch", id, BATCH_FIELDS);
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  return read.value === undefined ? { refusal: problem("not_found") } : { batch: read.value };
}

const getMigrationBatch: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const refusal = await refusalOfNonSteward(reader, "getMigrationBatch", "view");
  if (refusal) return refusal;
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const views = await batchPageOf(reader, [opened.batch]);
  return isOutcome(views) ? views : { kind: "ok", body: views[0] };
};

/** The hub table a batch's matches point into, and the table whose opinion fields its rows may carry. */
const matchTableOf = (fileKind: unknown): "organisation" | "person" => (fileKind === "organisations" ? "organisation" : "person");
const rowTableOf = (fileKind: unknown): "interaction" | "organisation" | "person" => (fileKind === "history" ? "interaction" : matchTableOf(fileKind));

/** A JSON list held in a stored column, or an empty list when it is missing or does not parse. */
function parsedList<Item>(stored: unknown): Item[] {
  try {
    const parsed: unknown = typeof stored === "string" ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? (parsed as Item[]) : [];
  } catch {
    return [];
  }
}

/** Which of these hub records the user may open now: read as the user, so a record they may not open is simply absent (FS-ACC-04). */
async function recordsOpenNow(reader: RegisterReader, table: "organisation" | "person", ids: readonly string[]) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return { ok: true as const, value: new Set<string>() };
  const read = await reader.listIn(table, "id", unique, { fields: ["id"] });
  return read.ok ? { ok: true as const, value: new Set(read.value.map((row) => row.id)) } : read;
}

/** The hub records the rows' matches point at. */
function targetsOf(rows: readonly StoredRecord[]): string[] {
  const targets: string[] = [];
  for (const row of rows) {
    try {
      const match = JSON.parse(typeof row.matchResult === "string" ? row.matchResult : "{}") as { kind?: string; target?: string };
      if (match.kind === "matches-record" && typeof match.target === "string") targets.push(match.target);
    } catch {
      // A match that does not parse is shown as no match, by the view.
    }
  }
  return targets;
}

const listMigrationRows: AreaDoor = async (services, call) => {
  for (const parameter of call.query.keys()) if (!["view", "pageSize", "cursor"].includes(parameter)) return refused(parameter.slice(0, 60));
  const view = call.query.get("view") ?? "all";
  if (!ROW_VIEWS.includes(view as never)) return refused("view");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const refusal = await refusalOfNonSteward(reader, "listMigrationRows", "view");
  if (refusal) return refusal;
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const pageSize = await pageSizeOf(reader, call);
  if (isOutcome(pageSize)) return pageSize;
  const bound = { operation: "listMigrationRows", batch: opened.batch.id, view, pageSize };
  const start = startOf(services, call, bound);
  if (isOutcome(start)) return start;
  const read = await rowsOfBatch(reader, opened.batch.id);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const wanted = read.value.rows
    .filter((row) => view === "all" || (view === "exceptions" ? row.checkResult === "exception" : row.outcome === view))
    .sort(byRowNumber);
  const page = wanted.slice(start, start + pageSize);
  const open = await recordsOpenNow(reader, matchTableOf(opened.batch.fileKind), targetsOf(page));
  if (!open.ok) return problemOfWrite(reader, open.failure);
  const viewer: RowViewer = { hiddenFields: hiddenFieldsOf(await reader.user(), rowTableOf(opened.batch.fileKind)), openTargets: open.value };
  const rows = page.map((row) => rowView(row, opened.batch.status, viewer));
  const nextCursor = nextCursorOf(services, start + pageSize, wanted.length, bound);
  return { kind: "ok", body: { rows, ...(nextCursor ? { nextCursor } : {}) } };
};

const conflict = (detail: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "conflict", detail } });

/** A 409 for a batch that is not in the state the door needs. The refusal is written to the access log first (FR-016); if the log is down the answer says so. */
async function refusedConflict(reader: RegisterReader, operation: string, batchId: string, detail: string, action: "view" | "create" = "create"): Promise<RegisterDoorOutcome> {
  const logged = await refuse(reader.request, operation, action, storeTableOf("migration-batch"), refusal("action_not_allowed"), batchId);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : conflict(detail);
}

/** The recording a change by this door call is written with: the reader, the event outbox and the hub clock. */
const recordingOf = (services: AreaDoorServices, reader: RegisterReader): MigrationRecording => ({ reader, securityEvents: services.securityEvents, now: clock(services) });

const checkMigrationBatch: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const notSteward = await refusalOfNonSteward(reader, "checkMigrationBatch", "create");
  if (notSteward) return notSteward;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  return once(services, call, key.key, async () => {
    const { batch } = opened;
    // A batch is checked while it is staged or being checked; in any other state nothing is read or written.
    if (batch.status === "signed-off") return refusedConflict(reader, "checkMigrationBatch", batch.id, "batch_closed");
    if (batch.status !== "staged" && batch.status !== "checking") return refusedConflict(reader, "checkMigrationBatch", batch.id, "wrong_status");
    const found = await templatesOf(reader);
    if ("refusal" in found) return found.refusal;
    const template = findTemplate(found.templates, String(batch.templateCode));
    if (template === undefined) return unavailable;
    const read = await rowsOfBatch(reader, batch.id);
    if (!read.ok) return problemOfWrite(reader, read.failure);
    const rows = [...read.value.rows].sort(byRowNumber);
    // One audit entry and event for the step, on the batch; the rows it writes are the batch's own working state.
    const user = await reader.user();
    const stepped = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "check", action: "edit", table: "migration-batch", id: batch.id, scope: String(batch.scope), sensitivity: batch.sensitivity as SensitivityLevel,
      call: async () => {
        const progress = await runCheckStep({ reader, user, template, batch, rows });
        return progress.ok ? createSuccessResult({ operation: "checkMigrationBatch", value: progress.value }) : progress.failure;
      },
    });
    if (stepped.status === "failure") return problemOfWrite(reader, stepped);
    if (stepped.value.status !== batch.status) {
      const moved = await reader.request.store.updateRecord("migration-batch", batch.id, batch.version, { status: stepped.value.status });
      if (moved.status !== "success") return problemOfWrite(reader, moved);
    }
    return { kind: "ok", body: stepped.value };
  });
};

const actOnMigrationRow: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const notSteward = await refusalOfNonSteward(reader, "actOnMigrationRow", "create");
  if (notSteward) return notSteward;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const checked = checkedRowAction(call.body);
  if (!checked.ok) return refused(checked.field);
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const rowId = call.route.secondId;
  if (rowId === undefined || !UUID.test(rowId)) return problem("not_found");
  return once(services, call, key.key, async () => {
    const { batch } = opened;
    if (batch.status === "signed-off") return refusedConflict(reader, "actOnMigrationRow", batch.id, "batch_closed");
    if (batch.status !== "checked") return refusedConflict(reader, "actOnMigrationRow", batch.id, "wrong_status");
    const read = await reader.readOne("migration-row", rowId, ROW_FIELDS);
    if (!read.ok) return problemOfWrite(reader, read.failure);
    const row = read.value;
    if (row === undefined || row.migrationBatch !== batch.id) return problem("not_found");
    const action = checked.value;
    if (!actionsOf(row, batch.status).includes(action.action)) return { kind: "problem", problem: { kind: "bad_request", field: "action", detail: "action_not_open" } };
    // The record the steward names is read as the steward: one they may not open and one that does not exist give the same 400.
    const named = recordNamedBy(row.exceptionReason, action);
    if (named !== undefined) {
      if (named.id === undefined) return refused(named.field);
      const table = named.field === "chosenOrganisation" ? "organisation" : matchTableOf(batch.fileKind);
      const target = await reader.readOne(table, named.id, ["id"]);
      if (!target.ok) return problemOfWrite(reader, target.failure);
      if (target.value === undefined) return refused(named.field);
    }
    const user = await reader.user();
    const written = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "act", action: "edit", table: "migration-row", id: row.id, scope: String(batch.scope), sensitivity: batch.sensitivity as SensitivityLevel,
      call: () => reader.request.store.updateRecord("migration-row", row.id, version, actionFields(action, user.hubUserId, clock(services))),
    });
    return written.status === "success" ? { kind: "ok", body: { id: row.id, version: written.value.version } } : problemOfWrite(reader, written);
  });
};

const loadMigrationBatch: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const notSteward = await refusalOfNonSteward(reader, "loadMigrationBatch", "create");
  if (notSteward) return notSteward;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  return once(services, call, key.key, async () => {
    const { batch } = opened;
    const refuseLoad = (detail: string) => refusedConflict(reader, "loadMigrationBatch", batch.id, detail);
    if (batch.status === "signed-off") return refuseLoad("batch_closed");
    if (batch.status !== "checked" && batch.status !== "loading" && batch.status !== "loaded") return refuseLoad("wrong_status");
    const found = await templatesOf(reader);
    if ("refusal" in found) return found.refusal;
    const template = findTemplate(found.templates, String(batch.templateCode));
    if (template === undefined) return unavailable;
    const read = await rowsOfBatch(reader, batch.id);
    if (!read.ok) return problemOfWrite(reader, read.failure);
    const rows = [...read.value.rows].sort(byRowNumber);
    if (rows.some((row) => row.checkResult === "exception" && !row.stewardAction && !row.outcome)) return refuseLoad("exceptions_open");
    if (template.source === "aria-extract" && template.fileKind === "people") {
      // ADR-F033-02: the spreadsheet loads first, so ARIA fills its gaps and never the other way round.
      const batches = await reader.listAll("migration-batch", { fields: ["fileKind", "scope", "status"] }, BATCH_PAGES);
      if (!batches.ok) return problemOfWrite(reader, batches.failure);
      const spreadsheetLoaded = batches.value.rows.some((other) => other.fileKind === "contacts" && other.scope === batch.scope && (other.status === "loaded" || other.status === "signed-off"));
      if (!spreadsheetLoaded) return refuseLoad("spreadsheet_first");
    }
    const progress = await runLoadStep({ reader, user: await reader.user(), template, batch, rows, now: clock(services), securityEvents: services.securityEvents });
    if (!progress.ok) return problemOfWrite(reader, progress.failure);
    if (progress.value.status !== batch.status) {
      const moved = await reader.request.store.updateRecord("migration-batch", batch.id, batch.version, { status: progress.value.status });
      if (moved.status !== "success") return problemOfWrite(reader, moved);
    }
    return { kind: "ok", body: progress.value };
  });
};

const getReconciliationReport: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const refusal = await refusalOfNonSteward(reader, "getReconciliationReport", "view");
  if (refusal) return refusal;
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  // A report is for a batch whose rows are all finished; before that there is nothing to reconcile.
  if (opened.batch.status !== "loaded" && opened.batch.status !== "signed-off") return refusedConflict(reader, "getReconciliationReport", opened.batch.id, "wrong_status", "view");
  const read = await rowsOfBatch(reader, opened.batch.id);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  return { kind: "ok", body: reconciliationOf(opened.batch.id, opened.batch.fileKind, read.value.rows) };
};

const signOffMigrationBatch: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const notSteward = await refusalOfNonSteward(reader, "signOffMigrationBatch", "create");
  if (notSteward) return notSteward;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  return once(services, call, key.key, async () => {
    const { batch } = opened;
    const read = await rowsOfBatch(reader, batch.id);
    if (!read.ok) return problemOfWrite(reader, read.failure);
    const report = reconciliationOf(batch.id, batch.fileKind, read.value.rows);
    const refusedBecause = signOffRefusal(batch.status, report);
    if (refusedBecause !== undefined) return refusedConflict(reader, "signOffMigrationBatch", batch.id, refusedBecause);
    const user = await reader.user();
    const written = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "sign-off", action: "edit", table: "migration-batch", id: batch.id, scope: String(batch.scope), sensitivity: batch.sensitivity as SensitivityLevel,
      call: () => reader.request.store.updateRecord("migration-batch", batch.id, version, signOffFields(report, user.hubUserId, clock(services))),
    });
    return written.status === "success" ? { kind: "ok", body: { id: batch.id, version: written.value.version } } : problemOfWrite(reader, written);
  });
};

const getConflictReport: AreaDoor = async (services, call) => {
  for (const parameter of call.query.keys()) if (!["pageSize", "cursor"].includes(parameter)) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const refusal = await refusalOfNonSteward(reader, "getConflictReport", "view");
  if (refusal) return refusal;
  const opened = await openBatch(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const pageSize = await pageSizeOf(reader, call);
  if (isOutcome(pageSize)) return pageSize;
  const bound = { operation: "getConflictReport", batch: opened.batch.id, pageSize };
  const start = startOf(services, call, bound);
  if (isOutcome(start)) return start;
  const read = await rowsOfBatch(reader, opened.batch.id);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const stored = [...read.value.rows].sort(byRowNumber).flatMap((row) => parsedList<StoredConflictLine>(row.conflicts).map((line) => ({ row: row.id, line })));
  // A line about a hub record the steward may not open now is left out, as a match to it would be (FS-ACC-04).
  const open = await recordsOpenNow(reader, "person", stored.map(({ line }) => line.record));
  if (!open.ok) return problemOfWrite(reader, open.failure);
  const hidden = hiddenFieldsOf(await reader.user(), "person");
  const lines = stored.filter(({ line }) => open.value.has(line.record)).map(({ row, line }) =>
    hidden.includes(line.field)
      ? { ...line, row, spreadsheetValue: null, ariaValue: null, hubValue: null, masked: true }
      : { ...line, row });
  const nextCursor = nextCursorOf(services, start + pageSize, lines.length, bound);
  return { kind: "ok", body: { lines: lines.slice(start, start + pageSize), ...(nextCursor ? { nextCursor } : {}) } };
};

/**
 * Reads the steward's workbook table through CON-07 as the steward (their own drive only) and plans the stage. A file or
 * table that is not in the steward's drive is the same 404 as one that does not exist (FS-ACC-04); a table that is too
 * large or malformed is a 400 naming `file`; anything else fails closed as unavailable.
 */
async function planWorkbook(services: AreaDoorServices, call: AreaDoorCall, template: MappingTemplate, workbook: { path: string; table: string }): Promise<StagePlan | RegisterDoorOutcome> {
  const workbooks = services.access.workbooksFor?.(call.claims, call.requestId);
  if (workbooks === undefined) return unavailable;
  const read = await workbooks.readTable(workbook.path, workbook.table, workbookColumnsFor(template));
  if (read.status === "success") return planWorkbookStage(template, read.value, workbook.path);
  switch (read.error.category) {
    case "not_found": return problem("not_found");
    case "bad_data": return { ok: false, field: "file" };
    default: return unavailable;
  }
}

const startMigrationBatch: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // Who may stage is decided before the request's shape is looked at, so a user who is not a data steward learns
  // nothing about the body from a 400.
  const notSteward = await refusalOfNonSteward(reader, "startMigrationBatch", "create");
  if (notSteward) return notSteward;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const start = checkedBatchStart(call.body);
  if (!start.ok) return refused(start.field);
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  // The proposed scope and level decide the create: a scope the steward does not hold, or a level above their clearance, is 403.
  const decision = decideAction(user, "create", factsOf("migration-batch", { scope: start.value.scope, sensitivity: start.value.sensitivity, responsiblePerson: user.hubUserId }));
  if (!decision.allowed) {
    const logged = await refuse(reader.request, "startMigrationBatch", "create", storeTableOf("migration-batch"), decision);
    return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
  }
  return once(services, call, key.key, async () => {
    const found = await templatesOf(reader);
    if ("refusal" in found) return found.refusal;
    const template = findTemplate(found.templates, start.value.templateCode);
    if (template === undefined) return refused("templateCode");
    const planned = start.value.csv !== undefined
      ? planCsvStage(template, start.value.csv)
      : await planWorkbook(services, call, template, start.value.workbook);
    if ("kind" in planned) return planned;
    const plan = planned;
    if (!plan.ok) return { kind: "problem", problem: { kind: "bad_request", field: plan.field, ...(plan.detail ? { detail: plan.detail } : {}) } };

    const batchId = randomUUID();
    const sets = stageChangeSets(batchId, newBatchFields(template, start.value, plan, user.hubUserId), plan.rows, start.value);
    // The batch is created with no rows counted. If a later part fails, the batch stays at 0 rows and the next steps refuse it.
    const first = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "start", action: "create", table: "migration-batch", id: batchId, scope: start.value.scope, sensitivity: start.value.sensitivity,
      call: () => reader.applyChangeSet(sets[0]),
    });
    if (first.status !== "success") return problemOfWrite(reader, first);
    for (const set of sets.slice(1)) {
      const written = await reader.applyChangeSet(set);
      if (written.status !== "success") return problemOfWrite(reader, written);
    }
    const version = first.value.written.find((write) => write.id === batchId)?.version;
    if (version === undefined) return problem("outcome_unknown");
    const counted = await reader.request.store.updateRecord("migration-batch", batchId, version, { rowCount: plan.rows.length });
    if (counted.status !== "success") return problemOfWrite(reader, counted);
    const views = await openBatch(reader, batchId);
    if ("refusal" in views) return problem("outcome_unknown");
    // A batch just staged holds only unchecked rows, so its counts are known without reading 2,000 rows back (3-second page budget).
    const names = await hubUserNamesOf(reader, [user.hubUserId]);
    if (!names.ok) return problemOfWrite(reader, names.failure);
    const fresh: BatchCounts = { unchecked: plan.rows.length, exceptions: 0, loaded: 0, merged: 0, rejected: 0, pending: 0 };
    return { kind: "ok", body: batchView(views.batch, fresh, names.value(user.hubUserId)), status: 201 };
  });
};

/**
 * A door whose task is not built yet. It still asks the steward question first, so a user who is not a data steward is
 * refused 403 and logged on every migration door from the start (FS-ACC-01), and only a steward is told 501.
 */
const notBuiltYet = (operation: string, action: "view" | "create"): AreaDoor => async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  return (await refusalOfNonSteward(reader, operation, action)) ?? { kind: "not_built" };
};

const NOT_BUILT_YET = Object.fromEntries(
  MIGRATION_ROUTES.map((row) => [row.operation, notBuiltYet(row.operation, row.method === "GET" ? "view" : "create")]),
);

/** The doors of the migration area. A built door replaces its placeholder as its task lands. */
export const MIGRATION_DOORS: Partial<Record<string, AreaDoor>> = {
  ...NOT_BUILT_YET, listMappingTemplates, listMigrationBatches, startMigrationBatch, getMigrationBatch, listMigrationRows, checkMigrationBatch, getConflictReport,
  actOnMigrationRow, loadMigrationBatch, getReconciliationReport, signOffMigrationBatch,
};
