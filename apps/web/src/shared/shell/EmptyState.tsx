// What a page shows when it has nothing to show yet (F-010 FR-015, FR-016): one message and one action that says what to
// do next. Shared so every later page says it the same way. The text is shown as text, never as markup.
import type { ReactNode } from "react";

export function EmptyState({ text, action }: { text: string; action: ReactNode }) {
  return (
    <div className="empty-state">
      <p data-testid="empty-state">{text}</p>
      <div data-testid="message-action">{action}</div>
    </div>
  );
}
