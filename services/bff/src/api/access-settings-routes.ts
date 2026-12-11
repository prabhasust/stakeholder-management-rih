// The access settings routes (T076; FR-012, FR-028, FR-031, FR-034; contracts/access-bff.openapi.yaml
// getAccessSettings, changeAccessSetting, previewAccessSettingsImpact).
//
//   GET  /api/v1/access/settings          the seven rows; hub_administrator only, or the repair group while unusable
//   PUT  /api/v1/access/settings/{key}    one change, decided by decideSettingsChange (AM-08, AM-09, AM-16)
//   POST /api/v1/access/settings/impact   four totals for a proposed change; nothing saved, no breakdown (R-12)
//
// The rows are read as the signed-in user, every time (never cached), so a saved change applies on the next request.
// A refusal is logged by the service identity and sent as access.denied before the reply, like every refusal.
// A normal change is logged before it is saved: if the entry cannot be written nothing is saved (FR-017). A repair is
// saved first and then logged (D5): the hub must be repairable even when the log is down.
import { createHash } from "node:crypto";
import type { ServerResponse } from "node:http";
import {
  accessOf, ACCESS_SETTING_KEYS, COMMITMENT_REMINDERS_KEY, decideSettingsChange, INTERACTION_TYPES_KEY, kindClassOf, previewSettingsImpact, refusal,
  SENSITIVITY_LEVELS, type Decision, type Scope, type SettingsRead,
} from "../../../../packages/access-model";
import { TABLE_NAMES, type TableName } from "../../../../packages/canonical-model/types";
import { storeTableOf } from "../access/access-controlled-records";
import type { AccessLogEntryInput } from "../access/access-log";
import { parsedValue, readAccessSettingRows, settingsReadOfRows, type AccessSettingRow } from "../access/access-settings-reader";
import { BFF_DOOR, logRefusal } from "../access/refusal-log";
import type { VerifiedClaims } from "../auth/token-verifier";
import { hasOnlyProperties } from "./access-request-validation";
import { writeTypesThrough } from "./interaction-type-write-through";
import type { BackendAccessServices } from "./me-access-route";
import type { ProblemKind } from "./problem";

/** A route's answer: a JSON body to send, or a problem (with the key at fault for a 400 or 422). */
export type RouteOutcome =
  | { kind: "reply"; body: unknown }
  | { kind: "problem"; problem: ProblemKind; field?: string };

const problem = (kind: ProblemKind, field?: string): RouteOutcome => ({ kind: "problem", problem: kind, field });

/** The keys the impact preview takes: every access key but the sensitivity levels, which are fixed (contract ImpactRequest). */
const IMPACT_KEYS = ACCESS_SETTING_KEYS.filter((key) => key !== "access.sensitivityLevels");
const COUNTED_SCOPES: readonly Scope[] = ["network", "retail-facing", "hub-wide", "network-and-retail-facing"];

/** The SHA-256 of a setting value as JSON text: the log holds the hash, never the value (FR-031). */
function valueHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

/** The token's groups. F-004 refuses a token without the claim before any route runs, so none is "no group". */
function tokenGroupsOf(claims: VerifiedClaims): readonly string[] {
  return claims.groups ?? [];
}

/**
 * The settings this door changes: the seven access settings, F-016's list of interaction types (CR-F016-02 E) and F-021's
 * commitment reminder schedule (CR-F021-02 C). The last two are not access settings: each has its own check, and neither
 * can give anyone access.
 */
const CHANGEABLE_KEYS: readonly string[] = [...ACCESS_SETTING_KEYS, INTERACTION_TYPES_KEY, COMMITMENT_REMINDERS_KEY];
/** The settings beside the access ones, each kept out of `rows` and the checks on them, with its own row in the view. */
const OTHER_SETTING_KEYS = [INTERACTION_TYPES_KEY, COMMITMENT_REMINDERS_KEY] as const;

/** What one request needs: the rows as the caller may read them, the checked settings and the caller's access. */
interface CallerView {
  rows: AccessSettingRow[];
  /** The row of `interaction.types`, which is not an access setting and so is kept out of `rows` and the checks on them. */
  typesRow?: AccessSettingRow;
  /** The row of `commitment.reminders`, kept apart in the same way. */
  remindersRow?: AccessSettingRow;
  read: SettingsRead;
  user: ReturnType<typeof accessOf>;
}

