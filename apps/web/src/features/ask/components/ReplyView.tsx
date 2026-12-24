// One reply in the pane (F-028 FR-004 to FR-007; ask-pane-ui.md §2 and §7). Either an answer, which is its text, the AI
// label and its sources; or one fixed message with no label, no source and no answer text. The answer text is one
// string child: nothing in it is parsed, so markup or a link in it shows as plain text (FR-005, OWASP LLM05).
import { AiLabel } from "../../../shared/components/AiLabel";
import { messageText } from "../ask-messages";
import type { PaneReply } from "../pane-reply";
import { SourcesList } from "./SourcesList";

export function ReplyView({ reply }: { reply: PaneReply }) {
  if (reply.kind === "message") {
    return (
      <p className="ask-message" data-testid="ask-message" data-message-id={reply.messageId}>
        {messageText(reply.messageId, reply.retryAfterSeconds)}
      </p>
    );
  }
  return (
    <div data-testid="ask-reply">
      <p className="ask-answer-text" data-testid="ask-answer-text">{reply.text}</p>
      <div className="ask-ai-mark"><AiLabel isConfirmed={false} tagTestId="ask-ai-label">{null}</AiLabel></div>
      <SourcesList sources={reply.sources} />
    </div>
  );
}
