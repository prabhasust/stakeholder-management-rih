// F-034 FR-026 (decision under DLG-001, pr feedback 1): the `srih_interactiontypes` rows are the one source of truth. A change
// made at F-016's setting door (`PUT /api/v1/access/settings/interaction.types`) is written through to the rows once the
// setting is saved: a new code adds its row, a renamed or retired one changes its row, and a code taken out of the list
// retires its row (a row is never deleted). The rows-to-setting half is in register/interaction-type-setting.ts.
// Each row write is logged first, with its old and new values, and sends `admin.action`, like every F-034 change (CR-02, CR-05).
import { randomUUID } from "node:crypto";
import { storeTableOf } from "../access/access-controlled-records";
import type { AccessLogEntryInput } from "../access/access-log";
import { BFF_DOOR, entryDetailOf } from "../access/refusal-log";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { BackendAccessServices } from "./me-access-route";

interface TypeEntry { code: string; name: string; internalOnly: boolean; active: boolean }
interface TypeRow { id: string; version: string; entry: TypeEntry }

const ROW_FIELDS = ["code", "name", "internalOnly", "active"];

const entriesOf = (value: unknown): TypeEntry[] => (Array.isArray(value) ? value : []).flatMap((member): TypeEntry[] => (
  typeof member?.code === "string" && typeof member.name === "string"
    ? [{ code: member.code, name: member.name, internalOnly: member.internalOnly === true, active: member.active !== false }]
    : []));

/** What to write for each type of the new list, given the rows now stored: a create, an update, or nothing. */
function changesOf(types: readonly TypeEntry[], rows: ReadonlyMap<string, TypeRow>): Array<{ kind: "create" | "update"; row?: TypeRow; fields: Record<string, unknown>; before?: Record<string, unknown> }> {
  const listed = new Set(types.map((type) => type.code));
  const changes: ReturnType<typeof changesOf> = [];
  for (const type of types) {
    const row = rows.get(type.code);
    if (row === undefined) { changes.push({ kind: "create", fields: { ...type } }); continue; }
    const fields: Record<string, unknown> = {};
    const before: Record<string, unknown> = {};
    for (const field of ["name", "internalOnly", "active"] as const) {
      if (row.entry[field] !== type[field]) { fields[field] = type[field]; before[field] = row.entry[field]; }
    }
    if (Object.keys(fields).length > 0) changes.push({ kind: "update", row, fields, before });
  }
  // A type taken out of the list is retired, never deleted (FR-006).
  for (const row of rows.values()) if (!listed.has(row.entry.code) && row.entry.active) changes.push({ kind: "update", row, fields: { active: false }, before: { active: true } });
  return changes;
}

/**
 * Writes the new list through to the rows as the signed-in user. "ok" when the rows are in step; "log_unavailable" when an
 * entry could not be written (that row is then not changed); "unavailable" when the store failed.
 */
export async function writeTypesThrough(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, value: unknown,
): Promise<"ok" | "log_unavailable" | "unavailable"> {
  const token = services.storeTokenFor(claims);
  if (token === undefined) return "unavailable";
  const store = services.gateway.forUser({ reference: claims.oid, token }, requestId);
  const read = await store.listRecords("interaction-type", { fields: ROW_FIELDS, pageSize: 100 });
  if (read.status !== "success") return "unavailable";
  const rows = new Map(read.value.records.map((record): [string, TypeRow] => [String(record.code), {
    id: record.id, version: String(record.version),
    entry: { code: String(record.code), name: String(record.name), internalOnly: record.internalOnly === true, active: record.active !== false },
  }]));
  const table = storeTableOf("interaction-type");
  for (const change of changesOf(entriesOf(value), rows)) {
    const id = change.row?.id ?? randomUUID();
    const action = change.kind === "create" ? "create" : "edit";
    const entry: AccessLogEntryInput = {
      caller: { objectId: claims.oid }, requestId, action, outcome: "allowed", receipt: "action", recordTable: table, recordIds: [id], recordCount: 1,
      detail: entryDetailOf(requestId, "hub_administrator"),
      ...(change.before === undefined ? {} : { oldValue: JSON.stringify(change.before) }), newValue: JSON.stringify(change.fields),
    };
    const written = await services.accessLog.write(entry);
    if (!written.written) return "log_unavailable";
    const result = change.kind === "create"
      ? await store.createRecord("interaction-type", change.fields, id)
      : await store.updateRecord("interaction-type", id, change.row!.version, change.fields);
    if (result.status !== "success") {
      await services.accessLog.write({ ...entry, outcome: "failed" });
      return "unavailable";
    }
    await services.sendEvents({
      logEntryId: written.parts[0].logEntryId, partNumber: 1, actingUser: claims.oid, action, outcome: "allowed", receipt: "action",
      recordCount: 1, door: BFF_DOOR, requestId, adminRole: "hub_administrator", adminAction: action,
      target: { kind: "records", records: [{ table, id, scope: "hub-wide", sensitivity: "general" }] },
    });
  }
  return "ok";
}
