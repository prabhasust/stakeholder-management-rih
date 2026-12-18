// F-022 T036, T037 (FR-011, FR-012, FR-014, FR-018, FR-019, FR-023; data-model sections 3 and 4; contract PositionCard, PositionView): the
// message library as one signed-in user may see it. Everything is read as that user (F-006), so a never-approved position, and a draft or
// in-review version, that the user may not open is neither returned nor counted, and nothing here can give it away. The card, filter and
// search values are those of data-model section 3. Plain data in, plain data out; the doors are in api/position-doors.ts.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { withRole } from "../issues/issue-list";
import { linkedPeopleOf } from "../issues/issue-page";
import { textOrNull } from "../issues/issue-views";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import {
  cardValuesOf, openVersionMarkerOf, reviewOverdueOf, viewerStatusOf, type OpenVersionMarker, type ViewerStatus,
} from "./viewer-status";

export const POSITION_FIELDS = [
  "title", "positionType", "issue", "currentApprovedVersion", "status", "approver", "nextReviewDate", "responsiblePerson", "scope",
  "sensitivity", "retiredBy", "retiredOn",
];
export const VERSION_FIELDS = [
  "position", "versionNumber", "body", "proposedTitle", "proposedType", "proposedIssue", "status", "authors", "submittedBy", "submittedOn",
  "submissionNumber", "approvedBy", "approvedOn", "returnComment", "returnKind", "returnedBy", "returnedOn",
];

/** One position and the versions of it the viewer may open. */
export interface LibraryEntry { position: StoredRecord; versions: StoredRecord[] }

const isOpen = (version: StoredRecord) => version.status === "draft" || version.status === "in-review";

/** Every position the viewer may open, each with the versions they may open (the store drops the rest), and whether all were read. */
export async function readLibrary(reader: RegisterReader): Promise<ReadResult<{ entries: LibraryEntry[]; complete: boolean }>> {
  const positions = await reader.listAll("position", { fields: POSITION_FIELDS, pageSize: 100 });
  if (!positions.ok) return positions;
  const ids = positions.value.rows.map((row) => row.id);
  const versions = ids.length === 0 ? { ok: true as const, value: [] as StoredRecord[] } : await reader.listIn("position-version", "position", ids, { fields: VERSION_FIELDS });
  if (!versions.ok) return versions;
  const entries = positions.value.rows.map((position) => ({ position, versions: versions.value.filter((version) => version.position === position.id) }));
  return { ok: true, value: { entries, complete: positions.value.complete } };
}

// ----- one card -----

export interface PositionCard {
  id: string; title: string; positionType: string; issue: { id: string; title: string } | null; viewerStatus: ViewerStatus;
  openVersion?: OpenVersionMarker; nextReviewDate: string | null; reviewOverdue: boolean; sensitivity: string;
}

const dayOf = (value: unknown): string | null => textOrNull(value)?.slice(0, 10) ?? null;

/** The issues of these entries the viewer may open, by id. An issue they may not open is no sign that one exists (null on a card). */
export async function visibleIssuesOf(reader: RegisterReader, entries: readonly LibraryEntry[]): Promise<ReadResult<Map<string, string>>> {
  const ids = [...new Set(entries.flatMap((entry) => [entry.position.issue, ...entry.versions.map((version) => version.proposedIssue)])
    .filter((id): id is string => typeof id === "string"))];
  const titles = new Map<string, string>();
  if (ids.length === 0) return { ok: true, value: titles };
  const read = await reader.listIn("issue", "id", ids, { fields: ["title"] });
  if (!read.ok) return read;
  for (const issue of read.value) titles.set(issue.id, String(issue.title ?? ""));
  return { ok: true, value: titles };
}

export function cardOf(entry: LibraryEntry, issues: ReadonlyMap<string, string>, now: Date): PositionCard {
  const { position, versions } = entry;
  const shown = cardValuesOf(position.status, position, versions);
  const issueId = typeof shown.issue === "string" ? shown.issue : undefined;
  const marker = openVersionMarkerOf(position.status, versions);
  return {
    id: position.id, title: String(shown.title ?? ""), positionType: String(shown.positionType ?? ""),
    issue: issueId !== undefined && issues.has(issueId) ? { id: issueId, title: issues.get(issueId)! } : null,
    viewerStatus: viewerStatusOf(position.status, versions), ...(marker === undefined ? {} : { openVersion: marker }),
    nextReviewDate: dayOf(position.nextReviewDate), reviewOverdue: reviewOverdueOf(position.status, position.nextReviewDate, now),
    sensitivity: String(position.sensitivity),
  };
}

// ----- filters and search (data-model section 3) -----

export interface PositionFilters {
  issue?: string; positionType?: string; status?: string; reviewOverdue?: boolean; mine?: boolean; stakeholderRole?: string; clientRole?: string; keyword?: string;
}

