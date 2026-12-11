// The AI's sentiment for the interaction, with the reminder beside it (F-020 T058; FR-022, BRU-14; UI contract AIC-06). It is the
// ordinary value row, with its "AI suggested" mark and its Accept, Edit and Reject, plus a note that sentiment about people must be
// professional and factual. This row exists only for a holder of the column profile: the hub sends sentiment to nobody else, so
// a screen for any other user never reaches this file (AIC-07, no empty place for it).
import { Callout } from "../../../shared/theme-components/Callout";
import { AI_WORDS } from "./ai-capture-messages";
import { ValueDecision, type ValueDecisionProps } from "./ValueDecision";

export function SentimentField(props: ValueDecisionProps) {
  return (
    <>
      <ValueDecision {...props} />
      <Callout tone="info">{AI_WORDS.sentimentReminder}</Callout>
    </>
  );
}
