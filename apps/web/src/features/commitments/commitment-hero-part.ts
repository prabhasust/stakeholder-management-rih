// What Home draws from the commitment summary (F-021 FR-031, CR-F021-05; contracts/commitment-screens-ui.md S-9): the hero line
// "<n> commitments due this week" and the rows of the "Due soon" card. Plain TypeScript, so a unit test can run it; the hook in
// `use-due-soon-card.tsx` puts it on Home.
import type { HomeCardItem } from "../../shared/records/home-card-registry";
import type { TrustFacts } from "../../shared/records/records-client";
import type { CommitmentSummary } from "./commitment-client";
import { commitmentPathOf } from "./commitment-paths";

/**
 * The hub's own trust facts for a commitment row (DEC-F021-06): the hub holds it, it was entered by a person, and the line says
 * only what the trust strip's default says. No scope word and no name.
 */
const HUB_OWN_TRUST: TrustFacts = {
  whoCanSee: "Only people with access to these records can see this.",
  source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [],
};

/** "6 commitments due this week", "1 commitment due this week", or null: no part for none, or for a user who may not open the list. */
export function heroWordsOf(summary: CommitmentSummary): string | null {
  if (!summary.mayOpenList || summary.dueThisWeek === 0) return null;
  return `${summary.dueThisWeek} ${summary.dueThisWeek === 1 ? "commitment" : "commitments"} due this week`;
}

/** The "Due soon" card's items, in the reply's order (the door puts overdue first). */
export function dueSoonItemsOf(summary: CommitmentSummary): HomeCardItem[] {
  if (!summary.mayOpenList) return [];
  return summary.dueSoon.map((row) => ({
    title: row.title,
    href: commitmentPathOf(row.id),
    kind: "commitment",
    statusWord: row.dueState === "overdue" ? "Overdue" : "Due soon",
    dueDate: row.dueDate,
    sensitivity: row.sensitivity,
    trust: HUB_OWN_TRUST,
  }));
}
