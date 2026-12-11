// Reads the values of a proposal for the screen (F-020 T039; FR-007, FR-009). The hub's `ProposedValue.value` is a union
// that only its `field` tells apart, so the narrowing is done here once, in one place. Every result is plain text.
import type { components } from "./ai-capture-types";
import type { CaptureProposalView, ProposedValue } from "../capture-client";
import { AI_WORDS } from "./ai-capture-messages";

type Schemas = components["schemas"];

/** True when the hub's reply carries values the screen should mark: only the state "shown" does (data-model 1.3). */
export const isShown = (view: CaptureProposalView): boolean => view.proposalState === "shown" && view.values.length > 0;

/** The summary of the proposal, with the parts of the original it used; undefined when the AI gave none. */
export function summaryOf(view: CaptureProposalView): Schemas["SummaryValue"] | undefined {
  return view.values.find((shown) => shown.field === "summary")?.value as Schemas["SummaryValue"] | undefined;
}

/** The person the proposal names as a "people" value, if it does; a role or organisation points at one by id only. */
export function proposedPerson(view: CaptureProposalView, personId: string): Schemas["PersonValue"] | undefined {
  const named = view.values.find((shown) => shown.field === "people" && (shown.value as Schemas["PersonValue"]).personId === personId);
  return named?.value as Schemas["PersonValue"] | undefined;
}

const personName = (view: CaptureProposalView, personId: string): string | undefined => proposedPerson(view, personId)?.name;

/** One value as a line of words: what the AI suggested, never HTML. */
export function wordsOf(view: CaptureProposalView, shown: ProposedValue): string {
  switch (shown.field) {
    case "summary": return (shown.value as Schemas["SummaryValue"]).text;
    case "sentiment": return (shown.value as Schemas["SentimentValue"]).sentiment;
    case "topics": return (shown.value as Schemas["TopicValue"]).name;
    case "people": return (shown.value as Schemas["PersonValue"]).name;
    case "organisations": return (shown.value as Schemas["OrganisationValue"]).name;
    case "roles": {
      const role = shown.value as Schemas["RoleValue"];
      const who = personName(view, role.personId);
      return who === undefined ? role.roleName : `${role.roleName} · ${who}`;
    }
    default: {
      const draft = shown.value as Schemas["DraftCommitment"];
      return `${draft.title} · ${draft.dueDate ?? draft.dateAsWritten ?? AI_WORDS.noDueDate}`;
    }
  }
}
