// F-022 T044 (FR-013, FR-038; data-model section 4): who may be named a position's approver. A hub user is eligible when they hold SRIH Approver,
// may open the position (its scope and clearance, judged on their own access from F-009's confirmed membership) and are not the owner.
// The store judges every naming and every decision again (the records mock's `isEligibleApprover` is a copy of this rule); this module is the
// hub's own copy, used only to list the people the owner may choose from (listEligibleApprovers).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { accessOfNamedUser } from "../register/owners";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";

/** The most people the list gives (contract listEligibleApprovers). */
const MOST_APPROVERS = 100;

/**
 * Whether this user may be named approver of a position with these facts, owned by `owner`. Only scope and clearance count: a never-approved
 * position's audience is left out, because an approver is named before they can open the Draft (it joins their audience when it is submitted).
 */
export function isEligibleApprover(named: UserAccess, owner: string, facts: RecordFacts): boolean {
  const withoutAudience: RecordFacts = { ...facts, status: "approved", audience: undefined };
  return named.hubUserId !== owner && named.roles.includes("approver") && decideAction(named, "view", withoutAudience).allowed;
}

/**
 * The hub users the owner may name, with their names, the owner left out. Candidates are every hub user the directory read saw
 * (`known`); each is judged on their own access, so someone it did not see or whose account is disabled is never eligible.
 */
export async function eligibleApproversOf(
  reader: RegisterReader, groupsOf: (hubUserId: string) => readonly string[] | undefined, known: readonly string[], position: StoredRecord,
): Promise<ReadResult<HubUserRef[]>> {
  await reader.user();
  const owner = String(position.responsiblePerson ?? "").toLowerCase();
  const facts = factsOf("position", position);
  const eligible = [...new Set(known.map((hubUserId) => hubUserId.toLowerCase()))]
    .filter((hubUserId) => isEligibleApprover(accessOfNamedUser(groupsOf, reader.request.settings, hubUserId), owner, facts))
    .slice(0, MOST_APPROVERS);
  const names = await hubUserNamesOf(reader, eligible);
  if (!names.ok) return names;
  return { ok: true, value: eligible.map((hubUserId) => names.value(hubUserId)) };
}
