// F-031 T079, T084 (FR-017, FR-018; data-model section 8; contract `WeeklyDigest`): the sections of one user's digest, worked out from
// rows the user's own reads returned, so nothing here decides who may see what: a row that is not in the input does not exist for this
// user, and no count of it can be made. Only three dates on a record are ever looked at (modifiedOn, lastRecertifiedOn, confirmedOn) and
// never the change history, so no item can say which field changed or hold a value. Commitments are never read.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { UserAccess } from "../../../../packages/access-model";
import { reviewState, type ReviewState } from "../../../../packages/data-quality-rules";
import { addDaysTo } from "../../../../packages/commitment-rules/canberra-date";
import { personNameOf } from "../register/register-views";
import { isStewardedRecord } from "../data-quality/record-flags";
import type { RoleRef } from "../risks/risk-reference";
import type { DigestMoment } from "./digest-window";

/** How many days after the digest date a review still counts as "next" (FR-017: the next 7 days). */
const NEXT_DAYS = 7;

export type DigestRecordType = "person" | "organisation" | "position" | "interaction";
export interface DigestRecordRef { recordType: DigestRecordType; id: string; name: string; sensitivity: "general" | "sensitive" | "restricted" }
export interface DigestChangeItem { kind: "confirmed" | "changed" | "recertified"; date: string; record: DigestRecordRef }
export interface DigestReviewItem { record: DigestRecordRef; nextReviewDate: string; reviewState: ReviewState }
export interface DigestRoleGroup { role: RoleRef; interactions: DigestChangeItem[] }

export interface DigestSections {
  whatChanged: DigestChangeItem[];
  whatIsOverdue: DigestReviewItem[];
  whatIsNext: DigestReviewItem[];
  /** Present only for a user who holds the lead role (FR-018). */
  newInteractionsByRole?: DigestRoleGroup[];
}

/** What the sections are worked out from: rows the user may open, read as the user. */
export interface DigestInput {
  moment: DigestMoment;
  user: UserAccess;
  people: readonly StoredRecord[];
  organisations: readonly StoredRecord[];
  positions: readonly StoredRecord[];
  /** The stakeholders this user is a current primary or secondary owner of. */
  ownedIds: ReadonlySet<string>;
  /** Confirmed interactions the user may open, not removed. */
  interactions: readonly StoredRecord[];
  /** The links the user may open, by interaction id. */
  linksOf: ReadonlyMap<string, readonly StoredRecord[]>;
  roles: ReadonlyMap<string, RoleRef>;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const sensitivityOf = (row: StoredRecord): DigestRecordRef["sensitivity"] => (row.sensitivity === "restricted" || row.sensitivity === "sensitive" ? row.sensitivity : "general");
const dateOnly = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value.slice(0, 10) : null);

function refOf(recordType: DigestRecordType, row: StoredRecord): DigestRecordRef {
  const name = recordType === "person" ? personNameOf(row) : recordType === "organisation" ? text(row.name) : recordType === "position" ? text(row.title) : text(row.subject);
  return { recordType, id: row.id, name, sensitivity: sensitivityOf(row) };
}

const newestFirst = (first: DigestChangeItem, second: DigestChangeItem) => second.date.localeCompare(first.date) || first.record.name.localeCompare(second.record.name);
const oldestFirst = (first: DigestReviewItem, second: DigestReviewItem) => first.nextReviewDate.localeCompare(second.nextReviewDate) || first.record.name.localeCompare(second.record.name);

/** A stakeholder is the user's when they steward it or are its current primary or secondary owner. */
const isMine = (input: DigestInput, row: StoredRecord) => row.steward === input.user.hubUserId || input.ownedIds.has(row.id);

/**
 * The display rule of a stakeholder's change (FR-017): recertified in the window, else changed in the window, else nothing. One item at
 * most, so a record recertified and then edited is listed once, as recertified, dated by the recertification.
 */
function stakeholderChange(input: DigestInput, recordType: "person" | "organisation", row: StoredRecord): DigestChangeItem | undefined {
  if (input.moment.inWindow(row.lastRecertifiedOn)) return { kind: "recertified", date: String(row.lastRecertifiedOn), record: refOf(recordType, row) };
  if (input.moment.inWindow(row.modifiedOn)) return { kind: "changed", date: String(row.modifiedOn), record: refOf(recordType, row) };
  return undefined;
}

/** The interactions confirmed in the window, with the people they are linked to (a link the user may not open is not here). */
function confirmedInWindow(input: DigestInput): Array<{ interaction: StoredRecord; personIds: string[] }> {
  return input.interactions
    .filter((row) => input.moment.inWindow(row.confirmedOn))
    .map((interaction) => ({ interaction, personIds: (input.linksOf.get(interaction.id) ?? []).map((link) => text(link.person)).filter((id) => id !== "") }));
}

