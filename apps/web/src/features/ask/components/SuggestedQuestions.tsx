// The suggested questions (F-028 FR-002; ask-pane-ui.md §2), in one of Home's panels (design-system.md 12.7). Choosing one
// asks it exactly as if it had been typed. Shown only when the backend gave some; none is not an error, the person can
// still ask.
import { BandPanel } from "../../../shared/theme-components/BandPanel";

export function SuggestedQuestions({ questions, onChoose }: { questions: readonly string[]; onChoose: (question: string) => void }) {
  if (questions.length === 0) return null;
  return (
    <BandPanel area="Ask" title="Suggested questions" icon="list">
      <ul className="band-panel-body ask-suggestions" aria-label="Suggested questions">
        {questions.map((question) => (
          <li key={question}>
            <button type="button" data-testid="ask-suggestion" onClick={() => onChoose(question)}>{question}</button>
          </li>
        ))}
      </ul>
    </BandPanel>
  );
}
