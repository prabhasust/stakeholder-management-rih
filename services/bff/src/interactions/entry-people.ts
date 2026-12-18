// The people on a page of interactions, as the user may see them (F-016 FR-002, FR-010, R-05; data-model section 3).
// - Only links the user may open count, and only people the user may open: both are read through F-006 as the user, so
//   a link or a person that is hidden is simply not returned, and nothing here can say it was there.
// - A person on two links of one interaction is shown once, with one role each (a role is held on the link).
// - A role that has been retired is still shown (FR-002).
// - The organisation is the nearest one the user may open, by the name it had on the interaction's date (R-05).
// - Each table is read once for the page, and the rows are handed back so the caller need not read them again.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ReadOptions } from "../access/access-reads";
import { organisationRowOf, type RegisterReader } from "../register/register-reads";
import { newOrganisationCache, visibleReferencesOf } from "../register/stakeholder-cards";
import { TimelineReadFailure, type TimelineEntry } from "../timeline/entry-kinds";

type EntryPeople = TimelineEntry["people"];

/** The most people an entry names (contract EntryPerson list). */
const MAX_PEOPLE_PER_ENTRY = 40;
const LINK_FIELDS = ["person", "artefact", "role"];
const PERSON_FIELDS = ["fullName", "organisation"];
const ROLE_FIELDS = ["name", "active"];
/** What decides which organisation is shown, and the name it had on the date: both from one read. */
const ORGANISATION_FIELDS = ["name", "parentOrganisation", "state", "earlierName", "nameChangedOn"];

const textOf = (value: unknown): string | null => (typeof value === "string" ? value : null);

/** Unwraps a register read, so a failed store read fails the whole timeline page. */
function readOrThrow<T>(read: { ok: true; value: T } | { ok: false; failure: ConstructorParameters<typeof TimelineReadFailure>[0] }): T {
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return read.value;
}

/**
 * The name an organisation had on a date: its earlier name before a rename, its current name after (F-014's rename
 * keeps `earlierName` and the day it changed, `nameChangedOn`).
 */
export function nameOnDate(organisation: StoredRecord, occurredAt: number): string {
  const changed = textOf(organisation.nameChangedOn);
  const earlier = textOf(organisation.earlierName);
  if (changed !== null && earlier !== null && occurredAt < Date.parse(changed)) return earlier;
  return textOf(organisation.name) ?? "";
}

export interface InteractionOnPage {
  id: string;
  /** When it happened, in milliseconds: the organisation's name is the one it had then. */
  occurredAt: number;
}

/** The people of each interaction, and the rows they were built from: only rows F-006 gave this user. */
export interface EntryPeopleRead {
  /** By interaction id. An interaction with none the user may see has an empty list. */
  peopleOf: Map<string, EntryPeople>;
  links: readonly StoredRecord[];
  people: ReadonlyMap<string, StoredRecord>;
  organisations: ReadonlyMap<string, StoredRecord>;
}

/** Fields a caller wants on the same rows, so that it does not read them a second time. */
export interface AlsoRead {
  personFields?: readonly string[];
  organisationFields?: readonly string[];
}

/**
 * `options` is passed to the link read: F-021's timeline entries name commitments, which it has just read as the user, so
 * it says the artefacts are commitment ids and F-006 does not read an interaction for each (CR-F021-12).
 */
export async function entryPeopleOf(
  reader: RegisterReader, interactions: readonly InteractionOnPage[], also: AlsoRead = {}, options: ReadOptions = {},
): Promise<EntryPeopleRead> {
  const peopleOf = new Map<string, EntryPeople>(interactions.map((interaction) => [interaction.id, []]));
  if (interactions.length === 0) return { peopleOf, links: [], people: new Map(), organisations: new Map() };

  const links = readOrThrow(await reader.listIn("link", "artefact", interactions.map((interaction) => interaction.id), { fields: LINK_FIELDS }, options));
  const personIds = [...new Set(links.map((link) => textOf(link.person)).filter((id): id is string => id !== null))];
  // An archived person stays on the history they were part of; a person the user may not open is not returned.
  const personFields = [...PERSON_FIELDS, ...(also.personFields ?? [])];
  const people = new Map(readOrThrow(await reader.listIn("person", "id", personIds, { fields: personFields, includeArchived: true })).map((row) => [row.id, row]));

  const roleIds = [...new Set(links.map((link) => textOf(link.role)).filter((id): id is string => id !== null))];
  const roles = new Map(readOrThrow(await reader.listIn("role", "id", roleIds, { fields: ROLE_FIELDS, includeArchived: true })).map((row) => [row.id, row]));

  const organisationIds = [...new Set([...people.values()].map((person) => textOf(person.organisation)).filter((id): id is string => id !== null))];
  const organisationFields = [...ORGANISATION_FIELDS, ...(also.organisationFields ?? [])];
  const readOrganisations = async (ids: readonly string[]) =>
    readOrThrow(await reader.listIn("organisation", "id", ids, { fields: organisationFields, includeArchived: true }));
  const organisations = new Map((await readOrganisations(organisationIds)).map((row) => [row.id, row]));
  // F-014's cache is told what was just read, so it asks the store only about the parents of a hidden organisation.
  const cache = newOrganisationCache();
  for (const id of organisationIds) cache.checked.add(id);
  for (const row of organisations.values()) cache.known.set(row.id, organisationRowOf(row));
  const visibleOrganisation = readOrThrow(await visibleReferencesOf(reader, organisationIds, cache));
  // A parent shown in place of a hidden organisation was not in that read: its earlier name is still needed.
  const parentsShown = [...visibleOrganisation.values()].flatMap((ref) => (ref === null || organisations.has(ref.id) ? [] : [ref.id]));
  for (const row of await readOrganisations(parentsShown)) organisations.set(row.id, row);

  const occurredAtOf = new Map(interactions.map((interaction) => [interaction.id, interaction.occurredAt]));
  for (const interaction of interactions) {
    // One entry for each person, holding every role the person has on this interaction's links.
    const rolesByPerson = new Map<string, Set<string>>();
    for (const link of links.filter((candidate) => candidate.artefact === interaction.id)) {
      const personId = textOf(link.person);
      if (personId === null || !people.has(personId)) continue;
      const held = rolesByPerson.get(personId) ?? new Set<string>();
      const roleId = textOf(link.role);
      if (roleId !== null) held.add(roleId);
      rolesByPerson.set(personId, held);
    }
    const shown: EntryPeople = [...rolesByPerson.entries()].map(([personId, roleIdsHeld]) => {
      const person = people.get(personId)!;
      const organisationId = textOf(person.organisation);
      const reference = organisationId === null ? null : visibleOrganisation.get(organisationId) ?? null;
      const organisation = reference === null ? undefined : organisations.get(reference.id);
      return {
        id: personId,
        displayName: textOf(person.fullName) ?? "",
        organisationName: reference === null ? null : organisation === undefined ? reference.name : nameOnDate(organisation, occurredAtOf.get(interaction.id)!),
        roles: [...roleIdsHeld].map((roleId) => ({ id: roleId, name: textOf(roles.get(roleId)?.name) ?? "Role", retired: roles.get(roleId)?.active === false }))
          .sort((first, second) => (first.name < second.name ? -1 : first.name > second.name ? 1 : first.id < second.id ? -1 : 1)),
      };
    }).sort((first, second) => (first.displayName < second.displayName ? -1 : first.displayName > second.displayName ? 1 : first.id < second.id ? -1 : 1));
    peopleOf.set(interaction.id, shown.slice(0, MAX_PEOPLE_PER_ENTRY));
  }
  return { peopleOf, links, people, organisations };
}