/** The values a type or issue filter matches: the shown ones, and for an approved position with an open version the viewer may see, that version's too. */
function filterValuesOf(entry: LibraryEntry): Array<{ positionType: unknown; issue: unknown }> {
  const shown = cardValuesOf(entry.position.status, entry.position, entry.versions);
  const open = entry.versions.find(isOpen);
  const also = entry.position.status === "approved" && open !== undefined ? [{ positionType: open.proposedType, issue: open.proposedIssue }] : [];
  return [{ positionType: shown.positionType, issue: shown.issue }, ...also];
}

/** The text a keyword search covers: the approved title and wording, and for the audience of an open version its proposed ones (P-05). */
function searchTextOf(entry: LibraryEntry): string[] {
  const { position, versions } = entry;
  const open = versions.find(isOpen);
  const current = position.status === "approved" ? versions.find((version) => version.id === position.currentApprovedVersion) : undefined;
  if (position.status === "never-approved") return open === undefined ? [String(position.title ?? "")] : [String(open.proposedTitle ?? ""), String(open.body ?? "")];
  return [String(position.title ?? ""), String(current?.body ?? ""), ...(open === undefined ? [] : [String(open.proposedTitle ?? ""), String(open.body ?? "")])];
}

/** The entries that match, in list order: the card's title ascending, then id (data-model section 3). */
export async function matchingPositions(
  reader: RegisterReader, entries: readonly LibraryEntry[], filters: PositionFilters, user: UserAccess, now: Date,
): Promise<ReadResult<LibraryEntry[]>> {
  const word = filters.keyword?.toLowerCase();
  let kept = entries.filter((entry) => {
    const status = viewerStatusOf(entry.position.status, entry.versions);
    if (filters.status !== undefined && status !== filters.status) return false;
    if (filters.positionType !== undefined && !filterValuesOf(entry).some((values) => values.positionType === filters.positionType)) return false;
    if (filters.issue !== undefined && !filterValuesOf(entry).some((values) => values.issue === filters.issue)) return false;
    if (filters.reviewOverdue === true && !reviewOverdueOf(entry.position.status, entry.position.nextReviewDate, now)) return false;
    if (filters.mine === true && entry.position.responsiblePerson !== user.hubUserId) return false;
    return word === undefined || searchTextOf(entry).some((text) => text.toLowerCase().includes(word));
  });
  for (const roleId of [filters.stakeholderRole, filters.clientRole]) {
    if (roleId === undefined || kept.length === 0) continue;
    const withTheRole = await withRole(reader, kept.map((entry) => entry.position), roleId);
    if (!withTheRole.ok) return withTheRole;
    const ids = new Set(withTheRole.value.map((row) => row.id));
    kept = kept.filter((entry) => ids.has(entry.position.id));
  }
  const titleOf = (entry: LibraryEntry) => String(cardValuesOf(entry.position.status, entry.position, entry.versions).title ?? "");
  return { ok: true, value: [...kept].sort((first, second) => titleOf(first).localeCompare(titleOf(second)) || first.position.id.localeCompare(second.position.id)) };
}

// ----- the page -----

export interface ApprovedVersionView {
  id: string; number: number; title: string; wording: string; approvedBy: HubUserRef; approvedOn: string; current: boolean;
}

export type PositionAction =
  | "new-version" | "edit-draft" | "submit" | "approve" | "return" | "return-to-draft" | "discard" | "name-approver" | "change-owner"
  | "change-review-date" | "link" | "retire" | "reclassify";

/** The buttons to show. Each door decides again; this only avoids offering what would be refused (FR-012). */
export function actionsOf(user: UserAccess, entry: LibraryEntry): PositionAction[] {
  const { position, versions } = entry;
  if (position.status === "retired") return [];
  const open = versions.find(isOpen);
  const owner = position.responsiblePerson === user.hubUserId;
  const author = open !== undefined && Array.isArray(open.authors) && open.authors.includes(user.hubUserId);
  const mayUpdate = decideAction(user, "edit", factsOf("position", position)).allowed;
  const actions: PositionAction[] = [];
  if (open === undefined) {
    const everyVersionDiscarded = position.status === "never-approved" && versions.every((version) => version.status === "discarded");
    if (mayUpdate && (position.status === "approved" || (everyVersionDiscarded && owner))) actions.push("new-version");
    if (mayUpdate && position.status === "approved") actions.push("change-review-date", "link", "retire");
    if (mayUpdate && owner && position.status === "approved") actions.push("change-owner", "name-approver");
    return actions;
  }
  if (open.status === "draft" && mayUpdate && (owner || author)) actions.push("edit-draft", "submit", "discard");
  if (open.status === "in-review" && position.approver === user.hubUserId) {
    // An author who is also the named approver may return but never approve (own draft, FR-016).
    if (!author) actions.push("approve");
    actions.push("return");
  }
  // The owner may take a version back to draft only while the named approver cannot decide; the store judges that and says why when it refuses.
  if (open.status === "in-review" && owner && mayUpdate) actions.push("return-to-draft");
  if (mayUpdate && owner) actions.push("name-approver");
  if (mayUpdate && (owner || author) && open.status !== "in-review") actions.push("change-review-date", "link");
  return actions;
}

