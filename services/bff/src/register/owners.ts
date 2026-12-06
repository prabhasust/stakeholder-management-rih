// A stakeholder's owners (F-014 FR-012 to FR-015, DEC-F014-12, ADR-F014-02): the rules the owner doors and the create
// doors share. Nothing here reads or writes; the doors in api/register-owner-doors.ts do, as the signed-in user.
// - Who may change a primary owner, or name another at create: a user holding an `edit` grant on the business class
//   with condition `any` ("edit by scope"), read from F-006's role table. No role is named here (TS-28 scan).
// - Who may be named an owner: a hub user who may open the stakeholder (FR-015), judged on that user's own access,
//   worked out by F-006's `accessOf` from F-009's membership record (their groups) and this request's settings read.
// - A primary-owner change is one change set on the stakeholder's version: end each current primary assignment, start
//   the new one, and set the responsible person (FR-013), all or none. Two changes sent with the same version cannot
//   both be applied: the second's version is stale (412).
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import {
  accessOf, decideAction, grantHeld, ROLE_RIGHTS, type AccessSettings, type RecordFacts, type UserAccess,
} from "../../../../packages/access-model";
import type { MembershipRecord } from "../directory-access/membership-record";

type StakeholderTable = "person" | "organisation";

/**
 * Whether the user may change a primary owner, or name someone else as one at create (DEC-F014-12, R-03): an `edit`
 * grant on the business class with no further condition. SRIH Engager ("own") and SRIH Relationship Owner ("owned
 * stakeholder") hold none, so they become primary owner only by creating with no one or themselves named.
 */
export function mayChangePrimaryOwner(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].edit.some((grant) => grant.kindClass === "business" && grant.condition === "any" && grantHeld(grant, user)));
}

/**
 * The access a named hub user has, from the groups F-009's last directory read saw them in and this request's
 * settings. Someone the read did not see, or whose account is disabled, has no access (fail closed).
 */
export function accessOfNamedUser(membership: MembershipRecord, settings: AccessSettings | undefined, hubUserId: string): UserAccess {
  const entry = membership.entries.get(hubUserId);
  const groups = entry !== undefined && entry.accountEnabled ? [...entry.groupIds] : undefined;
  return accessOf(groups, settings === undefined ? { kind: "unusable", problems: [] } : { kind: "complete", settings }, hubUserId);
}

/** Whether a user may open a stakeholder with these facts: F-006's `view` decision, role and scope steps (FR-015). */
export function mayOpen(user: UserAccess, facts: RecordFacts): boolean {
  return decideAction(user, "view", facts).allowed;
}

/** The current assignments of one type among a stakeholder's: no end, or an end still to come. */
export function currentAssignments(assignments: readonly StoredRecord[], type: "primary-owner" | "secondary", now: Date): StoredRecord[] {
  return assignments.filter((row) => row.assignmentType === type && (typeof row.end !== "string" || Date.parse(row.end) > now.getTime()));
}

/** The store keeps an assignment's start and end as a date (CON-05, format date): the day of `now`, in UTC. */
export const dayOf = (now: Date): string => now.toISOString().slice(0, 10);

/** A new owner assignment's fields, starting today. No scope or level is sent: it takes its stakeholder's (RS-02). */
export function assignmentFieldsOf(table: StakeholderTable, stakeholderId: string, hubUserId: string, type: "primary-owner" | "secondary", now: Date): RecordFields {
  return { stakeholder: `${table}:${stakeholderId}`, internalUser: hubUserId, assignmentType: type, start: dayOf(now) };
}

/** A new owner assignment as one write of a change set. */
export function newAssignment(table: StakeholderTable, stakeholderId: string, hubUserId: string, type: "primary-owner" | "secondary", id: string, now: Date): ChangeSetWrite {
  return { action: "create", table: "relationship-assignment", id, fields: assignmentFieldsOf(table, stakeholderId, hubUserId, type, now) };
}

/**
 * The change set of a primary-owner change: the responsible person set on the stakeholder's version (the If-Match
 * the user sent, which serialises two changes), each current primary assignment ended today, and the new one started
 * today. The earlier assignment's end and the new one's start are the same instant.
 */
export function primaryChangeOf(input: {
  table: StakeholderTable; stakeholderId: string; version: string; assignments: readonly StoredRecord[]; newOwner: string; newAssignmentId: string; now: Date;
}): ChangeSetWrite[] {
  const { table, stakeholderId, version, assignments, newOwner, newAssignmentId, now } = input;
  return [
    { action: "update", table, id: stakeholderId, version, changes: { responsiblePerson: newOwner } },
    ...currentAssignments(assignments, "primary-owner", now).map((row): ChangeSetWrite => ({ action: "end-assignment", id: row.id, version: row.version, end: dayOf(now) })),
    newAssignment(table, stakeholderId, newOwner, "primary-owner", newAssignmentId, now),
  ];
}
