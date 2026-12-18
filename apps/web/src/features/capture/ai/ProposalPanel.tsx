// What the AI proposed for the item, inside the card "Review suggested record" (F-020 T039; FR-007, FR-009, FR-032; UI
// contract AIC-01 to AIC-12). Every value carries "AI suggested" with the AI icon, so the signal is never colour alone.
// The summary has a citation that takes the person to the original. A state with no values says why, in words.
// Each value can be accepted, edited or rejected (T045, `ValueDecision`), or all at once with "Accept all suggestions"; nothing
// here is saved until "Confirm and save".
import { AiUnavailableState } from "../../../shared/components/AiUnavailableState";
import { Icon } from "../../../shared/components/Icon";
import type { Choice } from "../../../shared/theme-components/form-fields";
import type { CaptureReviewView, ProposedValue } from "../capture-client";
import { SOURCE_WORDS } from "../capture-messages";
import { AI_WORDS } from "./ai-capture-messages";
import type { Decision, Decisions } from "./decision-types";
import { DraftCommitmentCallout } from "./DraftCommitmentCallout";
import { isShown, wordsOf } from "./proposal-values";
import type { ProposalLoad } from "./useProposal";
import { SentimentField } from "./SentimentField";
import { ValueDecision, type ValueDecisionProps } from "./ValueDecision";

interface ProposalPanelProps {
  proposal: ProposalLoad;
  sourceType: CaptureReviewView["sourceType"];
  /** Takes the person to the original card (the citation of the summary). */
  onShowSource: () => void;
  /** What the person has decided so far, and how to record a decision or accept every value still waiting (FR-010). */
  decisions: Decisions;
  roleChoices: readonly Choice[] | undefined;
  onDecide: (shown: ProposedValue, decision: Decision) => void;
  onAcceptAll: () => void;
}

/** The id of one value's row, so that a screen can move focus to it. */
export const valueElementId = (valueId: string): string => `ai-value-${valueId}`;

/** An ordinary value; a sentiment is the same row with the BRU-14 reminder beside it. */
function ValueRow(props: Omit<ValueDecisionProps, "kind">) {
  const Row = props.shown.field === "sentiment" ? SentimentField : ValueDecision;
  return <Row {...props} kind={AI_WORDS.fields[props.shown.field]} />;
}

export function ProposalPanel({ proposal, sourceType, onShowSource, decisions, roleChoices, onDecide, onAcceptAll }: ProposalPanelProps) {
  // Asking and "preparing" read the same: the review is usable and the line says suggestions are on their way.
  if (proposal.status === "asking" || proposal.view.proposalState === "preparing") {
    return (
      <p role="status" className="capture-note">
        <progress aria-label={AI_WORDS.preparing} />
        {" "}{AI_WORDS.preparing}
      </p>
    );
  }
  const { view } = proposal;
  const unavailable = AI_WORDS.unavailable[view.proposalState];
  if (unavailable !== undefined) return <div role="status"><AiUnavailableState message={unavailable} /></div>;
  if (!isShown(view)) return null;

  const waiting = view.values.filter((shown) => decisions[shown.valueId] === undefined).length;
  return (
    <>
      {/* A line over the values: how many still wait for a decision, and the one action for all of them. */}
      <div className="capture-ai-toolbar">
        <p className="capture-ai-count"><Icon name="ai" />{AI_WORDS.toDecide(waiting, view.values.length)}</p>
        <button type="button" className="capture-ai-action" onClick={onAcceptAll}>{AI_WORDS.acceptAll}</button>
      </div>
      <ul className="capture-ai-values" aria-label={AI_WORDS.panelLabel}>
        {view.values.map((shown) => (
          // The id lets a refused confirm move focus to the first value still waiting.
          <li key={shown.valueId} id={valueElementId(shown.valueId)} data-testid="ai-value" className="capture-ai-value">
            {/* The kind of value, small, over its words; a screen reader hears "Summary:" before them. */}
            <span className="capture-ai-kind">{AI_WORDS.fields[shown.field]}<span className="visually-hidden">: </span></span>
            {shown.field === "deadlines"
              ? <DraftCommitmentCallout shown={shown} words={wordsOf(view, shown)} decision={decisions[shown.valueId]} onDecide={(decision) => onDecide(shown, decision)} />
              : <ValueRow shown={shown} words={wordsOf(view, shown)} decision={decisions[shown.valueId]} roleChoices={roleChoices} onDecide={(decision) => onDecide(shown, decision)} />}
            {shown.field === "summary" && (
              <button type="button" className="capture-ai-link" onClick={onShowSource}>
                {AI_WORDS.sourcePrefix}{SOURCE_WORDS[sourceType]}
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
