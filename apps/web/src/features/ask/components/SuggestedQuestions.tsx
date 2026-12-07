// The suggested questions (F-028 FR-002; ask-pane-ui.md §2). Choosing one asks it exactly as if it had been typed.
// Shown only when the backend gave some; none is not an error, the person can still ask.
export function SuggestedQuestions({ questions, onChoose }: { questions: readonly string[]; onChoose: (question: string) => void }) {
  if (questions.length === 0) return null;
  return (
    <ul className="ask-suggestions theme-card" aria-label="Suggested questions">
      {questions.map((question) => (
        <li key={question}>
          <button type="button" data-testid="ask-suggestion" onClick={() => onChoose(question)}>{question}</button>
        </li>
      ))}
    </ul>
  );
}
