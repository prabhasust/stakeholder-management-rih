// F-014 (FR-001, FR-002, FR-004, FR-014, FR-020, A-06): the cards of one list page, with everything a card shows read
// for the whole page at once (R-08): the nearest visible organisation of each, last contact, primary owner and, for an
// organisation, its status and the last contact over its people and its visible units' people.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { WHO_CAN_SEE_FALLBACK } from "../config/environment-profile";
import { buildTrustFacts, type WhoCanSeeResolver } from "../records/trust-facts";
import type { TableName } from "../../../../packages/canonical-model/types";
import { lastContactOf, rollUpPeople } from "./linked-records";
import { assignmentsOf, contactOf, hubUserNamesOf, lastContactByPerson, primaryOwnerIdOf } from "./register-facts";
import { organisationReaderOf, readOrganisationsInto, STORE_PAGE_SIZE, type RegisterReader } from "./register-reads";
import { relationshipStatusesOf } from "../relationships/relationship-status";
import { organisationCardOf, personCardOf, type StakeholderCard } from "./register-views";
import { referenceRefOf, type ReferenceRow } from "./reference-values";
import { nearestVisible, type OrganisationRef, type OrganisationRow, type ReadResult } from "./visible-organisation";

/** The fields a card is built from, besides the facts F-006 adds. */
export const PERSON_CARD_FIELDS = ["fullName", "givenName", "familyName", "positionTitle", "organisation", "personType", "personStatus", "hubUser", "verified", "state"];
export const ORGANISATION_CARD_FIELDS = ["name", "parentOrganisation", "status", "verified", "state"];

/** The organisations a door call has read, and the ids it has asked for (found or not). */
export interface OrganisationCache {
  known: Map<string, OrganisationRow>;
  checked: Set<string>;
}

export function newOrganisationCache(): OrganisationCache {
  return { known: new Map(), checked: new Set() };
}

/** The nearest visible organisation for each stored reference, reading the referenced ones in one batch first. */
export async function visibleReferencesOf(reader: RegisterReader, ids: readonly string[], cache: OrganisationCache): Promise<ReadResult<Map<string, OrganisationRef | null>>> {
  const batch = await readOrganisationsInto(reader, ids, cache.known, cache.checked);
  if (!batch.ok) return batch;
  const organisationReader = organisationReaderOf(reader, cache.known, cache.checked);
  const refs = new Map<string, OrganisationRef | null>();
  for (const id of new Set(ids)) {
    const visible = await nearestVisible(organisationReader, id);
    if (!visible.ok) return visible;
    refs.set(id, visible.value);
  }
  return { ok: true, value: refs };
}

/** Levels of units read at most by `unitsInBatches`; a hierarchy deeper than this is cut (the same cut as one page of the store's own query). */
const MOST_UNIT_LEVELS = 5;

/**
 * The units under each of several organisations, found a level at a time: one batched read of the organisations whose parent is in the
 * level above (F-031 T115: one hierarchy query per organisation was one store call per item). Only organisations the user may open
 * are read, as with the hierarchy query. A unit under two of the organisations asked about is under both.
 */
async function unitsInBatches(reader: RegisterReader, organisationIds: readonly string[]): Promise<ReadResult<Map<string, string[]>>> {
  const childrenOf = new Map<string, string[]>();
  const seen = new Set(organisationIds);
  let level = [...seen];
  for (let depth = 0; depth < MOST_UNIT_LEVELS && level.length > 0; depth += 1) {
    const read = await reader.listIn("organisation", "parentOrganisation", level, { fields: ["name", "parentOrganisation"] });
    if (!read.ok) return read;
    const next: string[] = [];
    for (const unit of read.value) {
      const parent = String(unit.parentOrganisation ?? "");
      childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), unit.id]);
      if (!seen.has(unit.id)) { seen.add(unit.id); next.push(unit.id); }
    }
    level = next;
  }
  const unitsOf = new Map<string, string[]>();
  for (const id of organisationIds) {
    const under = new Set<string>();
    const pending = [...(childrenOf.get(id) ?? [])];
    for (let unit = pending.pop(); unit !== undefined; unit = pending.pop()) {
      if (unit === id || under.has(unit)) continue;
      under.add(unit);
      pending.push(...(childrenOf.get(unit) ?? []));
    }
    unitsOf.set(id, [...under]);
  }
  return { ok: true, value: unitsOf };
}

