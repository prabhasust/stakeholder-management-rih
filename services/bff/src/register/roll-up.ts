// The people an organisation's roll-up covers (F-014 A-06; F-016 CR-F016-03 part D). Both the organisation page and the
// organisation's timeline are built over these people, so they are found in one place: the organisation's own people and
// those of its visible units, at most 300, first by record id.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { rollUpPeople } from "./linked-records";
import type { RegisterReader } from "./register-reads";
import type { ReadResult } from "./visible-organisation";

/**
 * The people an organisation's roll-up covers: its own and those of its visible units (read up to `unitPages` pages of
 * 100 units), at most 300, first by record id. `complete` is false when there were more units or people than that.
 * Outside simulated mode the store has no hierarchy query, so this fails as `unavailable` and no partial list is given.
 * `withArchivedPeople` is for a history: what an archived person was part of still happened (F-016 FR-008). The
 * organisation page leaves them out, which is the default.
 */
export async function rollUpOf(
  reader: RegisterReader, organisationId: string, unitPages: number, { withArchivedPeople = false } = {},
): Promise<ReadResult<{ people: string[]; complete: boolean; units: StoredRecord[] }>> {
  const units = await reader.listUnder(organisationId, ["name", "parentOrganisation"], unitPages);
  if (!units.ok) return units;
  const organisations = [organisationId, ...units.value.rows.map((row) => row.id)];
  const people = await reader.listIn("person", "organisation", organisations, { fields: ["organisation"], includeArchived: withArchivedPeople });
  if (!people.ok) return people;
  const capped = rollUpPeople(people.value.map((row) => row.id));
  return { ok: true, value: { people: capped.ids, complete: capped.complete && units.value.complete, units: units.value.rows } };
}
