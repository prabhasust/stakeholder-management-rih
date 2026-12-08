// The phone-width bar (F-010 FR-023, FR-009): Home and More only. More opens the menu panel. The places for Capture, Ask
// and Search are kept for the features that add them; they are empty and hidden from screen readers until then.
// The stylesheet shows this bar below 768 px in place of the left navigation.
import { useSyncExternalStore, type MouseEvent, type Ref } from "react";
import { currentPath, navigate, subscribeToPath } from "../../../shared/shell/routing";
import { useOptionalAskPane } from "../../ask/AskPaneProvider";
import { AskButton } from "../../ask/components/AskButton";

const RESERVED_PLACES = ["capture", "ask", "search"] as const;

interface BottomBarProps {
  onOpenMore: () => void;
  /** So the More panel can give focus back to More when it closes. */
  moreRef?: Ref<HTMLButtonElement>;
}

export function BottomBar({ onOpenMore, moreRef }: BottomBarProps) {
  const ask = useOptionalAskPane();
  // Home is the only page this bar links to, so it is the only item that can be the current one (F-052 FR-005).
  const onHome = useSyncExternalStore(subscribeToPath, currentPath) === "/";
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    navigate("/");
  }

  return (
    <nav aria-label="Quick" className="bottom-bar" data-testid="bottom-bar">
      <a href="/" data-testid="bottom-bar-home" aria-current={onHome ? "page" : undefined} onClick={goHome}>Home</a>
      {RESERVED_PLACES.map((name) => (
        // F-028: the `ask` place holds the Ask button once the pane exists; with no pane it stays reserved and empty.
        name === "ask" && ask
          ? <AskButton key={name} testId="bottom-bar-ask" />
          : <span key={name} className="bottom-bar-place" data-testid={`bottom-bar-place-${name}`} aria-hidden="true" />
      ))}
      <button ref={moreRef} type="button" data-testid="bottom-bar-more" aria-haspopup="dialog" onClick={onOpenMore}>More</button>
    </nav>
  );
}
