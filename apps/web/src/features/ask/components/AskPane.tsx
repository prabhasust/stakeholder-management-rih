// The Ask pane (F-028 FR-001, FR-002, FR-004 to FR-009; ask-pane-ui.md §2). A complementary region beside or over the
// page, not a dialog: the page underneath keeps working. It holds four kinds of control only: the suggestions, the
// question box, Ask and Close. Nothing in it saves, sends, copies or changes anything (FR-007).
//
// Closing clears it: the exchanges go and any question in flight is cancelled (DEC-F028-05).
import { useRef } from "react";
import { Icon } from "../../../shared/components/Icon";
import { useAskPane } from "../useAskPane";
import { ASSISTANT_PRESENTATION } from "../assistant-presentation";
import { messageText } from "../ask-messages";
import { useAboveBottomBar } from "../hooks/useAboveBottomBar";
import { useAskSession, type AskSession } from "../hooks/useAskSession";
import { useReturnFocus } from "../hooks/useReturnFocus";
// The shared card, ghost button and primary button, so the pane is drawn like every other screen (F-051 FR-056).
import "../../../shared/components/primitives.css";
import "../../../shared/theme-components/theme-components.css";
import "../ask-pane.css";
import { AskForm } from "./AskForm";
import { ReplyView } from "./ReplyView";
import { SuggestedQuestions } from "./SuggestedQuestions";

/** The words the live region says: that the assistant is working, that an answer is ready, or the message itself. */
function statusText(working: boolean, last: AskSession["exchanges"][number] | undefined): string {
  if (working) return "Working on your question";
  if (!last?.reply) return "";
  return last.reply.kind === "answer" ? "Answer ready" : messageText(last.reply.messageId, last.reply.retryAfterSeconds);
}

// Also the default export, so the shell can load this file with `lazy` directly.
export default AskPane;

export function AskPane() {
  const { isOpen, opener, closePane } = useAskPane();
  const pane = useAskSession();
  const region = useRef<HTMLElement>(null);

  // Opening moves focus into the question box; closing gives it back to the control that opened the pane.
  useReturnFocus(isOpen, region, opener);
  useAboveBottomBar(isOpen, region);

  if (!isOpen) return null;
  const last = pane.exchanges[pane.exchanges.length - 1];
  return (
    <aside
      id="ask-pane" ref={region} className="ask-pane" data-testid="ask-pane" aria-labelledby="ask-pane-heading"
      onKeyDown={(event) => { if (event.key === "Escape") closePane(); }}
    >
      <div className="ask-pane-header">
        <h2 id="ask-pane-heading"><Icon name={ASSISTANT_PRESENTATION.icon} />{ASSISTANT_PRESENTATION.name}</h2>
        <button type="button" className="button-ghost" data-testid="ask-close" onClick={closePane}>Close Ask</button>
      </div>
      <SuggestedQuestions questions={pane.suggestions} onChoose={(question) => { void pane.ask(question); }} />
      <AskForm working={pane.working} inputMessage={pane.inputMessage} onAsk={pane.ask} onEdit={pane.clearInputMessage} />
      <p role="status" aria-live="polite" className="ask-visually-hidden" data-testid="ask-status">{statusText(pane.working, last)}</p>
      {pane.working && <p className="theme-card ask-working" data-testid="ask-working">Working on your question…</p>}
      <ol className="ask-exchanges" aria-label="Questions and replies">
        {pane.exchanges.map((exchange) => (
          <li key={exchange.id} className="theme-card" data-testid="ask-exchange">
            <p data-testid="ask-exchange-question">{exchange.question}</p>
            {exchange.reply && <ReplyView reply={exchange.reply} />}
          </li>
        ))}
      </ol>
    </aside>
  );
}