type CallerStore = ReturnType<BackendAccessServices["gateway"]["forUser"]>;

/** The row of one setting beside the access ones, or undefined when there is none or the store could not be read. */
async function readOtherSettingRow(store: CallerStore, key: (typeof OTHER_SETTING_KEYS)[number]): Promise<AccessSettingRow | undefined> {
  const listed = await store.listRecords("setting", { where: { key }, fields: ["key", "value"], pageSize: 2 });
  if (listed.status === "failure") return undefined;
  const record = listed.value.records[0];
  return record === undefined ? undefined : { id: record.id, version: record.version, key, valueText: record.value };
}

async function readAsCaller(services: BackendAccessServices, claims: VerifiedClaims, requestId: string): Promise<CallerView | undefined> {
  const token = services.storeTokenFor(claims);
  if (token === undefined) return undefined;
  const store = services.gateway.forUser({ reference: claims.oid, token }, requestId);
  const rows = await readAccessSettingRows(store);
  if (rows === undefined) return undefined;
  const read = settingsReadOfRows(rows);
  return {
    rows, typesRow: await readOtherSettingRow(store, INTERACTION_TYPES_KEY), remindersRow: await readOtherSettingRow(store, COMMITMENT_REMINDERS_KEY),
    read, user: accessOf(claims.groups, read, claims.oid),
  };
}

/**
 * The codes of the stored types list, none of which a new list may drop (FR-026: types retire, they are never deleted).
 * Counting every stored code as "in use" needs no read of interactions, so no service identity (plan principle P6), and
 * it fails closed: a code can only be retired. Empty when there is no stored list yet; undefined when the stored value
 * cannot be read as a list, so a list is never accepted on a guess.
 */
function storedTypeCodes(typesRow: AccessSettingRow | undefined): string[] | undefined {
  if (typesRow === undefined) return [];
  const stored = parsedValue(typesRow.valueText);
  if (!Array.isArray(stored)) return undefined;
  return stored.flatMap((type) => (typeof type === "object" && type !== null && typeof (type as { code?: unknown }).code === "string" ? [(type as { code: string }).code] : []));
}

/** Logs the refusal and gives the problem to send: 403, or 503 when the refusal itself could not be logged. */
async function refused(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string,
  action: "read" | "settings-change", receipt: "role" | "action" | "scope" | "sensitivity" | "field",
): Promise<RouteOutcome> {
  const logged = await logRefusal(services, { objectId: claims.oid, requestId, action, receipt, recordTable: "srih_setting" });
  return problem(logged ? "not_allowed" : "log_unavailable");
}

/** Whether the token carries the profile's repair group while the settings are unusable (FR-028, research R-09). */
function mayRepair(view: CallerView, claims: VerifiedClaims, repairGroupId: string | undefined): boolean {
  return view.read.kind === "unusable" && repairGroupId !== undefined && tokenGroupsOf(claims).includes(repairGroupId);
}

/** GET /api/v1/access/settings. An allowed read of configuration is not logged (FR-016 logs record reads only). */
export async function getAccessSettings(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, repairGroupId: string | undefined,
): Promise<RouteOutcome> {
  const view = await readAsCaller(services, claims, requestId);
  if (view === undefined) return problem("unavailable");
  if (!view.user.roles.includes("hub_administrator") && !mayRepair(view, claims, repairGroupId)) {
    return refused(services, claims, requestId, "read", view.user.roles.length === 0 ? "role" : "action");
  }

  const settings: Record<string, unknown> = {};
  const versions: Record<string, string> = {};
  // `interaction.types` is not in this reply: the contract's reply is the seven access settings and no more.
  for (const row of view.rows) {
    const value = parsedValue(row.valueText);
    // A value that is not JSON is never echoed back; the problems list names its key instead.
    if (value !== null) settings[row.key] = value;
    versions[row.key] = row.version;
  }
  const problems = view.read.kind === "unusable" ? view.read.problems : [];
  return { kind: "reply", body: { state: view.read.kind, settings, versions, problems } };
}