function whatChangedOf(input: DigestInput): DigestChangeItem[] {
  const mine = (rows: readonly StoredRecord[], type: "person" | "organisation") =>
    rows.filter((row) => isStewardedRecord(type, row) && isMine(input, row));
  const myPeople = mine(input.people, "person");
  const myOrganisations = mine(input.organisations, "organisation");
  const items = [
    ...myPeople.map((row) => stakeholderChange(input, "person", row)),
    ...myOrganisations.map((row) => stakeholderChange(input, "organisation", row)),
  ].filter((item): item is DigestChangeItem => item !== undefined);

  // A confirmed interaction counts when one of its people is mine, or belongs to an organisation that is mine (the organisation's contact).
  const mineIds = new Set([...myPeople, ...myOrganisations].map((row) => row.id));
  const organisationOf = new Map(input.people.map((person) => [person.id, text(person.organisation)]));
  for (const { interaction, personIds } of confirmedInWindow(input)) {
    if (personIds.some((id) => mineIds.has(id) || mineIds.has(organisationOf.get(id) ?? ""))) {
      items.push({ kind: "confirmed", date: String(interaction.confirmedOn), record: refOf("interaction", interaction) });
    }
  }
  return items.sort(newestFirst);
}

/** Records with a review date: the people and organisations that are not archived or internal, and the positions. */
function reviewRowsOf(input: DigestInput): Array<{ type: "person" | "organisation" | "position"; row: StoredRecord }> {
  return [
    ...input.people.filter((row) => isStewardedRecord("person", row)).map((row) => ({ type: "person" as const, row })),
    ...input.organisations.filter((row) => isStewardedRecord("organisation", row)).map((row) => ({ type: "organisation" as const, row })),
    ...input.positions.filter((row) => isStewardedRecord("position", row)).map((row) => ({ type: "position" as const, row })),
  ];
}

function reviewItemOf(input: DigestInput, entry: { type: "person" | "organisation" | "position"; row: StoredRecord }, date: string): DigestReviewItem {
  return { record: refOf(entry.type, entry.row), nextReviewDate: date, reviewState: reviewState(date, input.moment.digestDate) };
}

function whatIsOverdueOf(input: DigestInput): DigestReviewItem[] {
  const userId = input.user.hubUserId;
  return reviewRowsOf(input)
    .filter(({ type, row }) => row.steward === userId || (type === "position" && row.responsiblePerson === userId))
    .flatMap((entry) => { const date = dateOnly(entry.row.nextReviewDate); return date !== null && date < input.moment.digestDate ? [reviewItemOf(input, entry, date)] : []; })
    .sort(oldestFirst);
}

function whatIsNextOf(input: DigestInput): DigestReviewItem[] {
  const last = addDaysTo(input.moment.digestDate, NEXT_DAYS);
  return reviewRowsOf(input)
    .filter(({ row }) => row.steward === input.user.hubUserId)
    .flatMap((entry) => { const date = dateOnly(entry.row.nextReviewDate); return date !== null && date >= input.moment.digestDate && date <= last ? [reviewItemOf(input, entry, date)] : []; })
    .sort(oldestFirst);
}

/**
 * "New interactions by role" (FR-018, DEC-F031-13): this is the one place the digest asks for the lead role, because the section is
 * defined by it. No access decision depends on it: each interaction and each person it names was already decided by F-006 when it was read.
 * An interaction is listed once under each role held on a link to a person the lead may open in a scope the lead holds.
 */
function newInteractionsByRoleOf(input: DigestInput): DigestRoleGroup[] | undefined {
  if (!input.user.roles.includes("se_lead")) return undefined;
  const scopeOf = new Map(input.people.map((person) => [person.id, text(person.scope)]));
  const groups = new Map<string, { role: RoleRef; items: Map<string, DigestChangeItem> }>();
  for (const interaction of input.interactions.filter((row) => input.moment.inWindow(row.confirmedOn))) {
    for (const link of input.linksOf.get(interaction.id) ?? []) {
      const roleId = text(link.role);
      const scope = scopeOf.get(text(link.person));
      if (roleId === "" || scope === undefined || !(input.user.scopes as readonly string[]).includes(scope)) continue;
      const role = input.roles.get(roleId) ?? { id: roleId, name: roleId, retired: false, side: "stakeholder" as const };
      const group = groups.get(roleId) ?? { role, items: new Map<string, DigestChangeItem>() };
      group.items.set(interaction.id, { kind: "confirmed", date: String(interaction.confirmedOn), record: refOf("interaction", interaction) });
      groups.set(roleId, group);
    }
  }
  return [...groups.values()]
    .sort((first, second) => first.role.name.localeCompare(second.role.name) || first.role.id.localeCompare(second.role.id))
    .map((group) => ({ role: group.role, interactions: [...group.items.values()].sort(newestFirst) }));
}

export function digestSectionsOf(input: DigestInput): DigestSections {
  const byRole = newInteractionsByRoleOf(input);
  return {
    whatChanged: whatChangedOf(input), whatIsOverdue: whatIsOverdueOf(input), whatIsNext: whatIsNextOf(input),
    ...(byRole === undefined ? {} : { newInteractionsByRole: byRole }),
  };
}

/** True when every section is empty: the page then says "Nothing new this week". */
export const isEmptyDigest = (sections: DigestSections): boolean =>
  sections.whatChanged.length === 0 && sections.whatIsOverdue.length === 0 && sections.whatIsNext.length === 0 && (sections.newInteractionsByRole ?? []).length === 0;

/** Whether the digest has the "New interactions by role" section for this user (FR-018): kept here, the one file that asks for the lead role. */
export const hasRoleSection = (user: { roles: readonly string[] }): boolean => user.roles.includes("se_lead");
