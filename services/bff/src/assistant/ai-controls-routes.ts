// F-019 T029: the hub administrator's AI controls (FR-018, FR-019; data-model §4; contracts/assistant-bff.openapi.yaml).
//
//   GET /api/v1/ai/switch                          readAiSwitch       any hub role
//   PUT /api/v1/ai/switch                          changeAiSwitch     hub_administrator (F-006's grant on configuration)
//   GET /api/v1/ai/field-modes                     listAiFieldModes   any hub role; the rows set so far, at most 500
//   GET /api/v1/ai/field-modes/{table}/{column}    readAiFieldMode    any hub role; `suggest` when no row is set
//   PUT /api/v1/ai/field-modes/{table}/{column}    changeAiFieldMode  hub_administrator; `auto` refused 422
//
// The server has already refused a caller with no hub role (403, logged once by F-006). Everything is read and
// written as the signed-in user, every time; nothing is kept, so a change applies to the next request. A change is
// logged before it is saved, as F-006's settings changes are: if the entry cannot be written nothing is saved. The
// entry holds hashes of the old and new value, never the value (FS-ACC-08). A refusal is logged before the reply.
import { createHash } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { accessOf, decideAction, type RecordFacts } from "../../../../packages/access-model";
import type { AccessLogEntryInput } from "../access/access-log";
import type { AccessSettingsReader } from "../access/access-settings-reader";
import { BFF_DOOR, logRefusal } from "../access/refusal-log";
import { hasOnlyProperties } from "../api/access-request-validation";
import type { RouteOutcome } from "../api/access-settings-routes";
import type { BackendAccessServices } from "../api/me-access-route";
import type { ProblemKind } from "../api/problem";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { UserRecordStore } from "../records/records-gateway";
import { isAiEnabledField } from "./ai-enabled-fields";
import { AI_SWITCH_KEY, readAiSwitch } from "./ai-switch";

/** What every AI control route needs. */
export interface AiControlServices {
  access: BackendAccessServices;
  settingsReader: AccessSettingsReader;
  now?: () => Date;
}

export interface AiControlCall {
  claims: VerifiedClaims;
  requestId: string;
}

/** The longest list the contract allows (`listAiFieldModes` maxItems). */
const MAX_FIELD_MODES = 500;
const FIELD_MODE_FIELDS = ["table", "column", "mode", "approvedBy", "approvedOn"];
const SETTING_TABLE = "srih_setting";
const FIELD_MODE_TABLE = "srih_aifieldmode";

/** The record an AI control change is decided against: hub-wide configuration (F-006 data-model §2). */
const controlTargetOf = (table: string): RecordFacts => ({
  table, kindClass: "configuration", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false,
});

const problem = (kind: ProblemKind, field?: string): RouteOutcome => ({ kind: "problem", problem: kind, field });

/** The SHA-256 of a value as JSON text: the log holds the hash, never the value (F-006 FR-031). */
const valueHash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

/** The records store as the signed-in user, or undefined when the hub holds no store token for them (fail closed). */
function storeAsUser(services: AiControlServices, call: AiControlCall): UserRecordStore | undefined {
  const token = services.access.storeTokenFor(call.claims);
  return token === undefined ? undefined : services.access.gateway.forUser({ reference: call.claims.oid, token }, call.requestId);
}

/**
 * F-006's decision for a change: `edit` on configuration, which only `hub_administrator` holds. Undefined when
 * allowed; otherwise the reply to give, the refusal already logged (403, or 503 when it could not be logged).
 */
async function refusalOfChange(services: AiControlServices, call: AiControlCall, store: UserRecordStore, table: string): Promise<RouteOutcome | undefined> {
  const read = await services.settingsReader.read(store);
  if (read.kind === "store-unavailable") return problem("unavailable");
  const user = accessOf(call.claims.groups, read, call.claims.oid);
  const decision = decideAction(user, "edit", controlTargetOf(table));
  if (decision.allowed) return undefined;
  const logged = await logRefusal(services.access, {
    objectId: call.claims.oid, requestId: call.requestId, action: "settings-change", receipt: decision.receipt, recordTable: table,
  });
  return problem(logged ? "not_allowed" : "log_unavailable");
}