/** A settings change within the input limits: the key, the version sent and the new value. */
interface CheckedChange {
  key: string;
  ifMatch: string;
  value: unknown;
}

function checkedChange(key: string, ifMatch: string | undefined, body: unknown): CheckedChange | RouteOutcome {
  if (!CHANGEABLE_KEYS.includes(key)) return problem("bad_request", "key");
  if (ifMatch === undefined || ifMatch === "" || ifMatch.length > 100) return problem("bad_request", "If-Match");
  if (!hasOnlyProperties(body, ["value"])) return problem("bad_request", "value");
  return { key, ifMatch, value: body.value };
}

/**
 * The access decision of a settings change against the settings as they are now: the view and the mode when it is
 * allowed, otherwise the reply to give (a logged refusal, 422 for an incomplete result, 503 when nothing can be read).
 */
async function decideChange(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, repairGroupId: string | undefined, change: CheckedChange,
): Promise<{ view: CallerView; mode: "normal" | "repair" } | RouteOutcome> {
  const view = await readAsCaller(services, claims, requestId);
  if (view === undefined) return problem("unavailable");
  const mode = view.read.kind === "complete" ? "normal" : "repair";
  // The last valid version of the rows is not readable: the change history holds no values. A restore is therefore
  // refused until F-049 builds it (CR-F006-04); only the mapping repair works.
  // The stored codes matter only to a change of the types: none may be dropped, only retired.
  const codesInUse = change.key === INTERACTION_TYPES_KEY ? storedTypeCodes(view.typesRow) : [];
  if (codesInUse === undefined) return problem("unavailable");
  const decision = decideSettingsChange(view.user, tokenGroupsOf(claims), view.read, change.key, change.value, mode, undefined, repairGroupId, codesInUse);
  // A list of types that breaks a rule is a bad request about the value; the 422 is for access settings that would leave the hub unusable.
  if (!decision.allowed && decision.reason === "incomplete" && (OTHER_SETTING_KEYS as readonly string[]).includes(change.key)) return problem("bad_request", "value");
  if (!decision.allowed && decision.reason === "incomplete") return problem("incomplete_settings", decision.field);
  if (!decision.allowed) return refused(services, claims, requestId, "settings-change", decision.receipt);
  return { view, mode };
}

/**
 * The role half of a settings change decision, which needs no input: hub_administrator while the settings are
 * complete, the repair group while they are unusable (AM-10, FR-028), with the same refusal reasons as
 * decideSettingsChange.
 */
function changeRoleDecisionOf(view: CallerView, claims: VerifiedClaims, repairGroupId: string | undefined): Decision {
  if (view.read.kind !== "complete") return mayRepair(view, claims, repairGroupId) ? { allowed: true, receipt: "action" } : refusal("action_not_allowed");
  if (view.user.roles.length === 0) return refusal("no_role");
  return view.user.roles.includes("hub_administrator") ? { allowed: true, receipt: "action" } : refusal("action_not_allowed");
}

/**
 * Before a kept reply to a repeated Idempotency-Key is given, the caller is decided against the current settings
 * first, before the input is checked (pr feedback 2 item 1, pr feedback 3 item 1; FR-008, FR-015), so no input can
 * skip the decision. A refused repeat gets the refusal, logged as usual on every repeat (fail closed). An allowed
 * repeat whose input fails its check gets that 400, never the kept reply. Undefined means allowed with valid input:
 * the kept reply is given, not logged again.
 */
export async function refusalBeforeSettingsReplay(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, repairGroupId: string | undefined,
  key: string, ifMatch: string | undefined, body: unknown,
): Promise<RouteOutcome | undefined> {
  const change = checkedChange(key, ifMatch, body);
  if (!("kind" in change)) {
    const decided = await decideChange(services, claims, requestId, repairGroupId, change);
    return "kind" in decided ? decided : undefined;
  }
  // The input failed its check, so only the role can be decided; the caller is still decided before the 400.
  const view = await readAsCaller(services, claims, requestId);
  if (view === undefined) return problem("unavailable");
  const decision = changeRoleDecisionOf(view, claims, repairGroupId);
  return decision.allowed ? change : refused(services, claims, requestId, "settings-change", decision.receipt);
}

