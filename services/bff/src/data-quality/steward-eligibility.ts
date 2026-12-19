// F-031 T038 (FR-002, FR-003; data-model sections 3 and 10; DEC-F031-17): who may be a record's steward, and why a named steward no
// longer counts. A named steward is eligible when they are an active hub user, hold the grant to recertify, and may open the record.
// All three are judged on the named user's own access (F-006's `accessOf`, from F-009's membership record and this request's settings),
// never from a role name: F-006's role table says who holds the grant, so a change to the table needs no change here.
// The reasons are told in this order, and the first that applies is the one given:
//   left        the hub does not know the person as an active user (account disabled, or not seen by the last directory read)
//   no-role     active, but holds no grant to recertify now
//   cannot-open holds the grant, but may not open this record
import { decideAction, grantHeld, ROLE_RIGHTS, type AccessSettings, type RecordFacts, type UserAccess } from "../../../../packages/access-model";
import { activeColleagues, knownHubUsers, type GroupsOf } from "../activity/colleagues";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";

export type StewardState = "named" | "none" | "left" | "no-role" | "cannot-open";

/** The most candidates one pick list gives (contract `StewardCandidates`; DEC-F031-17). */
export const MOST_CANDIDATES = 200;

/** Whether a user holds the grant to recertify: an `approve` grant with the condition `recertify` (CR-F031-03). */
export function holdsRecertifyGrant(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].approve.some((grant) => grant.condition === "recertify" && grantHeld(grant, user)));
}

/** The state of a record's steward: `none` when no one is named, otherwise the first of left, no-role, cannot-open, else named. */
export function stewardStateOf(input: {
  steward: string | undefined; groupsOf: GroupsOf; settings: AccessSettings | undefined; facts: RecordFacts;
}): StewardState {
  const { steward, groupsOf, settings, facts } = input;
  if (steward === undefined || steward === "") return "none";
  if (groupsOf(steward) === undefined) return "left";
  const access = accessOfNamedUser(groupsOf, settings, steward);
  if (!holdsRecertifyGrant(access)) return "no-role";
  return mayOpen(access, facts) ? "named" : "cannot-open";
}

/** Whether a user may be named steward of a record: the state they would have is `named`. */
export function mayBeNamedSteward(steward: string, groupsOf: GroupsOf, settings: AccessSettings | undefined, facts: RecordFacts): boolean {
  return stewardStateOf({ steward, groupsOf, settings, facts }) === "named";
}

/** Whether the user holds an `edit` grant that is not narrowed by a condition: the door's role step, before any record is read. */
export function mayEditAny(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].edit.some((grant) => grant.kindClass === "business" && grant.condition === "any" && grantHeld(grant, user)));
}

/** The hub users who may be named steward of the record, by name, at most 200 (FR-002). */
export async function stewardCandidates(reader: RegisterReader, groupsOf: GroupsOf, facts: RecordFacts): Promise<ReadResult<HubUserRef[]>> {
  const everyone = await activeColleagues(reader, groupsOf, "");
  if (!everyone.ok) return everyone;
  await reader.user();
  const settings = reader.request.settings;
  const eligible = everyone.value.filter((person) => mayBeNamedSteward(person.id, groupsOf, settings, facts));
  return { ok: true, value: eligible.slice(0, MOST_CANDIDATES) };
}

/** The names of the stewards of some records, left ones included (a steward who left is still named on the record). */
export async function stewardNames(reader: RegisterReader, ids: readonly string[]): Promise<ReadResult<Map<string, HubUserRef>>> {
  const wanted = [...new Set(ids.filter((id) => id !== ""))];
  if (wanted.length === 0) return { ok: true, value: new Map() };
  return knownHubUsers(reader, wanted);
}

/** F-006's `edit` decision on a record, for the facts the caller has already worked out. */
export const mayEditRecord = (user: UserAccess, facts: RecordFacts): boolean => decideAction(user, "edit", facts).allowed;