/** Writes the allowed settings-change entry; false when it could not be written (then nothing may be saved). */
async function logChange(services: AiControlServices, call: AiControlCall, table: string, rowId: string | undefined, settingKey: string, oldValue: unknown, newValue: unknown) {
  const entry: AccessLogEntryInput = {
    caller: { objectId: call.claims.oid }, requestId: call.requestId, action: "settings-change", outcome: "allowed", receipt: "action",
    recordTable: table, recordIds: rowId ? [rowId] : [], recordCount: 0, settingKey,
    oldValueHash: valueHash(oldValue), newValueHash: valueHash(newValue),
    detail: `adminRole=hub_administrator;door=${BFF_DOOR};requestId=${call.requestId}`,
  };
  const written = await services.access.accessLog.write(entry);
  return { written, entry };
}

// ----- the AI switch -----

/** GET /api/v1/ai/switch. */
export async function readAiSwitchRoute(services: AiControlServices, call: AiControlCall): Promise<RouteOutcome> {
  const store = storeAsUser(services, call);
  if (!store) return problem("unavailable");
  const read = await readAiSwitch(store);
  if (read.kind === "unavailable") return problem("unavailable");
  return { kind: "reply", body: { enabled: read.enabled, ...(read.row?.modifiedOn ? { changedOn: read.row.modifiedOn } : {}) } };
}

/** PUT /api/v1/ai/switch with `{enabled}`. */
export async function changeAiSwitchRoute(services: AiControlServices, call: AiControlCall, body: unknown): Promise<RouteOutcome> {
  const store = storeAsUser(services, call);
  if (!store) return problem("unavailable");
  // The caller is decided before the input is read, so no input can reach past the decision.
  const refused = await refusalOfChange(services, call, store, SETTING_TABLE);
  if (refused) return refused;
  if (!hasOnlyProperties(body, ["enabled"]) || typeof body.enabled !== "boolean") return problem("bad_request", "enabled");
  const enabled = body.enabled;

  const current = await readAiSwitch(store);
  if (current.kind === "unavailable") return problem("unavailable");
  // The seed holds the row; without one there is nothing to change, and creating a setting is not this route's job.
  if (!current.row) return problem("unavailable");
  const { written, entry } = await logChange(services, call, SETTING_TABLE, current.row.id, AI_SWITCH_KEY, current.enabled, enabled);
  if (!written.written) return problem("log_unavailable");
  const saved = await store.updateRecord("setting", current.row.id, current.row.version, { value: JSON.stringify(enabled) });
  if (saved.status === "failure") {
    await services.access.accessLog.write({ ...entry, outcome: "failed" });
    return problem(saved.error.category === "conflict" ? "conflict" : "unavailable");
  }
  await sendChangeEvent(services, call, written.parts[0].logEntryId, current.row.id);
  const after = await readAiSwitch(store);
  const changedOn = after.kind === "read" ? after.row?.modifiedOn : undefined;
  return { kind: "reply", body: { enabled, ...(changedOn ? { changedOn } : {}) } };
}

/** F-008's `settings-change` event for an allowed change, as F-006's settings routes send it. */
async function sendChangeEvent(services: AiControlServices, call: AiControlCall, logEntryId: string, rowId: string): Promise<void> {
  await services.access.sendEvents({
    logEntryId, partNumber: 1, actingUser: call.claims.oid, action: "settings-change", outcome: "allowed", receipt: "action",
    recordCount: 0, door: BFF_DOOR, requestId: call.requestId, target: { kind: "setting", settingRowId: rowId }, adminRole: "hub_administrator",
  });
}

// ----- the AI field modes -----

/** One field mode as the contract gives it: `auto` is never shown as a mode (it is never set in this build). */
function fieldModeOf(record: StoredRecord): Record<string, unknown> | undefined {
  if (record.mode !== "off" && record.mode !== "suggest") return undefined;
  return {
    table: record.table, column: record.column, mode: record.mode,
    ...(typeof record.approvedBy === "string" ? { approvedBy: record.approvedBy } : {}),
    ...(typeof record.approvedOn === "string" ? { approvedOn: record.approvedOn } : {}),
  };
}

/** The stored row of one field, if one has been set. */
async function fieldModeRow(store: UserRecordStore, table: string, column: string) {
  const listed = await store.listRecords("ai-field-mode", { where: { table, column }, fields: FIELD_MODE_FIELDS, pageSize: 2 });
  if (listed.status === "failure") return "unavailable" as const;
  return listed.value.records.find((record) => record.table === table && record.column === column);
}