/** PUT /api/v1/access/settings/{key}, the body already read (at most 4,000 characters of JSON). */
export async function changeAccessSetting(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, repairGroupId: string | undefined,
  key: string, ifMatch: string | undefined, body: unknown,
): Promise<RouteOutcome> {
  const change = checkedChange(key, ifMatch, body);
  if ("kind" in change) return change;
  const decided = await decideChange(services, claims, requestId, repairGroupId, change);
  if ("kind" in decided) return decided;
  const { view, mode } = decided;
  const { value } = change;

  const row = key === INTERACTION_TYPES_KEY ? view.typesRow : key === COMMITMENT_REMINDERS_KEY ? view.remindersRow : view.rows.find((candidate) => candidate.key === key);
  // A missing row cannot be updated, so no change is attempted. The version sent goes to the store as it was sent:
  // the store decides whether it is current (F-005 FR-043), and a stale one fails the save and is logged as failed.
  if (row === undefined) return problem("conflict");
  return mode === "normal"
    ? saveNormalChange(services, claims, requestId, row, change.ifMatch, value)
    : saveRepair(services, claims, requestId, row, change.ifMatch, value);
}

async function saveNormalChange(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, row: AccessSettingRow, ifMatch: string, value: unknown,
): Promise<RouteOutcome> {
  const entry: AccessLogEntryInput = {
    caller: { objectId: claims.oid }, requestId, action: "settings-change", outcome: "allowed", receipt: "action",
    recordTable: "srih_setting", recordIds: [row.id], recordCount: 0, settingKey: row.key,
    oldValueHash: valueHash(parsedValue(row.valueText)), newValueHash: valueHash(value),
    detail: `adminRole=hub_administrator;door=${BFF_DOOR};requestId=${requestId}`,
  };
  const written = await services.accessLog.write(entry);
  // FR-017: a change that cannot be recorded is not made.
  if (!written.written) return problem("log_unavailable");

  const saved = await saveRow(services, claims, requestId, row.id, ifMatch, value);
  if (saved.kind !== "saved") {
    // SC-006: the allowed entry is followed by a failed one, as for a record change (withChangeLogged).
    await services.accessLog.write({ ...entry, outcome: "failed" });
    return saved.outcome;
  }
  await services.sendEvents({
    logEntryId: written.parts[0].logEntryId, partNumber: 1, actingUser: claims.oid, action: "settings-change",
    outcome: "allowed", receipt: "action", recordCount: 0, door: BFF_DOOR, requestId,
    target: { kind: "setting", settingRowId: row.id }, adminRole: "hub_administrator",
  });
  // F-034 FR-026: the rows of the interaction types are the one source of truth, so this setting writes through to them.
  if (row.key === INTERACTION_TYPES_KEY) {
    const rows = await writeTypesThrough(services, claims, requestId, value);
    if (rows !== "ok") return problem(rows);
  }
  return { kind: "reply", body: { key: row.key, version: saved.version, takesEffect: "next-request", logEntry: "written" } };
}

async function saveRepair(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, row: AccessSettingRow, ifMatch: string, value: unknown,
): Promise<RouteOutcome> {
  // decideSettingsChange allows two repairs only; a change of the roles row here is the repair group mapping.
  // The entry and the event name the repair with the same `action=` value (data-model section 8, AM-16).
  const repairAction = row.key === "identity.hubGroupRoles" ? "repair_map_group" : "repair_restore";
  const entry: AccessLogEntryInput = {
    caller: { objectId: claims.oid }, requestId, action: "repair", outcome: "allowed", receipt: "action",
    recordTable: "srih_setting", recordIds: [row.id], recordCount: 0, settingKey: row.key,
    oldValueHash: valueHash(parsedValue(row.valueText)), newValueHash: valueHash(value),
    detail: `door=${BFF_DOOR};requestId=${requestId};action=${repairAction}`,
  };
  const saved = await saveRow(services, claims, requestId, row.id, ifMatch, value);
  if (saved.kind !== "saved") {
    // SC-006: a repair that did not happen is logged as failed, never left unlogged.
    await services.accessLog.write({ ...entry, outcome: "failed" });
    return saved.outcome;
  }

  const written = await services.accessLog.write(entry);
  // D5: the repair stands even when its entry cannot be written. The entry is held and written later with
  // lateWrite=true (R-05); if even the queue is full, the row's change history is the durable backstop.
  if (!written.written) {
    const held = services.accessLog.hold(entry).held;
    return { kind: "reply", body: { key: row.key, version: saved.version, takesEffect: "next-request", ...(held ? { logEntry: "held-for-late-write" } : {}) } };
  }
  await services.sendEvents({
    logEntryId: written.parts[0].logEntryId, partNumber: 1, actingUser: claims.oid, action: "repair", outcome: "allowed",
    receipt: "action", recordCount: 0, door: BFF_DOOR, requestId, target: { kind: "setting", settingRowId: row.id },
    repairAction,
  });
  return { kind: "reply", body: { key: row.key, version: saved.version, takesEffect: "next-request", logEntry: "written" } };
}

