// F-022 T029 (FR-005, FR-007; research R-10, R-11): the issues a viewer may open that match a filter or a keyword, in list order.
// Everything is read as the signed-in user, so an issue, or a link, they may not open is neither listed nor counted.
// Keyword search is over the title and the state of play and nothing else (meaning search is F-028's, NFR-DAT-10). A state of play
// the viewer's settings mask is null in the row, so it is never matched.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { issueIdsWithRole } from "../links/roles-of-links";
import type { RegisterReader, RowsRead } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { ISSUE_CARD_FIELDS } from "./issue-views";

export interface IssueFilters {
  issueType?: string;
  status?: string;
  stakeholderRole?: string;
  clientRole?: string;
  keyword?: string;
}

/** Newest change first, then by id, so a page boundary never repeats or skips a row. */
const inListOrder = (rows: readonly StoredRecord[]): StoredRecord[] =>
  [...rows].sort((first, second) => String(second.modifiedOn ?? "").localeCompare(String(first.modifiedOn ?? "")) || first.id.localeCompare(second.id));

const hasWord = (row: StoredRecord, word: string): boolean =>
  [row.title, row.stateOfPlay].some((text) => typeof text === "string" && text.toLowerCase().includes(word));

/**
 * The rows that have a link the viewer may open with this role. A link counts only with its person: the page shows no link whose
 * person the viewer cannot open, so the filter must not find an issue by one (that would say a hidden person is there).
 */
export async function withRole(reader: RegisterReader, rows: readonly StoredRecord[], roleId: string): Promise<ReadResult<StoredRecord[]>> {
  const links = await reader.listIn("link", "artefact", rows.map((row) => row.id), { fields: ["artefact", "role", "person"] });
  if (!links.ok) return links;
  const withRoleHeld = links.value.filter((link) => link.role === roleId);
  if (withRoleHeld.length === 0) return { ok: true, value: [] };
  const people = await reader.listIn("person", "id", withRoleHeld.map((link) => String(link.person)), { fields: ["personType"], includeArchived: true });
  if (!people.ok) return people;
  const openable = new Set(people.value.map((person) => person.id));
  const wanted = issueIdsWithRole(withRoleHeld.filter((link) => openable.has(String(link.person))).map((link) => ({ artefact: String(link.artefact), role: link.role })), roleId);
  return { ok: true, value: rows.filter((row) => wanted.has(row.id)) };
}

/** Every matching issue, in list order, and whether the read reached the end of what the viewer may open. */
export async function matchingIssues(reader: RegisterReader, filters: IssueFilters): Promise<ReadResult<RowsRead>> {
  const where: Record<string, string> = {};
  if (filters.issueType !== undefined) where.issueType = filters.issueType;
  if (filters.status !== undefined) where.status = filters.status;
  const read = await reader.listAll("issue", { where, fields: ISSUE_CARD_FIELDS, pageSize: 100 });
  if (!read.ok) return read;
  let rows = read.value.rows;
  const word = filters.keyword?.toLowerCase();
  if (word !== undefined) rows = rows.filter((row) => hasWord(row, word));
  for (const roleId of [filters.stakeholderRole, filters.clientRole]) {
    if (roleId === undefined || rows.length === 0) continue;
    const kept = await withRole(reader, rows, roleId);
    if (!kept.ok) return kept;
    rows = kept.value;
  }
  return { ok: true, value: { rows: inListOrder(rows), complete: read.value.complete } };
}
