// The Ask button (F-028 FR-001, FR-017; ask-pane-ui.md §1): one component for the header, the Teams bar and the bottom
// bar, so the pane is the same everywhere. It opens the pane, or closes it when it is open, and says which with
// `aria-expanded`.
import { useRef } from "react";
import { Icon } from "../../../shared/components/Icon";
import { useAskPane } from "../AskPaneProvider";

/** `testId` is `header-ask`, `teams-bar-ask` or `bottom-bar-ask`. */
export function AskButton({ testId }: { testId: "header-ask" | "teams-bar-ask" | "bottom-bar-ask" }) {
  const { isOpen, openPane, closePane } = useAskPane();
  const button = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={button} type="button" data-testid={testId} aria-expanded={isOpen} aria-controls="ask-pane"
      onClick={() => (isOpen ? closePane() : openPane(button.current))}
    >
      <Icon name="ai" />Ask
    </button>
  );
}
