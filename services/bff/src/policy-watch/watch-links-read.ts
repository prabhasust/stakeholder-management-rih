// F-045 T060, T062 (FR-008, FR-009; data-model.md sections 1.2 to 1.4): the active links of one watch item, as the viewer may open them.
// A link is shown only when the viewer may open both its ends: a person or issue the store hides from them is read as missing, so the
// link is left out and never counted (FS-ACC-04). Each read is one request for every link of the item (none when there is nothing to ask).
//   - a person link is an `srih_link` row whose artefact is the item; it shows `suggestion` when an accepted decision row names it, else `by_hand`;
//   - an issue link is an `srih_watchitemissue` row, which keeps its own `linkSource`.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { isOpenIssue } from "../issues/issue-status";

/** The contract's WatchLinkView: a person with the role they were linked in, or an issue. */
export interface WatchLinkView {
  linkId: string;
  version: string;
  linkSource: "suggestion" | "by_hand";
  person?: { personId: string; fullName: string; positionTitle?: string; organisationName: string };
  roleName?: string;
  issue?: { issueId: string; title: string; issueStatus: "open" | "closed" };
}

/** The most links the contract lists on one item. */
export const MOST_LINKS = 100;

// See suggestion-reads.ts: a link's artefact is used here only as the id of the watch item that was asked for.
const ARTEFACT_IS_AN_ID_READ_NEXT = { artefactsAreCommitmentIds: true };

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const idsOf = (rows: readonly StoredRecord[], field: string): string[] => [...new Set(rows.flatMap((row) => (typeof row[field] === "string" ? [row[field] as string] : [])))];
const byId = (rows: readonly StoredRecord[]): Map<string, StoredRecord> => new Map(rows.map((row) => [row.id, row]));

/** `listIn` for a list that may be empty: no ids, no request. */
async function readIn(reader: RegisterReader, table: Parameters<RegisterReader["listIn"]>[0], ids: string[], fields: string[]): Promise<ReadResult<StoredRecord[]>> {
  return ids.length === 0 ? { ok: true, value: [] } : reader.listIn(table, "id", ids, { fields });
}

export async function readWatchLinks(reader: RegisterReader, itemId: string): Promise<ReadResult<WatchLinkView[]>> {
  const personLinks = await reader.listAll("link", { where: { artefact: itemId }, fields: ["person", "role"] }, undefined, ARTEFACT_IS_AN_ID_READ_NEXT);
  if (!personLinks.ok) return personLinks;
  const issueLinks = await reader.listAll("watch-item-issue", { where: { watchItem: itemId }, fields: ["issue", "linkSource"] });
  if (!issueLinks.ok) return issueLinks;
  if (personLinks.value.rows.length === 0 && issueLinks.value.rows.length === 0) return { ok: true, value: [] };

  const decisions = await reader.listAll("watch-decision", { where: { watchItem: itemId }, fields: ["link", "outcome"] });
  if (!decisions.ok) return decisions;
  const suggestedLinks = new Set(decisions.value.rows.filter((row) => row.outcome === "accepted").flatMap((row) => (typeof row.link === "string" ? [row.link] : [])));

  const people = await readIn(reader, "person", idsOf(personLinks.value.rows, "person"), ["fullName", "positionTitle", "organisation"]);
  if (!people.ok) return people;
  const organisations = await readIn(reader, "organisation", idsOf(people.value, "organisation"), ["name"]);
  if (!organisations.ok) return organisations;
  const roles = await readIn(reader, "role", idsOf(personLinks.value.rows, "role"), ["name"]);
  if (!roles.ok) return roles;
  const issues = await readIn(reader, "issue", idsOf(issueLinks.value.rows, "issue"), ["title", "status"]);
  if (!issues.ok) return issues;

  const personOf = byId(people.value);
  const organisationOf = byId(organisations.value);
  const roleOf = byId(roles.value);
  const issueOf = byId(issues.value);

  const views: WatchLinkView[] = [];
  for (const row of personLinks.value.rows) {
    const person = personOf.get(text(row.person));
    const role = roleOf.get(text(row.role));
    if (person === undefined || role === undefined) continue;
    views.push({
      linkId: row.id, version: String(row.version), linkSource: suggestedLinks.has(row.id) ? "suggestion" : "by_hand",
      person: {
        personId: person.id, fullName: text(person.fullName), ...(text(person.positionTitle) === "" ? {} : { positionTitle: text(person.positionTitle) }),
        organisationName: text(organisationOf.get(text(person.organisation))?.name),
      },
      roleName: text(role.name),
    });
  }
  for (const row of issueLinks.value.rows) {
    const issue = issueOf.get(text(row.issue));
    if (issue === undefined) continue;
    views.push({
      linkId: row.id, version: String(row.version), linkSource: row.linkSource === "suggestion" ? "suggestion" : "by_hand",
      issue: { issueId: issue.id, title: text(issue.title), issueStatus: isOpenIssue(text(issue.status)) ? "open" : "closed" },
    });
  }
  return { ok: true, value: views.slice(0, MOST_LINKS) };
}
