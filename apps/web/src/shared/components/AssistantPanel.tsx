// The assistant column's look (F-050 FR-060, UI-28; NFR-AI-06): suggested questions as chips, each answer as a card with the AI
// label and at least one source link, and next actions as chips that open a draft for a person to review. The panel takes
// everything by props and makes no call of its own; F-022 and F-028 fill it. It never sends or saves: a next action only calls
// `openDraft`. An answer with no source is not shown, because an answer nobody can check is not worth a card.
import { ASSISTANT_EMPTY, ASSISTANT_UNAVAILABLE } from "../design-messages";
import { AiLabel } from "./AiLabel";
import { SourceLink } from "./SourceLink";
import "./primitives.css";

export interface AssistantAnswer {
  question: string;
  text: string;
  sources: ReadonlyArray<{ path: string; name: string }>;
}

export interface NextAction {
  label: string;
  /** Opens a draft for review. It must not send or save. */
  openDraft: () => void;
}

interface AssistantPanelProps {
  state: "empty" | "ready" | "unavailable";
  questions?: readonly string[];
  answers?: readonly AssistantAnswer[];
  nextActions?: readonly NextAction[];
  onAsk?: (question: string) => void;
}

export function AssistantPanel({ state, questions = [], answers = [], nextActions = [], onAsk }: AssistantPanelProps) {
  if (state === "unavailable") {
    return <section className="assistant-panel" aria-label="Assistant"><p>{ASSISTANT_UNAVAILABLE}</p></section>;
  }
  return (
    <section className="assistant-panel" aria-label="Assistant">
      {state === "empty" && <p>{ASSISTANT_EMPTY}</p>}
      {questions.length > 0 && (
        <div className="assistant-chips">
          {questions.map((question) => <button key={question} type="button" className="chip" onClick={() => onAsk?.(question)}>{question}</button>)}
        </div>
      )}
      {answers.filter((answer) => answer.sources.length > 0).map((answer) => (
        <article key={answer.question} className="assistant-answer" data-testid="assistant-answer">
          <h4>{answer.question}</h4>
          <p><AiLabel isConfirmed={false}>{answer.text}</AiLabel></p>
          <p className="assistant-sources">
            {answer.sources.map((source) => <SourceLink key={source.path} path={source.path} sourceName={source.name} />)}
          </p>
        </article>
      ))}
      {nextActions.length > 0 && (
        <div className="assistant-chips">
          {nextActions.map((action) => <button key={action.label} type="button" className="chip" onClick={action.openDraft}>{action.label}</button>)}
        </div>
      )}
    </section>
  );
}