export interface PositionView {
  id: string; version: string; title: string; positionType: string; issue: { id: string; title: string } | null; viewerStatus: ViewerStatus;
  openVersion?: OpenVersionMarker; owner: HubUserRef; approver: HubUserRef | null; nextReviewDate: string | null; reviewOverdue: boolean;
  sensitivity: string; currentApproved: ApprovedVersionView | null; history: ApprovedVersionView[]; openDraft?: Record<string, unknown>;
  retiredBy?: HubUserRef; retiredOn?: string; people: unknown[]; allowedActions: PositionAction[];
}

/** The page of a position the viewer has just been allowed to read. A version they may not open is not in `entry.versions`. */
export async function positionViewOf(reader: RegisterReader, entry: LibraryEntry, now: Date): Promise<ReadResult<PositionView>> {
  const { position, versions } = entry;
  const user = await reader.user();
  const issues = await visibleIssuesOf(reader, [entry]);
  if (!issues.ok) return issues;
  const people = await linkedPeopleOf(reader, position.id);
  if (!people.ok) return people;
  const approvers = versions.filter((version) => version.status === "approved");
  const named = await hubUserNamesOf(reader, [...new Set([
    String(position.responsiblePerson), ...(typeof position.approver === "string" ? [position.approver] : []),
    ...(typeof position.retiredBy === "string" ? [position.retiredBy] : []),
    ...approvers.flatMap((version) => (typeof version.approvedBy === "string" ? [version.approvedBy] : [])),
    ...versions.filter(isOpen).flatMap((version) => [...(Array.isArray(version.authors) ? version.authors.map(String) : []), ...(typeof version.submittedBy === "string" ? [version.submittedBy] : []), ...(typeof version.returnedBy === "string" ? [version.returnedBy] : [])]),
  ])]);
  if (!named.ok) return named;
  const card = cardOf(entry, issues.value, now);
  const history = approvers.sort((first, second) => Number(second.versionNumber) - Number(first.versionNumber)).map((version): ApprovedVersionView => ({
    id: version.id, number: Number(version.versionNumber), title: card.title, wording: String(version.body ?? ""), approvedBy: named.value(String(version.approvedBy)),
    approvedOn: String(version.approvedOn ?? ""), current: position.status === "approved" && version.id === position.currentApprovedVersion,
  }));
  const open = versions.find(isOpen);
  // The return comment is for the owner and the authors only: the approver, who is in an in-review version's audience, never reads it (FR-017).
  const mayReadReturn = open !== undefined && (position.responsiblePerson === user.hubUserId || (Array.isArray(open.authors) && open.authors.includes(user.hubUserId)));
  const openDraft = open === undefined ? undefined : {
    id: open.id, version: String(open.version), number: Number(open.versionNumber), status: open.status, title: String(open.proposedTitle ?? ""),
    positionType: String(open.proposedType ?? ""), issue: typeof open.proposedIssue === "string" ? open.proposedIssue : null, wording: String(open.body ?? ""),
    authors: (Array.isArray(open.authors) ? open.authors : []).map((author) => named.value(String(author))),
    ...(typeof open.submittedBy === "string" ? { submittedBy: named.value(open.submittedBy) } : {}), ...(typeof open.submittedOn === "string" ? { submittedOn: open.submittedOn } : {}),
    submissionNumber: Number(open.submissionNumber ?? 0),
    returnComment: mayReadReturn ? textOrNull(open.returnComment) : null, returnKind: mayReadReturn ? textOrNull(open.returnKind) : null,
    returnedBy: mayReadReturn && typeof open.returnedBy === "string" ? named.value(open.returnedBy) : null, returnedOn: mayReadReturn ? textOrNull(open.returnedOn) : null,
  };
  return {
    ok: true,
    value: {
      id: position.id, version: String(position.version), title: card.title, positionType: card.positionType, issue: card.issue, viewerStatus: card.viewerStatus,
      ...(card.openVersion === undefined ? {} : { openVersion: card.openVersion }), owner: named.value(String(position.responsiblePerson)),
      approver: typeof position.approver === "string" ? named.value(position.approver) : null, nextReviewDate: card.nextReviewDate, reviewOverdue: card.reviewOverdue,
      sensitivity: card.sensitivity, currentApproved: history.find((version) => version.current) ?? null, history,
      ...(openDraft === undefined ? {} : { openDraft }),
      ...(position.status === "retired" && typeof position.retiredBy === "string" ? { retiredBy: named.value(position.retiredBy) } : {}),
      ...(position.status === "retired" && typeof position.retiredOn === "string" ? { retiredOn: position.retiredOn } : {}),
      people: people.value, allowedActions: actionsOf(user, entry),
    },
  };
}
