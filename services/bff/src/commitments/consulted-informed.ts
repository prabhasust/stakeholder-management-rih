// F-021 T037 (FR-006; FS-ACC-03, FS-ACC-04, FS-ACC-09; research R-06): who may be named consulted or informed, and the
// associations that follow. Naming a person gives them no access: a name is accepted only for a hub user who already
// may open the commitment, so a name never widens who can see it, and a hub user who may not is refused in the same
// words as an id that is no hub user at all (one body for both, so nobody learns who has access).
// - Each name must be a hub user with an internal person record the signed-in user may open (the store answers as them).
// - The named hub user's own access, worked out by F-006 from their groups, must let them open the commitment.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { RecordFacts } from "../../../../packages/access-model";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import type { RegisterDoorServices } from "../api/register-door-call";
import type { ReadResult } from "../register/visible-organisation";

export type Relationship = "consulted" | "informed";
export interface NamedUsers { consulted: readonly string[]; informed: readonly string[] }
/** The internal person record of each hub user named, by hub user id. */
export type PersonOfUser = ReadonlyMap<string, string>;

/** The list at fault, or the people to associate. */
export type Resolved = { ok: true; personOf: PersonOfUser } | { ok: false; field: Relationship } | { ok: false; unavailable: true };

/**
 * Checks every name against the commitment's facts. `facts` carry the commitment's scope and level and its owner.
 * An internal person row the signed-in user may not open is as good as none: the name is refused.
 */
export async function resolveNames(
  services: Pick<RegisterDoorServices, "groupsOfNamedUser">, reader: RegisterReader, facts: RecordFacts, names: NamedUsers,
): Promise<ReadResult<Resolved>> {
  const all = [...new Set([...names.consulted, ...names.informed].map((id) => id.toLowerCase()))];
  if (all.length === 0) return { ok: true, value: { ok: true, personOf: new Map() } };
  if (services.groupsOfNamedUser === undefined) return { ok: true, value: { ok: false, unavailable: true } };
  const read = await reader.listIn("person", "hubUser", all, { fields: ["hubUser"], where: { personType: "internal" } });
  if (!read.ok) return read;
  const personOf = new Map(read.value.flatMap((row): Array<[string, string]> => (typeof row.hubUser === "string" ? [[row.hubUser.toLowerCase(), row.id]] : [])));
  const user = await reader.user();
  const mayBeNamed = (hubUserId: string): boolean => {
    if (!personOf.has(hubUserId.toLowerCase())) return false;
    const named = hubUserId.toLowerCase() === user.hubUserId.toLowerCase() ? user : accessOfNamedUser(services.groupsOfNamedUser!, reader.request.settings, hubUserId);
    return mayOpen(named, facts);
  };
  for (const field of ["consulted", "informed"] as const) {
    if (!names[field].every(mayBeNamed)) return { ok: true, value: { ok: false, field } };
  }
  return { ok: true, value: { ok: true, personOf } };
}

/** The writes that bring one relationship from the people it holds to the people wanted: only associations are written. */
export function relationshipWrites(
  commitmentId: string, relationship: Relationship, current: readonly StoredRecord[], wanted: readonly string[], personOf: PersonOfUser,
): ChangeSetWrite[] {
  const wantedPeople = new Set(wanted.map((hubUserId) => personOf.get(hubUserId.toLowerCase())!));
  const currentPeople = new Set(current.map((person) => person.id));
  return [
    ...[...currentPeople].filter((person) => !wantedPeople.has(person))
      .map((targetId): ChangeSetWrite => ({ action: "disassociate", table: "commitment", id: commitmentId, relationship, targetId })),
    ...[...wantedPeople].filter((person) => !currentPeople.has(person))
      .map((targetId): ChangeSetWrite => ({ action: "associate", table: "commitment", id: commitmentId, relationship, targetId })),
  ];
}
