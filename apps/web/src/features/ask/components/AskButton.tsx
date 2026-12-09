// The Ask button (F-028 FR-001, FR-017; ask-pane-ui.md §1): one component for the header, the Teams bar and the bottom
// bar, so the pane is the same everywhere. It opens the pane, or closes it when it is open, and says which with
// `aria-expanded`. It is in the first page load, so it is kept small (F-010 NFR-PERF-02).
import { Icon } from "../../../shared/components/Icon";
import { useOptionalAskPane } from "../AskPaneProvider";

/** `testId` is `header-ask`, `teams-bar-ask` or `bottom-bar-ask`. Shows nothing where there is no pane. */
export function AskButton({ testId }: { testId: "header-ask" | "teams-bar-ask" | "bottom-bar-ask" }) {
  const pane = useOptionalAskPane();
  if (!pane) return null;
  const { isOpen, openPane, closePane } = pane;
  return (
    <button
      type="button" className="button-secondary" data-testid={testId} aria-expanded={isOpen} aria-controls="ask-pane"
      // The button names itself as the opener: a click does not always move focus to a button (Safari), so
      // `document.activeElement` could not be trusted to bring focus back on close.
      onClick={(event) => (isOpen ? closePane() : openPane(event.currentTarget))}
    >
      <Icon name="ai" />Ask
    </button>
  );
}
