// The Ask pane (F-028 FR-001, FR-002, FR-004 to FR-009; ask-pane-ui.md §2). A complementary region beside or over the
// page, not a dialog: the page underneath keeps working. It holds four kinds of control only: the suggestions, the
// question box, Ask and Close. Nothing in it saves, sends, copies or changes anything (FR-007).
//
// Closing clears it: the exchanges go and any question in flight is cancelled (DEC-F028-05).
import { useEffect, useRef } from "react";
import { Icon } from "../../../shared/components/Icon";
import { useAskPane } from "../AskPaneProvider";
import { ASSISTANT_PRESENTATION } from "../assistant-presentation";
import { messageText } from "../ask-messages";
import "../ask-pane.css";
import { AskForm } from "./AskForm";
import { ReplyView } from "./ReplyView";
import { SuggestedQuestions } from "./SuggestedQuestions";

/** The words the live region says: that the assistant is working, that an answer is ready, or the message itself. */
function statusText(working: boolean, last: ReturnType<typeof useAskPane>["exchanges"][number] | undefined): string {
  if (working) return "Working on your question";
  if (!last?.reply) return "";
  return last.reply.kind === "answer" ? "Answer ready" : messageText(last.reply.messageId, last.reply.retryAfterSeconds);
}

export function AskPane() {
  const pane = useAskPane();
  const { isOpen, opener, closePane } = pane;
  const region = useRef<HTMLElement>(null);

  // Opening moves focus into the question box; closing gives it back to the control that opened the pane.
  useEffect(() => {
    if (!isOpen) return undefined;
    region.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    const from = opener.current;
    return () => { from?.focus(); };
  }, [isOpen, opener]);

  if (!isOpen) return null;
  const last = pane.exchanges[pane.exchanges.length - 1];
  return (
    <aside
      id="ask-pane" ref={region} className="ask-pane" data-testid="ask-pane" aria-labelledby="ask-pane-heading"
      onKeyDown={(event) => { if (event.key === "Escape") closePane(); }}
    >
      <div className="ask-pane-header">
        <h2 id="ask-pane-heading"><Icon name={ASSISTANT_PRESENTATION.icon} />{ASSISTANT_PRESENTATION.name}</h2>
        <button type="button" data-testid="ask-close" onClick={closePane}>Close Ask</button>
      </div>
      <SuggestedQuestions questions={pane.suggestions} onChoose={(question) => { void pane.ask(question); }} />
      <AskForm working={pane.working} inputMessage={pane.inputMessage} onAsk={pane.ask} onEdit={pane.clearInputMessage} />
      <p role="status" aria-live="polite" className="ask-visually-hidden" data-testid="ask-status">{statusText(pane.working, last)}</p>
      {pane.working && <p className="ask-working" data-testid="ask-working">Working on your question…</p>}
      <ol className="ask-exchanges" aria-label="Questions and replies">
        {pane.exchanges.map((exchange) => (
          <li key={exchange.id} data-testid="ask-exchange">
            <p data-testid="ask-exchange-question">{exchange.question}</p>
            {exchange.reply && <ReplyView reply={exchange.reply} />}
          </li>
        ))}
      </ol>
    </aside>
  );
}
