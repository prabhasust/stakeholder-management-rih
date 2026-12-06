// F-014 (FR-001, FR-003, FR-004, FR-005, FR-012, FR-014, FR-016, FR-021, FR-024; data-model §3): the register's views.
// Every view is built from rows the user may open, already read and masked by F-006, and from organisation references
// already mapped to the nearest visible organisation (visible-organisation.ts). No raw organisation id, no scope and
// no owning team leaves here (FS 9.6, data-model §4). Which buttons show (`registerActions`) is read from F-006's
// decision and role table only; no role name is tested (data-model §3).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, grantHeld, ROLE_RIGHTS, type Action, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { factsOf, hiddenFieldsOf } from "../access/record-facts";
import type { LinkedLists } from "./linked-records";
import type { ReferenceValueRef } from "./reference-values";
import type { RoleSeen } from "./roles-seen";
import type { OrganisationRef } from "./visible-organisation";

export type StakeholderKind = "person" | "organisation";

/** A hub user as a view names them (contract HubUserRef). */
export interface HubUserRef {
  id: string;
  displayName: string;
}

export interface RegisterActions {
  mayEdit: boolean;
  mayChangePrimaryOwner: boolean;
  mayChangeSecondaryOwners: boolean;
  mayArchive: boolean;
  mayConfirm: boolean;
  mayMove: boolean;
}

/** One relationship assignment as the owners section shows it (contract OwnerAssignment). */
export interface OwnerAssignment {
  assignmentId: string;
  version: string;
  user: HubUserRef;
  assignmentType: "primary-owner" | "secondary";
  start: string;
  end: string | null;
}

export interface OwnersSection {
  primary: OwnerAssignment | null;
  secondary: OwnerAssignment[];
  ended: OwnerAssignment[];
}

/** What a card needs beyond its own row, each worked out over records the user may open. */
export interface CardFacts {
  organisation: OrganisationRef | null;
  lastContact: string | null;
  primaryOwner: HubUserRef | null;
  /** Organisation cards only. */
  organisationStatus?: ReferenceValueRef | null;
}

/** The actions a record page may offer (F-013's list: F-006's Action, less `create`). */
const RECORD_ACTIONS: readonly Action[] = ["view", "edit", "approve", "export", "delete"];
/** The most owners the contract carries in each part of the owners section. */
const MAX_SECONDARY = 50;
const MAX_ENDED = 200;

const text = (value: unknown): string | null => (typeof value === "string" ? value : null);
const tableOf = (kind: StakeholderKind): TableName => (kind === "person" ? "person" : "organisation");

/** A person's name as shown: the full name, else given and family name. */
export function personNameOf(row: StoredRecord): string {
  const full = text(row.fullName)?.trim();
  if (full) return full;
  return [text(row.givenName), text(row.familyName)].filter((part) => part !== null && part !== "").join(" ");
}

/** A stakeholder's display name; the store's empty name is shown as an empty name, never invented. */
export function displayNameOf(kind: StakeholderKind, row: StoredRecord): string {
  return kind === "person" ? personNameOf(row) : text(row.name) ?? "";
}

/**
 * Whether the user holds an "edit by scope" grant: `edit` on the business class with no further condition. Only such
 * a user may change a primary owner or name another user as one (DEC-F014-12, R-03), read from F-006's role table.
 */
export function holdsEditByScope(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].edit.some((grant) => grant.kindClass === "business" && grant.condition === "any" && grantHeld(grant, user)));
}

/** Which register buttons show for this user on this record. Every door decides again when used. */
export function registerActionsOf(user: UserAccess, kind: StakeholderKind, row: StoredRecord): RegisterActions {
  const facts = factsOf(tableOf(kind), row);
  const may = (action: Action) => decideAction(user, action, facts).allowed;
  const mayEdit = may("edit");
  const archived = row.state === "archived";
  return {
    mayEdit,
    mayChangePrimaryOwner: mayEdit && holdsEditByScope(user),
    mayChangeSecondaryOwners: mayEdit,
    mayArchive: !archived && may("delete"),
    // The confirm door asks F-006's approve (granted on an unverified stakeholder) and edit (CR-F014-06 part A).
    mayConfirm: mayEdit && may("approve"),
    mayMove: kind === "organisation" && mayEdit,
  };
}

/** The actions F-006 allows on this record now (F-013 FR-017). */
export function allowedActionsOf(user: UserAccess, kind: StakeholderKind, row: StoredRecord): Action[] {
  const facts = factsOf(tableOf(kind), row);
  return RECORD_ACTIONS.filter((action) => decideAction(user, action, facts).allowed);
}

/** The card of one person (contract StakeholderCard). An internal person has no owners, so no primary owner. */
export function personCardOf(row: StoredRecord, facts: CardFacts) {
  const internal = row.personType === "internal";
  return {
    id: row.id,
    kind: "person" as const,
    displayName: personNameOf(row),
    positionTitle: text(row.positionTitle),
    organisation: facts.organisation,
    personType: internal ? "internal" as const : "external" as const,
    ...(internal && typeof row.hubUser === "string" ? { hubUser: row.hubUser } : {}),
    personStatus: personStatusOf(row),
    lastContact: facts.lastContact,
    primaryOwner: internal ? null : facts.primaryOwner,
    sensitivity: String(row.sensitivity ?? ""),
    archived: row.state === "archived",
    unverified: row.verified === false,
  };
}

/** The card of one organisation (contract StakeholderCard): its organisation is its nearest visible parent. */
export function organisationCardOf(row: StoredRecord, facts: CardFacts) {
  return {
    id: row.id,
    kind: "organisation" as const,
    displayName: text(row.name) ?? "",
    organisation: facts.organisation,
    organisationStatus: facts.organisationStatus ?? null,
    lastContact: facts.lastContact,
    primaryOwner: facts.primaryOwner,
    sensitivity: String(row.sensitivity ?? ""),
    archived: row.state === "archived",
    unverified: row.verified === false,
  };
}

