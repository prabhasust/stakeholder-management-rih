// The AI part of "Confirm and save" (F-020 T045; FR-010, FR-011; contract `ConfirmAiPart`; plan rules AC-01, AC-02): which
// shown values still wait for a decision, and the outcomes to send once none does. The browser sends only what the person
// decided; the hub works out role sources and log outcomes itself from the stored proposal (AC-06). No React here.
import type { CaptureProposalView, ConfirmAiPart, ProposedValue } from "../capture-client";
import type { components } from "./ai-capture-types";
import type { Decisions } from "./decision-types";
import { isShown } from "./proposal-values";

type Schemas = components["schemas"];

/** The name of a value in the words about what is waiting; the same names the hub's refusal uses (FR-011). */
export function nameOfValue(shown: ProposedValue): string {
  switch (shown.field) {
    case "summary": return "summary";
    case "sentiment": return "sentiment";
    case "roles": return `${(shown.value as Schemas["RoleValue"]).roleName} (missing role)`;
    case "deadlines": return (shown.value as Schemas["DraftCommitment"]).title;
    default: return (shown.value as Schemas["TopicValue"]).name;
  }
}

/** The values the person was shown and has not yet accepted, edited or rejected, in the order shown. */
export function waitingValues(view: CaptureProposalView, decisions: Decisions): ProposedValue[] {
  return isShown(view) ? view.values.filter((shown) => decisions[shown.valueId] === undefined) : [];
}

/**
 * The `ai` part of the request, or nothing when no proposal is on screen. Sentiment goes in the part itself: the value the
 * person accepted, or the one they chose instead. A rejected sentiment is left out.
 */
export function aiPartOf(view: CaptureProposalView, decisions: Decisions): ConfirmAiPart | undefined {
  if (!isShown(view) || view.requestId === undefined || view.requestId === null) return undefined;
  const decided = view.values.flatMap((shown) => (decisions[shown.valueId] === undefined ? [] : [{ shown, decision: decisions[shown.valueId] }]));
  const sentiment = decided.find(({ shown, decision }) => shown.field === "sentiment" && decision.state !== "rejected");
  const proposedSentiment = sentiment === undefined ? undefined : (sentiment.shown.value as Schemas["SentimentValue"]).sentiment;
  const chosen = sentiment?.decision.edit ?? proposedSentiment;
  // A draft the person completed is sent as the commitment they made of it; the hub makes it after the interaction is saved.
  const commitments = decided.flatMap(({ shown, decision }) => (
    decision.state === "rejected" || decision.commitment === undefined ? []
      : [{ valueId: shown.valueId, title: decision.commitment.title, madeBy: decision.commitment.madeBy, owner: decision.commitment.owner,
        dueDate: decision.commitment.dueDate, status: decision.commitment.status }]));
  return {
    requestId: view.requestId,
    outcomes: decided.map(({ shown, decision }) => ({ valueId: shown.valueId, valueState: decision.state })),
    ...(commitments.length === 0 ? {} : { commitments }),
    ...(chosen === undefined ? {} : { sentiment: chosen as Schemas["SentimentValue"]["sentiment"] }),
  };
}
