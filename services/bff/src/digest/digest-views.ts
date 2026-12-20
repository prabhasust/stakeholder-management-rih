// F-031 T080 (FR-016, FR-017, FR-019; data-model section 8, contract `WeeklyDigest`): reads what one user's digest is made of and builds it.
// Every read is made as the user, through F-006's read sequence (`reader`), so the store and the hub's own rule both decide each row,
// a restricted or ring-fenced read is logged against the user, and a log that cannot be written fails the read closed. A hidden field is
// never asked for: the only fields requested are the ones below, none of which is a notes, sentiment, stakeholder-view or comment field.
// Nothing is stored, and the change history is never read: three dates on the records are all the digest looks at.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { grantHeld, ROLE_RIGHTS, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { DayAndTime } from "../../../../packages/data-quality-rules";
import { readDigestDayAndTime } from "../data-quality/data-quality-settings";
import { currentAssignments } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { rolesOf, type RoleRef } from "../risks/risk-reference";
import { digestMomentOf, type DigestMoment } from "./digest-window";
import { digestSectionsOf, hasRoleSection, isEmptyDigest, type DigestSections } from "./digest-sections";

/** Whether the user holds a `view` grant on business records with no further condition: the digest's role step (data-model section 10). */
export function mayViewAnyBusiness(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].view.some((grant) => grant.kindClass === "business" && grant.condition === "any" && grantHeld(grant, user)));
}

export interface WeeklyDigestBody extends DigestSections {
  digestTime: string;
  digestDate: string;
  windowStart: string;
  empty: boolean;
}

/** `unavailable`: a setting the digest needs cannot be read or a read stopped at its limit; nothing is guessed (A-10). */
export type DigestRead = { kind: "digest"; body: WeeklyDigestBody } | { kind: "unavailable" };

/** The fields each table is read with. Dates and names only; no hidden field is named. */
const FIELDS = {
  person: ["state", "steward", "personType", "fullName", "givenName", "familyName", "organisation", "nextReviewDate", "lastRecertifiedOn", "modifiedOn"],
  organisation: ["state", "steward", "name", "nextReviewDate", "lastRecertifiedOn", "modifiedOn"],
  position: ["state", "steward", "title", "responsiblePerson", "nextReviewDate"],
  interaction: ["subject", "status", "confirmedOn", "state", "removal"],
  link: ["person", "artefact", "role"],
} as const satisfies Partial<Record<TableName, readonly string[]>>;

/** Interactions are many; a read this long that still has more rows is not trusted (the digest would leave some out). */
const INTERACTION_PAGES = 50;

type Rows = ReadResult<StoredRecord[] | null>;

/** All rows of a table, or null when the read stopped at its limit. */
async function allRows(reader: RegisterReader, table: TableName, fields: readonly string[], where?: Record<string, string>, maxPages?: number): Promise<Rows> {
  const read = await reader.listAll(table, { fields: [...fields], ...(where ? { where } : {}) }, maxPages);
  if (!read.ok) return read;
  return { ok: true, value: read.value.complete ? read.value.rows : null };
}

/** The user's own day, when they chose one. The store lets only the owner see the row. */
async function chosenDayOf(reader: RegisterReader, userId: string): Promise<ReadResult<string | undefined>> {
  const read = await reader.listAll("digest-choice", { where: { user: userId }, fields: ["user", "day"] });
  if (!read.ok) return read;
  const own = read.value.rows.find((row) => row.user === userId);
  return { ok: true, value: typeof own?.day === "string" ? own.day : undefined };
}

async function momentOf(reader: RegisterReader, userId: string, now: Date): Promise<ReadResult<DigestMoment | null>> {
  const defaults = await readDigestDayAndTime(reader);
  if (!defaults.ok) return defaults.failure !== undefined ? { ok: false, failure: defaults.failure } : { ok: true, value: null };
  const chosen = await chosenDayOf(reader, userId);
  if (!chosen.ok) return chosen;
  return { ok: true, value: digestMomentOf(now, defaults.value as DayAndTime, chosen.value) };
}