/** GET /api/v1/ai/field-modes: every row set so far, in the store's order, at most 500. */
export async function listAiFieldModesRoute(services: AiControlServices, call: AiControlCall): Promise<RouteOutcome> {
  const store = storeAsUser(services, call);
  if (!store) return problem("unavailable");
  const fieldModes: Array<Record<string, unknown>> = [];
  let cursor: string | undefined;
  do {
    const page = await store.listRecords("ai-field-mode", { fields: FIELD_MODE_FIELDS, pageSize: 100, cursor });
    if (page.status === "failure") return problem("unavailable");
    for (const record of page.value.records) {
      const mode = fieldModeOf(record);
      if (mode && fieldModes.length < MAX_FIELD_MODES) fieldModes.push(mode);
    }
    cursor = page.value.nextCursor;
  } while (cursor && fieldModes.length < MAX_FIELD_MODES);
  return { kind: "reply", body: { fieldModes } };
}

/** What a field's mode reads as for a caller that acts on it: the mode, or `unavailable` when it could not be read. */
export type ReadFieldMode = "suggest" | "off" | "unavailable";

/**
 * F-015 CR-F015-05: the mode of one AI field, read as the signed-in user, for code that must act on it (F-015's role
 * suggestions, F-016's confirm). It answers what `readAiFieldModeRoute` answers, without a route in between:
 * `suggest` when no row is set (FS-AIG-02), `off` for an off row. Why `unavailable` is its own answer: a caller that
 * cannot read the setting must show nothing and change nothing, so it fails closed; a field that is not on the
 * AI-enabled list is the same, never `suggest`.
 */
export async function readAiFieldMode(store: UserRecordStore, table: string, column: string): Promise<ReadFieldMode> {
  if (!isAiEnabledField(table, column)) return "unavailable";
  const row = await fieldModeRow(store, table, column);
  if (row === "unavailable") return "unavailable";
  return row !== undefined && fieldModeOf(row)?.mode === "off" ? "off" : "suggest";
}

/** GET /api/v1/ai/field-modes/{table}/{column}: the field's mode, `suggest` when none is set (FS-AIG-02). */
export async function readAiFieldModeRoute(services: AiControlServices, call: AiControlCall, table: string, column: string): Promise<RouteOutcome> {
  if (!isAiEnabledField(table, column)) return problem("bad_request", "column");
  const store = storeAsUser(services, call);
  if (!store) return problem("unavailable");
  const row = await fieldModeRow(store, table, column);
  if (row === "unavailable") return problem("unavailable");
  return { kind: "reply", body: (row && fieldModeOf(row)) ?? { table, column, mode: "suggest" } };
}

/** PUT /api/v1/ai/field-modes/{table}/{column} with `{mode, approverName?}`. */
export async function changeAiFieldModeRoute(
  services: AiControlServices, call: AiControlCall, table: string, column: string, body: unknown,
): Promise<RouteOutcome> {
  const store = storeAsUser(services, call);
  if (!store) return problem("unavailable");
  const refused = await refusalOfChange(services, call, store, FIELD_MODE_TABLE);
  if (refused) return refused;
  if (!isAiEnabledField(table, column)) return problem("bad_request", "column");
  if (!hasOnlyProperties(body, ["mode"], ["approverName"]) || !["off", "suggest", "auto"].includes(String(body.mode))) return problem("bad_request", "mode");
  if (body.approverName !== undefined && (typeof body.approverName !== "string" || body.approverName.length > 200)) return problem("bad_request", "approverName");
  // Manifest decision 1: `auto` is held as a value but never set in this build; naming an approver does not change that.
  if (body.mode === "auto") return problem("auto_not_available");
  const mode = body.mode as "off" | "suggest";

  const row = await fieldModeRow(store, table, column);
  if (row === "unavailable") return problem("unavailable");
  const settingKey = `ai.fieldMode:${table}.${column}`;
  const { written, entry } = await logChange(services, call, FIELD_MODE_TABLE, row?.id === undefined ? undefined : String(row.id), settingKey, row?.mode ?? "suggest", mode);
  if (!written.written) return problem("log_unavailable");
  const approvedOn = (services.now ?? (() => new Date()))().toISOString();
  const fields = { mode, approvedBy: call.claims.oid, approvedOn };
  const saved = row
    ? await store.updateRecord("ai-field-mode", row.id, row.version, fields)
    : await store.createRecord("ai-field-mode", { table, column, scope: "hub-wide", sensitivity: "general", ...fields });
  if (saved.status === "failure") {
    await services.access.accessLog.write({ ...entry, outcome: "failed" });
    return problem(saved.error.category === "conflict" ? "conflict" : "unavailable");
  }
  // An update keeps the row's id; a create returns the new one.
  const rowId = row ? String(row.id) : String((saved.value as { id?: unknown }).id ?? "");
  await sendChangeEvent(services, call, written.parts[0].logEntryId, rowId);
  return { kind: "reply", body: { table, column, ...fields } };
}