export type StakeholderCard = ReturnType<typeof personCardOf> | ReturnType<typeof organisationCardOf>;

/** A person's status; a person stored with none is active (FS 5.2 default). */
function personStatusOf(row: StoredRecord): "active" | "moved" | "left" {
  return row.personStatus === "moved" || row.personStatus === "left" ? row.personStatus : "active";
}

/**
 * A stored start or end as the contract's date-time. The store keeps a date for an assignment made by the pack; it is
 * shown as the start of that day in UTC (ASSUMPTION, recorded in implementation-notes).
 */
function dateTimeOf(value: unknown): string | null {
  const stored = text(value);
  if (stored === null) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(stored) ? `${stored}T00:00:00Z` : stored;
}

/** The owners section from the stakeholder's assignments the user may open, named from `names`. */
export function ownersSectionOf(assignments: readonly StoredRecord[], userRef: (hubUserId: string) => HubUserRef, now: Date): OwnersSection {
  const asOwner = (row: StoredRecord): OwnerAssignment => ({
    assignmentId: row.id,
    version: String(row.version ?? ""),
    user: userRef(String(row.internalUser)),
    assignmentType: row.assignmentType === "primary-owner" ? "primary-owner" : "secondary",
    start: dateTimeOf(row.start) ?? "",
    end: dateTimeOf(row.end),
  });
  const owners = assignments.filter((row) => typeof row.internalUser === "string").map(asOwner);
  const hasEnded = (owner: OwnerAssignment) => owner.end !== null && Date.parse(owner.end) <= now.getTime();
  const current = owners.filter((owner) => !hasEnded(owner));
  // Latest start first; the assignment id keeps the order stable.
  const latestFirst = (first: OwnerAssignment, second: OwnerAssignment) => second.start.localeCompare(first.start) || first.assignmentId.localeCompare(second.assignmentId);
  return {
    primary: current.filter((owner) => owner.assignmentType === "primary-owner").sort(latestFirst)[0] ?? null,
    secondary: current.filter((owner) => owner.assignmentType === "secondary").sort(latestFirst).slice(0, MAX_SECONDARY),
    ended: owners.filter(hasEnded).sort((first, second) => (second.end ?? "").localeCompare(first.end ?? "") || first.assignmentId.localeCompare(second.assignmentId)).slice(0, MAX_ENDED),
  };
}

/** The fields of a table hidden from the user that a page shows, by the names the page uses. */
function maskedFieldsOf(user: UserAccess, table: TableName, shown: readonly string[]): string[] {
  const hidden = hiddenFieldsOf(user, table);
  return shown.filter((field) => hidden.includes(field));
}

const PERSON_DETAILS = ["givenName", "familyName", "positionTitle", "branch", "workEmail", "workPhone"] as const;

/** A person's record page (contract PersonRecordView). An internal person has no owners and names its hub user. */
export function personRecordViewOf(input: {
  user: UserAccess;
  row: StoredRecord;
  organisation: OrganisationRef | null;
  owners: OwnersSection;
  responsiblePerson: HubUserRef | null;
  rolesSeen: RoleSeen[];
  linked: LinkedLists;
}) {
  const { user, row } = input;
  const internal = row.personType === "internal";
  const details: Record<string, string | null> = {};
  for (const field of PERSON_DETAILS) details[field] = text(row[field]);
  return {
    id: row.id,
    version: String(row.version ?? ""),
    displayName: personNameOf(row) || null,
    organisation: input.organisation,
    sensitivity: String(row.sensitivity ?? ""),
    archived: row.state === "archived",
    unverified: row.verified === false,
    details: { ...details, personType: internal ? "internal" : "external", personStatus: personStatusOf(row) },
    maskedFields: maskedFieldsOf(user, "person", [...PERSON_DETAILS, "fullName"]),
    ...(internal ? { responsiblePerson: input.responsiblePerson } : { owners: input.owners }),
    rolesSeen: input.rolesSeen,
    linked: input.linked,
    allowedActions: allowedActionsOf(user, "person", row),
    registerActions: registerActionsOf(user, "person", row),
  };
}

/** An organisation's record page (contract OrganisationRecordView). No Roles seen (FR-004). */
export function organisationRecordViewOf(input: {
  user: UserAccess;
  row: StoredRecord;
  parent: OrganisationRef | null;
  group: ReferenceValueRef | null;
  organisationType: ReferenceValueRef | null;
  organisationStatus: ReferenceValueRef | null;
  owners: OwnersSection;
  lastContact: string | null;
  linked: LinkedLists;
  rollUpComplete: boolean;
}) {
  const { user, row } = input;
  return {
    id: row.id,
    version: String(row.version ?? ""),
    displayName: text(row.name),
    sensitivity: String(row.sensitivity ?? ""),
    archived: row.state === "archived",
    unverified: row.verified === false,
    details: {
      name: text(row.name),
      earlierName: text(row.earlierName),
      nameChangedOn: text(row.nameChangedOn)?.slice(0, 10) ?? null,
      group: input.group,
      parent: input.parent,
      organisationType: input.organisationType,
      organisationStatus: input.organisationStatus,
    },
    maskedFields: maskedFieldsOf(user, "organisation", ["name", "earlierName", "group", "organisationType", "status"]),
    owners: input.owners,
    lastContact: input.lastContact,
    linked: input.linked,
    rollUpComplete: input.rollUpComplete,
    allowedActions: allowedActionsOf(user, "organisation", row),
    registerActions: registerActionsOf(user, "organisation", row),
  };
}
