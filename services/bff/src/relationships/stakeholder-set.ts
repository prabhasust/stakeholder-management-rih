// F-025 T067, T075, T081 (FR-009 to FR-015, FR-019): the stakeholders the relationship views are made from, read as the
// signed-in user (so F-006 has already dropped every record the user may not open) and narrowed by the filters the
// doors share: owner, role seen, organisation. At most 1,000 people and 1,000 organisations are read; `complete` is false
// when either read stopped at its cap. Archived stakeholders are never read (the reader leaves them out), so no view
// lists, places, counts or flags one. External people only: a colleague is not a stakeholder.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { contactOf, assignmentsOf } from "../register/register-facts";
import { currentAssignments } from "../register/owners";
import { peopleSeenInRole } from "../register/roles-seen";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";

export type Sensitivity = "general" | "sensitive" | "restricted";

/** One stakeholder as the views need it. `organisationId` is a person's current organisation, or an organisation's parent. */
export interface StakeholderRow {
  id: string;
  kind: "person" | "organisation";
  name: string;
  sensitivity: Sensitivity;
  organisationId: string | null;
}

export interface StakeholderFilters { owner?: string; role?: string; organisation?: string }

export interface StakeholderSet { people: StakeholderRow[]; organisations: StakeholderRow[]; complete: boolean }

const PERSON_FIELDS = ["fullName", "givenName", "familyName", "organisation", "sensitivity", "personType", "state"];
const ORGANISATION_FIELDS = ["name", "parentOrganisation", "sensitivity", "state"];

const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);
const sensitivityOf = (value: unknown): Sensitivity => (value === "sensitive" || value === "restricted" ? value : "general");

function personRowOf(row: StoredRecord): StakeholderRow {
  const name = text(row.fullName) ?? [text(row.givenName), text(row.familyName)].filter(Boolean).join(" ");
  return { id: row.id, kind: "person", name, sensitivity: sensitivityOf(row.sensitivity), organisationId: text(row.organisation) };
}

function organisationRowOf(row: StoredRecord): StakeholderRow {
  return { id: row.id, kind: "organisation", name: text(row.name) ?? "", sensitivity: sensitivityOf(row.sensitivity), organisationId: text(row.parentOrganisation) };
}

/** Every external person and organisation the user may open, narrowed by the filters. */
export async function readStakeholderSet(
  reader: RegisterReader, filters: StakeholderFilters, now: Date,
  /** The heat map counts people only: an organisation stays whatever its own owners and roles are, and a row is made only when a person is counted in it. */
  narrowOrganisations = true,
): Promise<ReadResult<StakeholderSet>> {
  const peopleRead = await reader.listAll("person", { where: { personType: "external" }, fields: PERSON_FIELDS });
  if (!peopleRead.ok) return peopleRead;
  const organisationsRead = await reader.listAll("organisation", { fields: ORGANISATION_FIELDS });
  if (!organisationsRead.ok) return organisationsRead;
  let people = peopleRead.value.rows.map(personRowOf);
  let organisations = organisationsRead.value.rows.map(organisationRowOf);
  const complete = peopleRead.value.complete && organisationsRead.value.complete;
  const empty = { ok: true as const, value: { people: [], organisations: [], complete } };

  // A hidden or unknown organisation gives an empty result, never a different status (the contract's filter text).
  if (filters.organisation !== undefined) {
    if (!organisations.some((organisation) => organisation.id === filters.organisation)) return empty;
    people = people.filter((person) => person.organisationId === filters.organisation);
    organisations = organisations.filter((organisation) => organisation.id === filters.organisation);
  }

  if (filters.role !== undefined) {
    const contact = await contactOf(reader, people.map((person) => person.id));
    if (!contact.ok) return contact;
    const seen = new Set(peopleSeenInRole(contact.value.links, contact.value.interactions, filters.role));
    people = people.filter((person) => seen.has(person.id));
    // An organisation is kept when one of its people is.
    const organisationsOfSeen = new Set(people.map((person) => person.organisationId));
    if (narrowOrganisations) organisations = organisations.filter((organisation) => organisationsOfSeen.has(organisation.id));
  }

  if (filters.owner !== undefined) {
    const assignments = await assignmentsOf(reader, [...people, ...organisations].map((stakeholder) => stakeholder.id));
    if (!assignments.ok) return assignments;
    const owns = (stakeholder: StakeholderRow) => ownersOf(assignments.value.get(stakeholder.id) ?? [], now).includes(filters.owner!);
    people = people.filter(owns);
    if (narrowOrganisations) organisations = organisations.filter(owns);
  }

  return { ok: true, value: { people, organisations, complete } };
}

/** The hub users who currently own a stakeholder as primary or secondary owner. A steward never counts. */
export function ownersOf(assignments: readonly StoredRecord[], now: Date): string[] {
  const current = [...currentAssignments(assignments, "primary-owner", now), ...currentAssignments(assignments, "secondary", now)];
  return [...new Set(current.map((row) => row.internalUser).filter((user): user is string => typeof user === "string"))];
}
