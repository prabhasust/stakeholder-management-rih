// F-033 T074 (FR-030 to FR-033; contracts/migration-bff.openapi.yaml): the three export doors.
//   GET  /exports/lists     listExportableLists    which lists the user may export now (drives the Export button)
//   POST /exports           exportListToExcel      write the rows of a list the user sees into their own workbook for it
//   POST /exports/refresh   refreshListWorkbook    rewrite the user's own workbook for a list, only when the user asks
// Who may export is F-006's rule (the Export column of FS 2.2), asked of a probe record in the user's own first scope, so the list a
// user is offered and the export they are allowed are one decision. A refusal is logged and answered 403. The workbook is always
// the user's own and its path is made here from the setting's folder and the list id; the caller never sends a path. A change takes
// an Idempotency-Key and is served once. Nothing here is scheduled and no token is kept (FR-033).
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import type { AreaDoor, AreaDoorCall, AreaDoorServices } from "../api/area-doors";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { clock, keyOf, once, problem, problemOfWrite, readyReader, refused, unavailable } from "../api/register-write-doors";
import { MIGRATION_SETTING_KEYS, readMigrationSettings } from "../migration/migration-settings";
import type { RegisterReader } from "../register/register-reads";
import { EXPORT_LISTS, type ExportList } from "./export-lists";
import { checkedExportBody, readBackQuery, runExport } from "./export-step";
import type { UserWorkbooks } from "./workbooks-gateway";

/** Whether the user's role and scope let them export the list at all: F-006's decision on a general record in their own scope. */
function mayExport(user: UserAccess, list: ExportList): ReturnType<typeof decideAction> {
  return decideAction(user, "export", factsOf(list.table, { scope: user.scopes[0] ?? "none", sensitivity: "general", responsiblePerson: user.hubUserId }));
}

/** The 403 for a user who may not export the list, logged first (a log that is down is told as such). */
async function refusalOfExport(reader: RegisterReader, operation: string, list: ExportList): Promise<RegisterDoorOutcome | undefined> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const decision = mayExport(user, list);
  if (decision.allowed) return undefined;
  const logged = await refuse(reader.request, operation, "export", storeTableOf(list.table), decision);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
}

/** The folder the user's workbooks are in: the setting, or `SRIH exports`. */
async function folderOf(reader: RegisterReader): Promise<string | RegisterDoorOutcome> {
  const read = await reader.readSettingText(MIGRATION_SETTING_KEYS.workbookFolder);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  return readMigrationSettings(read.value === undefined ? [] : [{ key: MIGRATION_SETTING_KEYS.workbookFolder, value: read.value }]).workbookFolder;
}

const isOutcome = (value: unknown): value is RegisterDoorOutcome => typeof value === "object" && value !== null && "kind" in value;

/** A door that takes no query string: any property is refused by name. */
function noQuery(call: AreaDoorCall): RegisterDoorOutcome | undefined {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

const listExportableLists: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  return { kind: "ok", body: { lists: EXPORT_LISTS.filter((list) => mayExport(user, list).allowed).map((list) => list.listId) } };
};

interface DoorParts { reader: RegisterReader; workbooks: UserWorkbooks; folder: string }

/** The reader, the user's workbooks and the folder, for a change door; or the outcome to answer instead. */
async function partsOf(services: AreaDoorServices, call: AreaDoorCall, list: ExportList, operation: string): Promise<DoorParts | { refusal: RegisterDoorOutcome }> {
  const reader = await readyReader(services, call);
  if (!reader) return { refusal: unavailable };
  const refusal = await refusalOfExport(reader, operation, list);
  if (refusal) return { refusal };
  const workbooks = services.access.workbooksFor?.(call.claims, call.requestId);
  if (workbooks === undefined) return { refusal: unavailable };
  const folder = await folderOf(reader);
  return isOutcome(folder) ? { refusal: folder } : { reader, workbooks, folder };
}

const exportListToExcel: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const checked = checkedExportBody(call.body, "export");
  if (!checked.ok) return checked.outcome;
  const input = checked.value;
  const parts = await partsOf(services, call, input.list, "exportListToExcel");
  if (!("reader" in parts)) return parts.refusal;
  return once(services, call, key.key, () => runExport({ ...parts, now: clock(services), input, refreshed: false }));
};

const refreshListWorkbook: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const checked = checkedExportBody(call.body, "refresh");
  if (!checked.ok) return checked.outcome;
  const parts = await partsOf(services, call, checked.value.list, "refreshListWorkbook");
  if (!("reader" in parts)) return parts.refusal;
  return once(services, call, key.key, async () => {
    // The filters and sort come back from the user's own workbook and are checked like a new request.
    const back = await readBackQuery(parts.workbooks, parts.folder, checked.value.list);
    if (!back.ok) return back.outcome;
    // A refresh replaces the list, so it runs only when the user has confirmed the warning (P-07).
    if (!checked.value.confirmReplace) return { kind: "problem", problem: { kind: "conflict", detail: "refresh_overwrites" } } as const;
    return runExport({ ...parts, now: clock(services), input: { ...checked.value, query: back.value }, refreshed: true });
  });
};

export const EXPORT_DOORS: Partial<Record<string, AreaDoor>> = { listExportableLists, exportListToExcel, refreshListWorkbook };
