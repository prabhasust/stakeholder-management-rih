// F-030 T032 (FR-009, FR-010, FR-013, FR-031; DEC-F030-16; contracts/briefing-page-ui.md section 4): the one list of fixed words the
// Briefings screens show. Plain English at about a Year 8 level; each message says what happened and what to do next. A message is
// never built from a record's words, so nothing a person wrote can reach it.
import type { components } from "./briefing-types";

export type PackNotice = components["schemas"]["BriefingPack"]["notices"][number];

export const BRIEFING_MESSAGES = {
  "MSG-AI-OFF": "AI summaries are switched off. Everything below comes from records.",
  // Shown when the assistant, or the AI Suggestion log it needs, faulted for this pack: a fault passes, so "try again later" is true.
  "MSG-AI-UNAVAILABLE": "AI suggestions are not available right now. Everything below comes from records, and you can review and export this pack as usual. You can try again later.",
  "MSG-AI-NOT-FOR-ROLE": "AI summaries are shown only to people who can review them. Everything below comes from records.",
  "MSG-AI-LEFT-OUT": "Some AI statements are not shown because they would draw on more restricted records.",
  "MSG-DROPPED-ACCESS": "Some lines are not shown because of your current access.",
  "MSG-LINES-CHANGED": "Some lines are not shown because their records changed after you reviewed them.",
  "MSG-POSITION-CHANGED": "A position has changed since the review, so it is not included.",
  "MSG-INVITEES": "Some people invited to this meeting are not covered.",
  "MSG-PACK-SHORTENED": "This briefing is shortened because it is very long. Each section says how many lines are not shown. Open the source records for the full list.",
  "MSG-CAL-OFF": "To brief from a meeting, switch on calendar reading in your profile. You can still brief on a person, organisation or issue.",
  "MSG-NOT-KEPT": "This briefing is not kept. If you leave, you will need to brief again.",
  "MSG-EXPORT-REFUSED": "This briefing uses records your role does not let you export. You can still read it here.",
  "MSG-ENDED": "This briefing has ended. Brief me again.",
  "MSG-CONFIRM-FIRST": "Confirm or remove every AI statement before you mark the briefing reviewed.",
  "MSG-NO-SOURCE": "There is nothing to review: no records were found for this briefing.",
  "MSG-HUB-UNAVAILABLE": "The briefing could not be made right now. Try again in a few minutes.",
  "MSG-NO-ACCESS": "You do not have access to briefings.",
} as const;

export type BriefingMessageId = keyof typeof BRIEFING_MESSAGES;

/** The message each notice of a pack shows, in the order the notices are listed. */
export const NOTICE_MESSAGE: Record<PackNotice, BriefingMessageId> = {
  "ai-switched-off": "MSG-AI-OFF",
  "ai-unavailable": "MSG-AI-UNAVAILABLE",
  "ai-not-for-role": "MSG-AI-NOT-FOR-ROLE",
  "ai-lines-left-out": "MSG-AI-LEFT-OUT",
  "lines-dropped-access": "MSG-DROPPED-ACCESS",
  "lines-changed": "MSG-LINES-CHANGED",
  "position-changed": "MSG-POSITION-CHANGED",
  "some-invitees-not-covered": "MSG-INVITEES",
  "pack-shortened": "MSG-PACK-SHORTENED",
};

/** The words of the eight sections, in the order of a pack. */
export const SECTION_TITLES: Record<components["schemas"]["Section"]["id"], string> = {
  "relationship-history": "Relationship history",
  "key-contacts": "Key contacts",
  "current-issues": "Current issues",
  "risks": "Risks",
  "approved-positions": "Approved positions",
  "open-commitments": "Open commitments",
  "recent-interactions": "Recent interactions",
  "points-to-note": "Points to note",
};

export const TIME_FRAME_WORDS: Record<components["schemas"]["TimeFrame"], string> = {
  "last-6-weeks": "Last 6 weeks",
  "last-3-months": "Last 3 months",
  "last-6-months": "Last 6 months",
  "last-12-months": "Last 12 months",
  "last-24-months": "Last 24 months",
};
