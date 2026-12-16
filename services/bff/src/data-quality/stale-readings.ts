// F-031 T058 (FR-007, FR-008, FR-029; data-model section 3; FS-DQ-03): why records are stale, worked out for the signed-in user and never stored.
//   - A person (not internal) or an organisation is "no-contact" when its last confirmed contact is missing or older than the setting
//     `stale.days`. The contact is F-014's: the latest link date over confirmed interactions the user may open (`lastContactOf`); an
//     organisation's is over its roll-up of people (its own and its visible units'). Reading as the user is what keeps a contact the
//     user may not open out of the answer: the reasons here never name or count it (FR-008).
//   - A person who is Moved or Left says so. An internal person has no contact-age flag: only Moved or Left, nothing about contact (FR-029).
//   - An archived record, an issue and a position have no stale reasons.
//   - `stale.days` is read through the settings module. If it cannot be read, no reason that needs it is given and the answer says
//     `unavailable` (A-10): there is no guessed threshold.
// The rule itself (the 60th day is inside, the 61st is not) is `staleReasons` of packages/data-quality-rules.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { staleReasons, type PersonStatus, type StaleReason } from "../../../../packages/data-quality-rules";
import { contactOf, lastContactByPerson } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import { rollUpsOf } from "../register/stakeholder-cards";
import { readStaleDays } from "./data-quality-settings";
import { isArchivedRow, isInternalPerson } from "./record-flags";
import type { StewardedRow } from "./stewarded-records";

export interface StaleReadings {
  /** `unavailable` when `stale.days` could not be read: then no record has a reason that needs it. */
  settingsState: "readable" | "unavailable";
  /** The reasons a record is stale, in the rule's order; none for a record that is not stale or was not asked about. */
  reasonsOf(recordId: string): StaleReason[];
}

export type StaleReadResult = { ok: true; value: StaleReadings } | { ok: false; failure: ConnectorFailureResult };

const statusOf = (entry: StewardedRow): PersonStatus => (entry.row.personStatus === "moved" || entry.row.personStatus === "left" ? entry.row.personStatus : "active");
const statusReasonsOf = (status: PersonStatus): StaleReason[] => (status === "active" ? [] : [status]);
const readingsOf = (reasons: ReadonlyMap<string, StaleReason[]>, settingsState: StaleReadings["settingsState"]): StaleReadings => ({
  settingsState, reasonsOf: (recordId) => reasons.get(recordId) ?? [],
});

/** The latest of some dates (ISO text sorts as dates do), or null when there are none. */
const latestOf = (dates: ReadonlyArray<string | null | undefined>): string | null =>
  dates.filter((date): date is string => typeof date === "string").sort().at(-1) ?? null;

/**
 * The stale reasons of these records, as the reader's user sees their contact. Only a person who is not internal and an organisation
 * need the threshold and the contact; if there are none among the records, neither is read.
 */
export async function readStaleReadings(reader: RegisterReader, entries: readonly StewardedRow[], today: string): Promise<StaleReadResult> {
  const reasons = new Map<string, StaleReason[]>();
  const live = entries.filter((entry) => !isArchivedRow(entry.row));
  for (const entry of live) if (isInternalPerson(entry.type, entry.row)) reasons.set(entry.row.id, statusReasonsOf(statusOf(entry)));

  const people = live.filter((entry) => entry.type === "person" && !isInternalPerson(entry.type, entry.row));
  const organisations = live.filter((entry) => entry.type === "organisation");
  if (people.length + organisations.length === 0) return { ok: true, value: readingsOf(reasons, "readable") };

  const staleDays = await readStaleDays(reader);
  if (!staleDays.ok) return staleDays.failure ? { ok: false, failure: staleDays.failure } : { ok: true, value: readingsOf(new Map(), "unavailable") };

  const rolledUp = await rollUpsOf(reader, organisations.map((entry) => entry.row.id), { unitsInOneRead: true });
  if (!rolledUp.ok) return rolledUp;
  const contact = await contactOf(reader, [...people.map((entry) => entry.row.id), ...[...rolledUp.value.values()].flat()], { datesOnly: true });
  if (!contact.ok) return contact;
  const lastContactOfPerson = lastContactByPerson(contact.value);

  const reasonsFor = (lastContact: string | null, personStatus?: PersonStatus): StaleReason[] => staleReasons({
    today, staleDays: staleDays.value, ...(personStatus === undefined ? {} : { personStatus }),
    contacts: lastContact === null ? [] : [{ occurredOn: lastContact, status: "confirmed" }],
  });
  for (const entry of people) reasons.set(entry.row.id, reasonsFor(lastContactOfPerson.get(entry.row.id) ?? null, statusOf(entry)));
  // An organisation's last contact is the latest of its people's (F-014's roll-up: the same as the latest link over all of them).
  for (const entry of organisations) {
    const covered = rolledUp.value.get(entry.row.id) ?? [];
    reasons.set(entry.row.id, reasonsFor(latestOf(covered.map((person) => lastContactOfPerson.get(person)))));
  }
  return { ok: true, value: readingsOf(reasons, "readable") };
}