/** Saves the row as the signed-in user with the version they sent (If-Match); the store refuses a stale one as a conflict. */
async function saveRow(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, rowId: string, ifMatch: string, value: unknown,
): Promise<{ kind: "saved"; version: string } | { kind: "failed"; outcome: RouteOutcome }> {
  const token = services.storeTokenFor(claims);
  if (token === undefined) return { kind: "failed", outcome: problem("unavailable") };
  const store = services.gateway.forUser({ reference: claims.oid, token }, requestId);
  const result = await store.updateRecord("setting", rowId, ifMatch, { value: JSON.stringify(value) });
  if (result.status === "success") return { kind: "saved", version: result.value.version };
  return { kind: "failed", outcome: problem(result.error.category === "conflict" ? "conflict" : "unavailable") };
}

/** Sends a route's JSON reply. Settings and totals change with every saved change, so nothing may keep them. */
// F-014: `status` 201 is the register's create doors' reply (contracts/register-bff.openapi.yaml); every other route 200.
export function sendJson(response: ServerResponse, body: unknown, requestId: string, status: 200 | 201 | 202 = 200): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
  response.setHeader("x-request-id", requestId);
  response.setHeader("cache-control", "no-store");
  response.end(JSON.stringify(body));
}

/** The canonical tables whose records carry a scope and sensitivity: the business records. */
function countedTables(): TableName[] {
  return TABLE_NAMES.filter((table) => kindClassOf(storeTableOf(table)) === "business");
}

/** POST /api/v1/access/settings/impact. Pure preview: nothing is saved or logged as a change. */
export async function previewAccessSettingsImpact(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, body: unknown,
): Promise<RouteOutcome> {
  if (!hasOnlyProperties(body, ["key", "value"])) return problem("bad_request", "value");
  const key = String(body.key);
  if (!(IMPACT_KEYS as readonly string[]).includes(key)) return problem("bad_request", "key");

  const view = await readAsCaller(services, claims, requestId);
  if (view === undefined) return problem("unavailable");
  if (!view.user.roles.includes("hub_administrator")) {
    return refused(services, claims, requestId, "read", view.user.roles.length === 0 ? "role" : "action");
  }
  if (view.read.kind !== "complete") return problem("incomplete_settings", view.read.problems[0].key);
  const proposed = settingsReadOfRows(view.rows.map((row) => row.key === key ? { ...row, valueText: JSON.stringify(body.value) } : row));
  if (proposed.kind !== "complete") return problem("incomplete_settings", proposed.problems[0].key);

  // Every cell is counted by the service identity; one failed count means no totals at all, never a partial sum.
  const recordCounts = [];
  for (const table of countedTables()) {
    for (const scope of COUNTED_SCOPES) {
      for (const sensitivity of SENSITIVITY_LEVELS) {
        const counted = await services.countRecords(table, { scope, sensitivity });
        if (counted.status === "failure") return problem("unavailable");
        recordCounts.push({ scope, sensitivity, count: counted.value });
      }
    }
  }
  const totals = previewSettingsImpact(view.read.settings, proposed.settings, services.impactUsers, recordCounts);
  return { kind: "reply", body: totals };
}
