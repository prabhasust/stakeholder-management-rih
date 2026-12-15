// The role lens on a paged list of records (F-015 FR-004, FR-009, CR-F015-02 A; research R-06). Reads as the signed-in user
// through F-006, in the request the door already holds, so every row and link was checked and nothing here can see more.
//
// The matching set is worked out first: the links that hold each chosen role (at most 50 pages of 100 per role), kept when
// the person on the link is one the user may open (RS-03: a link is as strict as both its ends), and the artefact ids they
// name, the two roles intersected (I-LENS-1). The door then keeps the rows of its own list that are in that set, and cuts
// the page after that, so one order covers the whole list and paging comes after the lens.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { TableName } from "../../../../packages/canonical-model/types";
import { listRecords } from "../access/access-reads";
import type { AccessRequest } from "../access/access-request";
import { readLensInput, type LensInputResult, type RoleLensChoice } from "./lens-input";
import { storedRoleOf, type StoredRole } from "./lens-choices";

/** The six record types a lens applies to (FR-004). */
export const LENS_RECORD_TABLES: readonly string[] = ["interaction", "issue", "commitment", "risk", "document", "position"];

/** Pages of 100 read for a list, and for the links of each chosen role, so a lens never reads without end (R-06). */
export const MOST_LENS_PAGES = 50;
const STORE_PAGE = 100;

export type Read<T> = { ok: true; value: T } | { ok: false; failure: ConnectorFailureResult };
const failed = (failure: ConnectorFailureResult): { ok: false; failure: ConnectorFailureResult } => ({ ok: false, failure });

/** Rows of one query, following the store's pages up to `maxPages`; `complete` is false when the pages ran out first. */
export async function readPages(
  request: AccessRequest, table: TableName, query: ListQuery, maxPages: number,
): Promise<Read<{ rows: StoredRecord[]; complete: boolean }>> {
  const rows: StoredRecord[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < maxPages; page += 1) {
    const listed = await listRecords(request, table, { ...query, pageSize: STORE_PAGE, cursor });
    if (listed.status === "failure") return failed(listed);
    rows.push(...listed.value.records);
    cursor = listed.value.nextCursor;
    if (cursor === undefined) return { ok: true, value: { rows, complete: true } };
  }
  return { ok: true, value: { rows, complete: false } };
}

/** The lens as sent, checked against the role list: a role of the wrong side, or no role, is refused naming the parameter. */
export async function checkedLens(request: AccessRequest, sent: Record<string, string>): Promise<Read<LensInputResult>> {
  const read = await readPages(request, "role", { fields: ["name", "side", "active", "order"] }, MOST_LENS_PAGES);
  if (!read.ok) return read;
  const roles = read.value.rows.map(storedRoleOf).filter((role): role is StoredRole => role !== undefined);
  return { ok: true, value: readLensInput(sent, roles) };
}

/** The ids in a list of values that name a person the signed-in user may open. */
export async function openablePeople(request: AccessRequest, personIds: readonly string[]): Promise<Read<Set<string>>> {
  const open = new Set<string>();
  const unique = [...new Set(personIds)];
  for (let start = 0; start < unique.length; start += STORE_PAGE) {
    const read = await readPages(request, "person", { fields: ["fullName"], includeArchived: true, whereIn: { field: "id", values: unique.slice(start, start + STORE_PAGE) } }, 1);
    if (!read.ok) return read;
    for (const row of read.value.rows) open.add(row.id);
  }
  return { ok: true, value: open };
}

/** The ids of the records one chosen role is held on, through links the user may open. */
async function recordsHoldingRole(request: AccessRequest, role: string): Promise<Read<{ ids: Set<string>; complete: boolean }>> {
  const links = await readPages(request, "link", { where: { role }, fields: ["artefact", "person", "role"] }, MOST_LENS_PAGES);
  if (!links.ok) return links;
  const people = await openablePeople(request, links.value.rows.map((link) => String(link.person ?? "")).filter((id) => id !== ""));
  if (!people.ok) return people;
  const ids = new Set<string>();
  for (const link of links.value.rows) {
    if (typeof link.artefact === "string" && people.value.has(String(link.person))) ids.add(link.artefact.toLowerCase());
  }
  return { ok: true, value: { ids, complete: links.value.complete } };
}

/** The records that match the lens (I-LENS-1), and whether every link was read. A lens with no role matches everything: null. */
export async function recordsMatchingLens(request: AccessRequest, lens: RoleLensChoice): Promise<Read<{ ids: Set<string> | null; complete: boolean }>> {
  const sets: Array<Set<string>> = [];
  let complete = true;
  for (const role of [lens.internalRole, lens.externalRole]) {
    if (role === null) continue;
    const held = await recordsHoldingRole(request, role);
    if (!held.ok) return held;
    complete &&= held.value.complete;
    sets.push(held.value.ids);
  }
  if (sets.length === 0) return { ok: true, value: { ids: null, complete } };
  const [first, ...others] = sets;
  return { ok: true, value: { ids: new Set([...first].filter((id) => others.every((other) => other.has(id)))), complete } };
}

/**
 * The page after the place a cursor names, from the rows kept by the lens. The cursor holds the id of the last row shown:
 * a row that has left the list between two pages makes it unknown, and the page is refused (`unknownCursor`).
 */
export function pageAfter<Row extends { id: string }>(kept: readonly Row[], afterId: string | undefined, pageSize: number): { rows: Row[]; lastId?: string; more: boolean } | "unknownCursor" {
  let start = 0;
  if (afterId !== undefined) {
    const at = kept.findIndex((row) => row.id === afterId);
    if (at < 0) return "unknownCursor";
    start = at + 1;
  }
  const rows = kept.slice(start, start + pageSize);
  return { rows, lastId: rows.at(-1)?.id, more: start + pageSize < kept.length };
}