/** The stakeholders the user is a current primary or secondary owner of (F-014's assignments, read as the user). */
async function ownedIdsOf(reader: RegisterReader, userId: string, now: Date): Promise<ReadResult<Set<string>>> {
  const read = await reader.listAll("relationship-assignment", { where: { internalUser: userId }, fields: ["stakeholder", "internalUser", "assignmentType", "end"] });
  if (!read.ok) return read;
  const mine = read.value.rows.filter((row) => row.internalUser === userId);
  const current = [...currentAssignments(mine, "primary-owner", now), ...currentAssignments(mine, "secondary", now)];
  return { ok: true, value: new Set(current.map((row) => String(row.stakeholder))) };
}

/** The confirmed interactions of the window and their links; the links are asked for only for those interactions. */
async function interactionsOf(reader: RegisterReader, moment: DigestMoment): Promise<ReadResult<{ interactions: StoredRecord[]; linksOf: Map<string, StoredRecord[]> } | null>> {
  const read = await allRows(reader, "interaction", FIELDS.interaction, { status: "confirmed" }, INTERACTION_PAGES);
  if (!read.ok || read.value === null) return read.ok ? { ok: true, value: null } : read;
  const interactions = read.value.filter((row) => !row.removal && row.state !== "archived" && moment.inWindow(row.confirmedOn));
  const linksOf = new Map<string, StoredRecord[]>();
  if (interactions.length === 0) return { ok: true, value: { interactions, linksOf } };
  const links = await reader.listIn("link", "artefact", interactions.map((row) => row.id), { fields: [...FIELDS.link] });
  if (!links.ok) return links;
  for (const link of links.value) linksOf.set(String(link.artefact), [...(linksOf.get(String(link.artefact)) ?? []), link]);
  return { ok: true, value: { interactions, linksOf } };
}

/** Builds the user's digest now. The caller has already decided the role step. */
export async function readWeeklyDigest(reader: RegisterReader, now: Date): Promise<ReadResult<DigestRead>> {
  const user = await reader.user();
  const moment = await momentOf(reader, user.hubUserId, now);
  if (!moment.ok) return moment;
  if (moment.value === null) return { ok: true, value: { kind: "unavailable" } };

  const people = await allRows(reader, "person", FIELDS.person);
  if (!people.ok) return people;
  const organisations = await allRows(reader, "organisation", FIELDS.organisation);
  if (!organisations.ok) return organisations;
  const positions = await allRows(reader, "position", FIELDS.position);
  if (!positions.ok) return positions;
  if (people.value === null || organisations.value === null || positions.value === null) return { ok: true, value: { kind: "unavailable" } };

  const owned = await ownedIdsOf(reader, user.hubUserId, now);
  if (!owned.ok) return owned;
  const confirmed = await interactionsOf(reader, moment.value);
  if (!confirmed.ok) return confirmed;
  if (confirmed.value === null) return { ok: true, value: { kind: "unavailable" } };

  // The role names are read only for a lead, the one user whose digest shows them.
  const roles = new Map<string, RoleRef>();
  if (hasRoleSection(user)) {
    const read = await rolesOf(reader);
    if (!read.ok) return read;
    read.value.forEach((role) => roles.set(role.id, role));
  }

  const sections = digestSectionsOf({
    moment: moment.value, user, people: people.value, organisations: organisations.value, positions: positions.value,
    ownedIds: owned.value, interactions: confirmed.value.interactions, linksOf: confirmed.value.linksOf, roles,
  });
  return {
    ok: true,
    value: {
      kind: "digest",
      body: {
        digestTime: moment.value.digestTime.toISOString(), digestDate: moment.value.digestDate, windowStart: moment.value.windowStart.toISOString(),
        empty: isEmptyDigest(sections), ...sections,
      },
    },
  };
}
