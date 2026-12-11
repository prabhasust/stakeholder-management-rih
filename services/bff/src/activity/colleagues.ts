// F-035 T059 (FR-015, FR-016; research R-10, R-11; contracts/activity-bff.openapi.yaml `listColleagues`): who can be mentioned.
// A colleague is an internal person of the register who is a hub user whose account is active in F-009's last directory read.
// External people, the caller and a leaver (a disabled account) are never offered. Names come from the internal person's own
// record, read as the caller (every internal person is hub-wide and general, so every role holder may read them).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { internalPersonName } from "../register/register-facts";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";

/** The most colleagues one search gives (the contract's `ColleagueList`). */
export const MOST_COLLEAGUES = 20;
/** Whole directories are small; this many pages of 100 internal people is more than the hub will have. */
const MOST_PAGES = 10;
const PERSON_FIELDS = ["fullName", "givenName", "familyName", "hubUser"];

/** What decides if a hub user is active: F-009's groups for them exist (nothing for a user not seen or one whose account is disabled). */
export type GroupsOf = (hubUserId: string) => readonly string[] | undefined;

/** Every active internal hub user other than `me`, named, by name then id. */
export async function activeColleagues(reader: RegisterReader, groupsOf: GroupsOf, me: string): Promise<ReadResult<HubUserRef[]>> {
  const read = await reader.listAll("person", { where: { personType: "internal" }, fields: PERSON_FIELDS }, MOST_PAGES);
  if (!read.ok) return read;
  const named = new Map<string, HubUserRef>();
  for (const row of read.value.rows) {
    const hubUser = userOf(row);
    const name = internalPersonName(row);
    if (hubUser === undefined || name === "" || hubUser === me || groupsOf(hubUser) === undefined) continue;
    named.set(hubUser, { id: hubUser, displayName: name });
  }
  const sorted = [...named.values()].sort((first, second) => first.displayName.localeCompare(second.displayName) || first.id.localeCompare(second.id));
  return { ok: true, value: sorted };
}

/** The colleagues whose name holds the typed text, case-folded, at most 20. */
export async function searchColleagues(reader: RegisterReader, groupsOf: GroupsOf, me: string, typed: string): Promise<ReadResult<HubUserRef[]>> {
  const all = await activeColleagues(reader, groupsOf, me);
  if (!all.ok) return all;
  const wanted = typed.trim().toLowerCase();
  return { ok: true, value: all.value.filter((colleague) => colleague.displayName.toLowerCase().includes(wanted)).slice(0, MOST_COLLEAGUES) };
}

const userOf = (row: StoredRecord): string | undefined => (typeof row.hubUser === "string" && row.hubUser !== "" ? row.hubUser : undefined);

/** Whether each id is an internal person who is a hub user (active or not): a leaver is still known, and is told "not sent". */
export async function knownHubUsers(reader: RegisterReader, ids: readonly string[]): Promise<ReadResult<Map<string, HubUserRef>>> {
  const read = await reader.listIn("person", "hubUser", ids, { fields: PERSON_FIELDS, where: { personType: "internal" } });
  if (!read.ok) return read;
  const known = new Map<string, HubUserRef>();
  for (const row of read.value) {
    const hubUser = userOf(row);
    if (hubUser !== undefined) known.set(hubUser, { id: hubUser, displayName: internalPersonName(row) || "Hub user" });
  }
  return { ok: true, value: known };
}
