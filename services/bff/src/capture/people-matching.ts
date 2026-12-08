// Proposes who the people of an email or meeting are (FR-004, FR-008, FR-044, BRU-13). It is worked out each time an
// item is opened, by work email, over the people the user may open at that moment: both reads go through F-006 as the
// user, so a hidden person is not returned and answers exactly like an address nobody holds.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { nameOnDate } from "../interactions/entry-people";
import type { RegisterReader } from "../register/register-reads";
import { newOrganisationCache, visibleReferencesOf } from "../register/stakeholder-cards";
import type { ReadResult } from "../register/visible-organisation";
import type { SourcePerson } from "./source-people";

const PERSON_FIELDS = ["fullName", "organisation", "personType", "workEmail"];
const ORGANISATION_NAME_FIELDS = ["name", "earlierName", "nameChangedOn"];
const MOST_NAME = 80;

/** The contract's ProposedPerson. The last three are there only when one person was matched. */
export interface ProposedPerson {
  displayName: string;
  address: string;
  part: SourcePerson["part"];
  match: "known_stakeholder" | "not_known" | "shared_address" | "internal_colleague";
  personId?: string;
  organisationName?: string | null;
  personType?: "external" | "internal";
}

/** A person record that holds an address. */
interface Holder {
  id: string;
  fullName?: unknown;
  personType?: unknown;
  organisation?: unknown;
}

type Match =
  /** `internal_colleague` with no holder is the user themselves, when the register holds no record of them. */
  | { match: "not_known" | "shared_address" | "internal_colleague" }
  | { match: "known_stakeholder" | "internal_colleague"; holder: Holder };

/** What one source address stands for, given the openable people who hold it. */
export function matchOf(person: SourcePerson, holders: readonly Holder[], isUser = false): Match {
  // The user is never an unknown person to be added to the register as someone outside (data-model §2.1).
  if (isUser && (person.declined || holders.length === 0)) return { match: "internal_colleague" };
  // Someone who declined did not take part, so they are proposed as nobody (FR-008).
  if (person.declined || holders.length === 0) return { match: "not_known" };
  // A unit's address held by several people says nothing about which of them wrote (FR-044).
  if (holders.length > 1) return { match: "shared_address" };
  const [holder] = holders;
  return { match: holder.personType === "internal" ? "internal_colleague" : "known_stakeholder", holder };
}

const addressKey = (address: unknown): string => String(address ?? "").toLowerCase();
const organisationIdOf = (holder: Holder): string | undefined =>
  typeof holder.organisation === "string" ? holder.organisation : undefined;

/**
 * The organisation name to show for each organisation id: that of the nearest organisation the user may open, as it
 * was called on the date of the source. An id with no openable organisation has no entry.
 */
async function organisationNamesOn(reader: RegisterReader, ids: readonly string[], onDate: number): Promise<ReadResult<Map<string, string>>> {
  const visible = await visibleReferencesOf(reader, ids, newOrganisationCache());
  if (!visible.ok) return visible;
  const shownIds = [...visible.value.values()].flatMap((reference) => (reference === null ? [] : [reference.id]));
  const rows = await reader.listIn("organisation", "id", shownIds, { fields: ORGANISATION_NAME_FIELDS, includeArchived: true });
  if (!rows.ok) return rows;
  const byId = new Map<string, StoredRecord>(rows.value.map((row) => [row.id, row]));
  const names = new Map<string, string>();
  for (const [id, reference] of visible.value) {
    const organisation = reference === null ? undefined : byId.get(reference.id);
    if (organisation) names.set(id, nameOnDate(organisation, onDate));
  }
  return { ok: true, value: names };
}

/** Each source person with what the register knows about them, in the order the item lists them. */
export async function proposePeople(
  reader: RegisterReader, people: readonly SourcePerson[], onDate: number, userAddress = "",
): Promise<ReadResult<ProposedPerson[]>> {
  const addresses = people.map((person) => addressKey(person.workEmail));
  const found = await reader.listIn("person", "workEmail", addresses, { fields: PERSON_FIELDS });
  if (!found.ok) return found;
  const matches = people.map((person) => {
    const holders = found.value.filter((row) => addressKey(row.workEmail) === addressKey(person.workEmail));
    return { person, matched: matchOf(person, holders, addressKey(person.workEmail) === addressKey(userAddress)) };
  });

  const organisationIds = matches.flatMap(({ matched }) => ("holder" in matched ? organisationIdOf(matched.holder) ?? [] : []));
  const names = await organisationNamesOn(reader, organisationIds, onDate);
  if (!names.ok) return names;

  const proposed = matches.map(({ person, matched }): ProposedPerson => {
    const asSent = { displayName: person.name, address: person.workEmail, part: person.part, match: matched.match };
    if (!("holder" in matched)) return asSent;
    const { holder } = matched;
    return {
      ...asSent,
      displayName: String(holder.fullName ?? person.name).slice(0, MOST_NAME),
      personId: holder.id,
      organisationName: names.value.get(organisationIdOf(holder) ?? "") ?? null,
      personType: matched.match === "internal_colleague" ? "internal" : "external",
    };
  });
  return { ok: true, value: proposed };
}
