// The question box and the Ask button (F-028 FR-002, FR-009; ask-pane-ui.md §2 and §4). The pane checks the question
// itself (empty, over 2,000 characters, a second one while one is in flight) and shows the fixed message beside the
// box without sending anything; the backend checks it again.
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { messageText, type MessageId } from "../ask-messages";

interface AskFormProps {
  working: boolean;
  inputMessage?: MessageId;
  /** Asks the question; true when it was sent, and the box is then emptied. */
  onAsk: (question: string) => Promise<boolean>;
  onEdit: () => void;
}

export function AskForm({ working, inputMessage, onAsk, onEdit }: AskFormProps) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (await onAsk(text)) setText("");
  }
  // Enter adds a new line; Ctrl+Enter or Cmd+Enter asks (ask-pane-ui.md §4).
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form className="theme-card ask-form" onSubmit={submit}>
      <label htmlFor="ask-question">Your question</label>
      <textarea
        id="ask-question" ref={box} data-testid="ask-question" value={text} rows={4}
        aria-describedby={inputMessage ? "ask-question-error" : undefined} aria-invalid={inputMessage ? true : undefined}
        onChange={(event) => { setText(event.target.value); if (inputMessage) onEdit(); }} onKeyDown={onKeyDown}
      />
      {inputMessage && (
        <p id="ask-question-error" className="ask-input-message" data-testid="ask-input-message" data-message-id={inputMessage}>
          {messageText(inputMessage)}
        </p>
      )}
      {/* The pane's one amber action. Not `PrimaryButton`: that is a plain button and counts the page's own action. */}
      <button type="submit" className="button-primary" data-testid="ask-submit" disabled={working}>Ask</button>
    </form>
  );
}
