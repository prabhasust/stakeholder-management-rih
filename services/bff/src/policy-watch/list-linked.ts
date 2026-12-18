// F-045 T063 (FR-009, FS-REG-09, FS-POS-02, US2-5; contracts/policy-watch-bff.openapi.yaml `listLinkedWatchItems`): the watch items linked to one
// issue or one person, for the issue page and the person page.
//   - The issue or person is read as the caller first: one they may not open is exactly a missing one (404).
//   - Only active links are listed, newest first, 100 at most (`moreNotShown` when cut); a watch item the caller may not open is not in the
//     read at all, so it is absent. Nothing is written, nothing is logged and no receipt is read (CON-16 is never called here).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { problemOfStoreFailure } from "../api/register-problems";
import { createRegisterReader } from "../register/register-reads";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";
import { LIST_ROW_FIELDS, watchItemFieldsOf } from "./watch-item-view";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOST_LISTED = 100;
/** A link's artefact is used only as the id of a watch item that is then read as the caller (see suggestion-reads.ts). */
const ARTEFACT_IS_AN_ID_READ_NEXT = { artefactsAreCommitmentIds: true };

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });

/** The watch item ids of the active links, newest link first, each id once. */
function newestFirst(links: readonly StoredRecord[], idField: "artefact" | "watchItem"): string[] {
  const ordered = [...links].sort((a, b) => String(b.createdOn ?? "").localeCompare(String(a.createdOn ?? "")) || a.id.localeCompare(b.id));
  return [...new Set(ordered.flatMap((row) => (typeof row[idField] === "string" ? [row[idField] as string] : [])))];
}

export async function listLinkedWatchItemsDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const { recordKind, recordId } = call.route;
  if (recordKind !== "issues" && recordKind !== "people") return refused("recordKind");
  if (recordId === undefined || !UUID.test(recordId)) return refused("recordId");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return { kind: "problem", problem: { kind: "unavailable" } };
  // Reading writes no access-log entry (FR-014, data-model section 7); reads that gather rows write none of their own.
  reader.request.gathered = [];
  const failureOf = (failure: Parameters<typeof problemOfStoreFailure>[0]): RegisterDoorOutcome =>
    ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });

  const id = recordId.toLowerCase();
  const target = await reader.readOne(recordKind === "issues" ? "issue" : "person", id, ["scope"]);
  if (!target.ok) return failureOf(target.failure);
  if (target.value === undefined) return { kind: "problem", problem: { kind: "not_found" } };

  const links = recordKind === "issues"
    ? await reader.listAll("watch-item-issue", { where: { issue: id }, fields: ["watchItem", "createdOn"] })
    : await reader.listAll("link", { where: { person: id }, fields: ["artefact", "createdOn"] }, undefined, ARTEFACT_IS_AN_ID_READ_NEXT);
  if (!links.ok) return failureOf(links.failure);
  const itemIds = newestFirst(links.value.rows, recordKind === "issues" ? "watchItem" : "artefact");
  if (itemIds.length === 0) return { kind: "ok", body: { items: [], moreNotShown: false } };

  // One read for every candidate (in batches of the store's limit); an id that is not a watch item, or that the caller may not open, is not returned.
  const items = await reader.listIn("watch-item", "id", itemIds, { fields: [...LIST_ROW_FIELDS] });
  if (!items.ok) return failureOf(items.failure);
  const now = (services.now ?? (() => new Date()))();
  const byId = new Map(items.value.flatMap((row) => { const fields = watchItemFieldsOf(row, now); return fields === undefined ? [] : [[row.id, fields] as const]; }));
  const shown = itemIds.flatMap((itemId) => byId.get(itemId) ?? []);
  return { kind: "ok", body: { items: shown.slice(0, MOST_LISTED), moreNotShown: shown.length > MOST_LISTED } };
}
