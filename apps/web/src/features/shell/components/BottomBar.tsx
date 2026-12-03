// The phone-width bar (F-010 FR-023, FR-009): Home and More only. More opens the menu panel. The places for Capture, Ask
// and Search are kept for the features that add them; they are empty and hidden from screen readers until then.
// The stylesheet shows this bar below 768 px in place of the left navigation.
import type { MouseEvent, Ref } from "react";
import { navigate } from "../../../shared/shell/routing";

const RESERVED_PLACES = ["capture", "ask", "search"] as const;

interface BottomBarProps {
  onOpenMore: () => void;
  /** So the More panel can give focus back to More when it closes. */
  moreRef?: Ref<HTMLButtonElement>;
}

export function BottomBar({ onOpenMore, moreRef }: BottomBarProps) {
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    navigate("/");
  }

  return (
    <nav aria-label="Quick" className="bottom-bar" data-testid="bottom-bar">
      <a href="/" data-testid="bottom-bar-home" onClick={goHome}>Home</a>
      {RESERVED_PLACES.map((name) => (
        <span key={name} className="bottom-bar-place" data-testid={`bottom-bar-place-${name}`} aria-hidden="true" />
      ))}
      <button ref={moreRef} type="button" data-testid="bottom-bar-more" aria-haspopup="dialog" onClick={onOpenMore}>More</button>
    </nav>
  );
}
