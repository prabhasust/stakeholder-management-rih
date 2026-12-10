// F-025 T080 (FR-014, FR-015, FS-PRI-05): who needs attention, and why. A stakeholder is listed for either reason:
//   status     the latest assessment's status is one of the attention statuses (column-profile holders only; a caller
//              without the profile has a null status, so this reason never arises for them), or
//   no-contact the last confirmed contact was more than the stale days ago. A stakeholder never contacted is not listed
//              for this reason, because there is no date to count from.
// Days are whole Canberra calendar days (FS-INT-06), so a daylight-saving change never moves anyone across the line.
// The list puts stakeholders the user owns first, then by name, then by id: never by status or days.
import type { AssessedStatus } from "./relationship-settings";
import type { RelationshipStatus } from "./relationship-status";

export interface AttentionSettings { statuses: readonly AssessedStatus[]; staleDays: number }

/** A stakeholder the user may open. `status` is null when the caller may not see assessments; `lastContact` is ISO text or null. */
export interface AttentionCandidate {
  id: string;
  name: string;
  kind: "person" | "organisation";
  sensitivity: string;
  lastContact: string | null;
  status: RelationshipStatus | null;
  owned: boolean;
}

export type AttentionReason = { kind: "status"; relationshipStatus: AssessedStatus } | { kind: "no-contact"; days: number };

export interface AttentionItem { id: string; name: string; kind: "person" | "organisation"; sensitivity: string; owned: boolean; reasons: AttentionReason[] }

const CANBERRA = "Australia/Canberra";
const DAY_MS = 24 * 60 * 60 * 1000;
const canberraDate = new Intl.DateTimeFormat("en-CA", { timeZone: CANBERRA, year: "numeric", month: "2-digit", day: "2-digit" });

/** The Canberra calendar date of a moment, as a day number (days since 1970-01-01 in that calendar). */
function canberraDayNumber(moment: Date): number {
  const [year, month, day] = canberraDate.format(moment).split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

/** Whole Canberra calendar days from `from` to `now`. */
export const canberraDaysBetween = (from: string, now: Date): number => canberraDayNumber(now) - canberraDayNumber(new Date(from));

const byOwnedThenName = (a: AttentionItem, b: AttentionItem) =>
  Number(b.owned) - Number(a.owned) || a.name.localeCompare(b.name, "en-AU") || a.id.localeCompare(b.id);

export function needsAttentionOf(candidates: readonly AttentionCandidate[], settings: AttentionSettings, now: Date): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const one of candidates) {
    const reasons: AttentionReason[] = [];
    if (one.status !== null && one.status !== "not-assessed" && settings.statuses.includes(one.status)) {
      reasons.push({ kind: "status", relationshipStatus: one.status });
    }
    const days = one.lastContact === null ? null : canberraDaysBetween(one.lastContact, now);
    if (days !== null && days > settings.staleDays) reasons.push({ kind: "no-contact", days });
    if (reasons.length > 0) items.push({ id: one.id, name: one.name, kind: one.kind, sensitivity: one.sensitivity, owned: one.owned, reasons });
  }
  return items.sort(byOwnedThenName);
}
