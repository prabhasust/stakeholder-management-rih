// F-030 (FR-023, FR-024, FR-032, FR-037; contracts/briefing-page-ui.md section 4): the words for each pack notice, in one list.
// The reply carries the notice names only; the page (and a test) takes the words from here. Written for a reader at Year 8 level.
// DEC-F030-16: wording reviewed at G5. While the AI lines are blocked (DEC-F030-03), `ai-unavailable` says so plainly and does not
// say "try again": nothing the person does would bring the lines back.

/** The notice names, in the data-model's order. */
export const PACK_NOTICES = [
  "ai-switched-off", "ai-unavailable", "ai-not-for-role", "ai-lines-left-out", "lines-dropped-access", "lines-changed", "position-changed",
  "some-invitees-not-covered", "pack-shortened",
] as const;
export type PackNotice = (typeof PACK_NOTICES)[number];

export const BRIEFING_MESSAGES: Record<PackNotice, string> = {
  "ai-switched-off": "AI summaries are switched off. Everything below comes from records.",
  "ai-unavailable": "AI suggestions are not available in briefing packs for now. Everything below comes from records.",
  "ai-not-for-role": "AI summaries are shown only to people who can review them. Everything below comes from records.",
  "ai-lines-left-out": "Some AI statements are not shown because they would draw on more restricted records.",
  "lines-dropped-access": "Some lines are not shown because of your current access.",
  "lines-changed": "Some lines are not shown because their records changed after you reviewed them.",
  "position-changed": "A position has changed since the review, so it is not included.",
  "some-invitees-not-covered": "Some people invited to this meeting are not covered.",
  "pack-shortened": "This briefing is shortened because it is very long. Each section says how many lines are not shown. Open the source records for the full list.",
};
