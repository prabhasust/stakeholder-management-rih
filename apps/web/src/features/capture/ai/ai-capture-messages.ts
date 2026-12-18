// The words of the AI parts of the capture review (F-020 UI contract section 2, AIC-01 to AIC-13). One place, so a
// change of wording touches no component.
import type { CaptureProposalView } from "../capture-client";

export const AI_WORDS = {
  /** The mark beside each value (FR-009). The words, not only the colour, say it is a suggestion. */
  suggested: "AI suggested",
  generatedChip: "AI-generated",
  /** The page header while a proposal is shown (replaces F-018's "Not saved"). */
  headerPill: "AI suggestion · Not saved",
  suggestedFormTitle: "Review suggested record",
  panelLabel: "AI suggestions",
  preparing: "Preparing AI suggestions…",
  notKnownHeading: "Not a known stakeholder",
  noDueDate: "No due date yet",
  /** The words of one decision, shown in place of "AI suggested" once a person has decided (FR-010, AIC-03). */
  decided: { accepted: "Accepted", edited: "Edited", rejected: "Rejected" },
  accept: "Accept",
  edit: "Edit",
  reject: "Reject",
  saveEdit: "Save edit",
  acceptAll: "Accept all suggestions",
  /** The line over the values (owner, 15 Dec 2026): "3 of 7 suggestions to decide", or that all are decided. */
  toDecide: (waiting: number, total: number) => (waiting === 0 ? `All ${total} suggestions decided` : `${waiting} of ${total} suggestions to decide`),
  /** What the sentiment choices are called when a person edits one. */
  sentiments: { positive: "Positive", neutral: "Neutral", negative: "Negative" },
  /** BRU-14: said beside the sentiment, whatever the person decides. */
  sentimentReminder: "Sentiment about people must be professional and factual.",
  /** AIC-05: the words of a draft commitment's callout. A part the AI did not propose says what the person has to add. */
  draft: {
    title: "Title",
    madeBy: "Made by",
    madeByWho: { client: "Client", stakeholder: "Stakeholder" },
    dueDate: "Due date",
    owner: "Owner",
    status: "Status",
    statusOpen: "Open",
    needsDate: "Needs a due date",
    needsOwner: "Needs an owner",
    addToAccept: "Add a due date and an owner to accept this commitment",
    asWritten: (text: string) => `As written: ${text}`,
    acceptAgain: "You changed this commitment after accepting it. Accept it again to use the change.",
  },
  /** AIC-04: said when confirm is pressed with values still waiting. Same words as the hub's, so either source reads alike. */
  unresolved: (names: readonly string[]) => `Decide on each AI suggestion before saving - ${names.join(", ")}.`,
  sourcePrefix: "Source: ",
  fields: {
    summary: "Summary", sentiment: "Sentiment", topics: "Topic", people: "Person", organisations: "Organisation",
    roles: "Role", deadlines: "Draft commitment",
  },
  /** One line for each state that shows no values (AIC-08 to AIC-12). */
  unavailable: {
    switched_off: "AI suggestions are switched off",
    not_available: "AI suggestions are not available now",
    not_for_notes: "AI suggestions are not available for pasted notes",
    opted_out: "AI suggestions are not available because calendar matching is off for you",
    source_gone: "The original is not available, so there are no AI suggestions",
  } as Partial<Record<CaptureProposalView["proposalState"], string>>,
} as const;
