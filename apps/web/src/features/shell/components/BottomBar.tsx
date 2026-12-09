// The phone-width bar (F-010 FR-023, FR-009): Home, More, and a place each for Capture, Ask and Search. A place whose
// feature the user does not have is empty and hidden from screen readers. More opens the menu panel.
// The stylesheet shows this bar below 768 px in place of the left navigation.
import { useSyncExternalStore, type MouseEvent, type Ref } from "react";
import { InAppLink } from "../../../shared/components/InAppLink";
import { currentPath, navigate, subscribeToPath } from "../../../shared/shell/routing";
import { useOptionalAskPane } from "../../ask/AskPaneProvider";
import { AskButton } from "../../ask/components/AskButton";
import { CAPTURE_INBOX_PATH } from "../../capture/capture-paths";
import { useCaptureSignIn } from "../../capture/capture-sign-in";

const RESERVED_PLACES = ["capture", "ask", "search"] as const;

interface BottomBarProps {
  onOpenMore: () => void;
  /** So the More panel can give focus back to More when it closes. */
  moreRef?: Ref<HTMLButtonElement>;
}

export function BottomBar({ onOpenMore, moreRef }: BottomBarProps) {
  const ask = useOptionalAskPane();
  const usesCapture = useCaptureSignIn() !== undefined;
  // Home is the only page this bar links to, so it is the only item that can be the current one (F-052 FR-005).
  const onHome = useSyncExternalStore(subscribeToPath, currentPath) === "/";
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    navigate("/");
  }

  /** What stands in a reserved place: the feature's own control once the user has it, or an empty space. */
  function placeFor(name: typeof RESERVED_PLACES[number]) {
    // F-018: the way into the capture inbox, for capture users.
    if (name === "capture" && usesCapture) return <InAppLink key={name} path={CAPTURE_INBOX_PATH}>Capture</InAppLink>;
    // F-028: the Ask button once the pane exists.
    if (name === "ask" && ask) return <AskButton key={name} testId="bottom-bar-ask" />;
    return <span key={name} className="bottom-bar-place" data-testid={`bottom-bar-place-${name}`} aria-hidden="true" />;
  }

  return (
    <nav aria-label="Quick" className="bottom-bar" data-testid="bottom-bar">
      <a href="/" data-testid="bottom-bar-home" aria-current={onHome ? "page" : undefined} onClick={goHome}>Home</a>
      {RESERVED_PLACES.map(placeFor)}
      <button ref={moreRef} type="button" data-testid="bottom-bar-more" aria-haspopup="dialog" onClick={onOpenMore}>More</button>
    </nav>
  );
}