/**
 * The roll-up people (A-06) of several organisations at once. Each organisation's units are found with its own
 * hierarchy query (that query takes one id), or, with `unitsInOneRead`, a level at a time in batches; the people of
 * all the organisations and units are then read in one batched `whereIn` and shared out again. Each organisation gets
 * the same people as `rollUpOf`: its own and its units', first 300 by record id.
 */
export async function rollUpsOf(reader: RegisterReader, organisationIds: readonly string[], options: { unitsInOneRead?: boolean } = {}): Promise<ReadResult<Map<string, string[]>>> {
  let unitsOf = new Map<string, string[]>();
  if (options.unitsInOneRead) {
    const found = await unitsInBatches(reader, organisationIds);
    if (!found.ok) return found;
    unitsOf = found.value;
  } else {
    for (const id of organisationIds) {
      const units = await reader.listUnder(id, ["name", "parentOrganisation"], 1);
      if (!units.ok) return units;
      unitsOf.set(id, units.value.rows.map((unit) => unit.id));
    }
  }
  const everyOrganisation = [...organisationIds, ...[...unitsOf.values()].flat()];
  const rolledUp = new Map<string, string[]>();
  if (everyOrganisation.length === 0) return { ok: true, value: rolledUp };
  const people = await reader.listIn("person", "organisation", everyOrganisation, { fields: ["organisation"] });
  if (!people.ok) return people;
  const peopleIn = new Map<string, string[]>();
  for (const person of people.value) peopleIn.set(String(person.organisation), [...(peopleIn.get(String(person.organisation)) ?? []), person.id]);
  for (const id of organisationIds) {
    const covered = [id, ...(unitsOf.get(id) ?? [])].flatMap((organisation) => peopleIn.get(organisation) ?? []);
    rolledUp.set(id, rollUpPeople(covered).ids);
  }
  return { ok: true, value: rolledUp };
}

