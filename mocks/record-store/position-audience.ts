// RS-38 (F-022 CR-F022-03; FR-019, FR-033, NFR-003): who may see an open position version and a never-approved position.
// The plan calls this rule RS-20; the number is RS-38 in the mock and the contract files (T003).
// The store, not the caller, sets each row's `srih_audience`: the owner and the authors, and the named approver while the
// version is In review (data-model sections 1.3 and 1.4). This file reads it and works it out again after a change.
// A row that is not F-022's (see isF022Row: an older seed, or a write through an earlier feature's path) is seen as before, so the
// earlier suites run unchanged. An F-022 row with no audience is seen by nobody (fail closed).
// A copy of the store's rule: early warning only, the real store is the evidence (NFR-INT-11).
import type { SeededHubUser } from "../shared/persona";
import { hubUserOf } from "./draft-rule";
import type { RecordStore, StoredRow } from "./store";

export const POSITIONS = "srih_positions";
export const POSITION_VERSIONS = "srih_positionversions";
const LINKS = "srih_links";
const ISSUE_INTERACTIONS = "srih_issueinteractions";
const INTERACTIONS = "srih_interactions";

export const OPEN_STATUSES: readonly string[] = ["draft", "in-review"];

export const lowerCaseIds = (value: unknown): string[] => (Array.isArray(value) ? value.map((id) => String(id).toLowerCase()) : []);

export function withoutRepeats(ids: readonly string[]): string[] {
  return [...new Set(ids)];
}

export const ownerOf = (position: StoredRow): string => String(position.columns._srih_responsibleperson_value ?? "").toLowerCase();

export const approverOf = (position: StoredRow): string | undefined => {
  const approver = position.columns._srih_approver_value;
  return typeof approver === "string" && approver !== "" ? approver.toLowerCase() : undefined;
};

export function versionsOf(store: RecordStore, positionId: string): StoredRow[] {
  return store.rowsOf(POSITION_VERSIONS).filter((version) => version.columns._srih_position_value === positionId);
}

/** The Draft or In review version of a position: there is at most one (RS-42). */
export function openVersionOf(store: RecordStore, positionId: string): StoredRow | undefined {
  return versionsOf(store, positionId).find((version) => OPEN_STATUSES.includes(String(version.columns.srih_status)));
}

/** What a version's audience is: the owner and the authors, and the named approver once it is In review; nobody's when it is closed. */
export function audienceOfVersion(position: StoredRow, version: StoredRow): string[] {
  const authors = lowerCaseIds(version.columns.srih_authors);
  if (version.columns.srih_status === "draft") return withoutRepeats([ownerOf(position), ...authors]);
  if (version.columns.srih_status === "in-review") {
    const approver = approverOf(position);
    return withoutRepeats([ownerOf(position), ...authors, ...(approver ? [approver] : [])]);
  }
  return [];
}

/**
 * What a position's audience is. An approved or retired position has none (everyone who may open it sees it). A
 * never-approved one has its open version's audience, or, with no open version, its owner and the authors of every version.
 */
export function audienceOfPosition(store: RecordStore, position: StoredRow): string[] {
  if (position.columns.srih_status !== "never-approved") return [];
  const open = openVersionOf(store, position.id);
  if (open) return audienceOfVersion(position, open);
  const everyAuthor = versionsOf(store, position.id).flatMap((version) => lowerCaseIds(version.columns.srih_authors));
  return withoutRepeats([ownerOf(position), ...everyAuthor]);
}

const sameIds = (first: readonly string[], second: readonly string[]): boolean => first.length === second.length && first.every((id, place) => id === second[place]);

/** Sets the audience of the position's open version and of the position itself to what the rule gives, saving only a row that changed. */
export function refreshAudience(store: RecordStore, position: StoredRow, userId: string): void {
  const open = openVersionOf(store, position.id);
  if (open) {
    const wanted = audienceOfVersion(position, open);
    if (!sameIds(lowerCaseIds(open.columns.srih_audience), wanted)) store.change(open, { srih_audience: wanted }, userId);
  }
  const positionWanted = audienceOfPosition(store, position);
  if (!sameIds(lowerCaseIds(position.columns.srih_audience), positionWanted)) store.change(position, { srih_audience: positionWanted }, userId);
}

const holdsAudience = (row: StoredRow): boolean => Array.isArray(row.columns.srih_audience);

/**
 * Whether a row is F-022's: a position holding an audience or never approved (a status only F-022 gives), or a version holding
 * an audience or authors (the store always sets both). Any other row was written by an earlier feature's path or seed and keeps
 * its earlier behaviour: neither the audience rule nor the write rules of position-rules.ts apply to it (pr feedback 5, ruling 1).
 */
export function isF022Row(row: StoredRow): boolean {
  if (row.entitySet === POSITIONS) return holdsAudience(row) || row.columns.srih_status === "never-approved";
  return holdsAudience(row) || Array.isArray(row.columns.srih_authors);
}

/** Whether this hub user is in the audience of an open version. A version that is not F-022's is not judged; an F-022 one with no audience fails closed. */
export function isInOpenAudience(version: StoredRow, hubUserId: string): boolean {
  return !isF022Row(version) || lowerCaseIds(version.columns.srih_audience).includes(hubUserId);
}

function mayOpenVersion(version: StoredRow, hubUserId: string): boolean {
  const status = version.columns.srih_status;
  if (status === "discarded") return false;
  return OPEN_STATUSES.includes(String(status)) ? isInOpenAudience(version, hubUserId) : true;
}

function mayOpenPosition(position: StoredRow, hubUserId: string): boolean {
  // A never-approved position is F-022's own status, so one with no audience fails closed: it is as missing to everyone (ruling 6).
  if (position.columns.srih_status !== "never-approved") return true;
  return lowerCaseIds(position.columns.srih_audience).includes(hubUserId);
}

/**
 * RS-38: whether the audience rule hides this row from this user: an open version outside its audience, a discarded version,
 * a never-approved position outside its audience, a person link to such a position, and an issue-interaction row whose
 * interaction is another user's draft. The scope, clearance and role rules (RS-09) are judged beside this, not here.
 */
export function isHiddenByAudience(store: RecordStore, user: SeededHubUser, row: StoredRow): boolean {
  const me = hubUserOf(user);
  if (row.entitySet === POSITION_VERSIONS) return !mayOpenVersion(row, me);
  if (row.entitySet === POSITIONS) return !mayOpenPosition(row, me);
  if (row.entitySet === LINKS) {
    const artefact = store.find(POSITIONS, String(row.columns._srih_artefact_value ?? "").toLowerCase());
    return artefact !== undefined && !mayOpenPosition(artefact, me);
  }
  if (row.entitySet === ISSUE_INTERACTIONS) {
    const interaction = store.find(INTERACTIONS, String(row.columns._srih_interaction_value ?? "").toLowerCase());
    return interaction !== undefined && interaction.columns.srih_status === "draft" && String(interaction.columns._srih_responsibleperson_value ?? "").toLowerCase() !== me;
  }
  return false;
}
