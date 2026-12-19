// The stale rule (F-031 FR-007, FR-008, data-model.md section 3). Pure.
// The caller passes only the contacts the viewer may open, so a hidden contact is never seen here (FR-008).
import { addDaysTo } from "../commitment-rules/canberra-date";

export type StaleReason = "no-contact" | "moved" | "left";
export type PersonStatus = "active" | "moved" | "left";

export interface Contact {
  occurredOn: string; // "YYYY-MM-DD"
  status: "draft" | "confirmed";
}

export interface StaleFacts {
  today: string;
  staleDays: number;
  /** Absent for an organisation, which has no status of its own. */
  personStatus?: PersonStatus;
  contacts: readonly Contact[];
}

/** The latest confirmed contact, or null. A draft is not a contact: nobody has confirmed it happened. */
function latestConfirmedContact(contacts: readonly Contact[]): string | null {
  const dates = contacts.filter((contact) => contact.status === "confirmed").map((contact) => contact.occurredOn);
  return dates.length === 0 ? null : dates.reduce((latest, date) => (date > latest ? date : latest));
}

/**
 * Why a record is stale, in a fixed order, or an empty list when it is not. The last day inside the threshold is not
 * stale: with 60 days, a contact 60 days ago is fine and one 61 days ago is stale. Moved and left count whatever the
 * contact.
 */
export function staleReasons(facts: StaleFacts): StaleReason[] {
  const reasons: StaleReason[] = [];
  const latest = latestConfirmedContact(facts.contacts);
  if (latest === null || latest < addDaysTo(facts.today, -facts.staleDays)) reasons.push("no-contact");
  if (facts.personStatus === "moved") reasons.push("moved");
  if (facts.personStatus === "left") reasons.push("left");
  return reasons;
}