/** The cards of one page, in the page's order. */
export async function cardsOf(
  reader: RegisterReader, page: ReadonlyArray<{ table: TableName; row: StoredRecord }>, cache: OrganisationCache, now: Date,
  whoCanSee: WhoCanSeeResolver = () => WHO_CAN_SEE_FALLBACK,
): Promise<ReadResult<StakeholderCard[]>> {
  const people = page.filter((entry) => entry.table === "person").map((entry) => entry.row);
  const organisations = page.filter((entry) => entry.table === "organisation").map((entry) => entry.row);
  const textOf = (value: unknown) => (typeof value === "string" ? [value] : []);

  const references = await visibleReferencesOf(reader, [...people.flatMap((row) => textOf(row.organisation)), ...organisations.flatMap((row) => textOf(row.parentOrganisation))], cache);
  if (!references.ok) return references;

  // An organisation card's last contact is over its people and its visible units' people (A-06). The people of every
  // organisation on the page are read in one batch (TS-39), not one read per card.
  const rolledUpPeople = await rollUpsOf(reader, organisations.map((row) => row.id));
  if (!rolledUpPeople.ok) return rolledUpPeople;
  const rolledUp = rolledUpPeople.value;
  const contact = await contactOf(reader, [...people.map((row) => row.id), ...[...rolledUp.values()].flat()]);
  if (!contact.ok) return contact;
  const lastContact = lastContactByPerson(contact.value);

  const assignments = await assignmentsOf(reader, page.map((entry) => entry.row.id));
  if (!assignments.ok) return assignments;
  const ownerIds = new Map(page.map((entry) => [entry.row.id, primaryOwnerIdOf(assignments.value.get(entry.row.id) ?? [], now)]));
  const names = await hubUserNamesOf(reader, [...ownerIds.values()].filter((id): id is string => id !== undefined));
  if (!names.ok) return names;
  const ownerOf = (id: string) => {
    const owner = ownerIds.get(id);
    return owner === undefined ? null : names.value(owner);
  };

  const statusRows = new Map<string, ReferenceRow>();
  const statusIds = organisations.flatMap((row) => textOf(row.status));
  if (statusIds.length > 0) {
    const statuses = await reader.listIn("category", "id", statusIds, { fields: ["name", "parent", "active"], includeArchived: true });
    if (!statuses.ok) return statuses;
    for (const row of statuses.value) statusRows.set(row.id, referenceRowOf(row));
  }

  // CR-F025-03 part A: each card's relationship status, taken from the latest assessment (F-025's relationship-status.ts),
  // read for the whole page at once. A caller without the column profile gets null and no assessment is read for them.
  const relationshipStatuses = await relationshipStatusesOf(reader, page.map((entry) => entry.row.id));
  if (!relationshipStatuses.ok) return relationshipStatuses;
  const statusFactsOf = (id: string) => {
    const relationshipStatus = relationshipStatuses.value.get(id) ?? null;
    return { relationshipStatus, maskedFields: relationshipStatus === null ? ["relationshipStatus"] : [] };
  };

  const cards = page.map(({ table, row }): StakeholderCard => {
    if (table === "person") {
      return personCardOf(row, {
        organisation: typeof row.organisation === "string" ? references.value.get(row.organisation) ?? null : null,
        lastContact: lastContact.get(row.id) ?? null,
        primaryOwner: ownerOf(row.id),
        trust: buildTrustFacts(row, whoCanSee),
        ...statusFactsOf(row.id),
      });
    }
    const covered = new Set(rolledUp.get(row.id) ?? []);
    return organisationCardOf(row, {
      organisation: typeof row.parentOrganisation === "string" ? references.value.get(row.parentOrganisation) ?? null : null,
      lastContact: lastContactOf(contact.value.links.filter((link) => covered.has(link.person)), contact.value.interactions),
      primaryOwner: ownerOf(row.id),
      trust: buildTrustFacts(row, whoCanSee),
      organisationStatus: referenceRefOf(row.status, statusRows),
      ...statusFactsOf(row.id),
    });
  });
  return { ok: true, value: cards };
}

/** A reference row as reference-values.ts reads it. */
export function referenceRowOf(row: StoredRecord): ReferenceRow {
  return {
    id: row.id,
    version: String(row.version ?? ""),
    name: typeof row.name === "string" ? row.name : null,
    // A stakeholder group names its parent in `parentGroup`; a category or topic in `parent`.
    parent: typeof row.parent === "string" ? row.parent : typeof row.parentGroup === "string" ? row.parentGroup : null,
    active: row.active !== false,
    ...(row.side === "stakeholder" || row.side === "client" ? { side: row.side } : {}),
    // F-034 CR-06: the other columns of the nine lists, present only on the rows that have them.
    ...(typeof row.description === "string" ? { description: row.description } : {}),
    ...(typeof row.order === "number" ? { order: row.order } : {}),
    ...(typeof row.liveFromRelease === "string" ? { liveFromRelease: row.liveFromRelease as "F" | "MVP" | "R2" | "R3" } : {}),
    ...(typeof row.internalOnly === "boolean" ? { internalOnly: row.internalOnly } : {}),
    ...(typeof row.code === "string" ? { code: row.code } : {}),
    ...(typeof row.scale === "string" ? { scale: row.scale } : {}),
  };
}

export { STORE_PAGE_SIZE };
