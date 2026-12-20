// The open preview card: where it sits and how Escape and a resize close it (F-050 FR-027; UI-30). PreviewLink decides
// when it opens. Loaded when a card is first opened, so it is not part of the first load (F-010's budget).
import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { PreviewBody, type PreviewState } from "./PreviewCard";

/** The gap, in pixels, the card keeps from the screen's edge. */
const SCREEN_MARGIN = 8;

interface PreviewPopoverProps {
  id: string;
  state: PreviewState;
  /** The span holding the link, which the card is placed against. */
  anchor: RefObject<HTMLSpanElement | null>;
  link: RefObject<HTMLAnchorElement | null>;
  card: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

/** The accessible name of the card: the record's name when it is shown to this user, else a plain word. */
function previewName(state: PreviewState): string {
  return state.status === "ready" && state.data.name !== null && !state.data.maskedFields.includes("displayName") ? state.data.name : "Preview";
}

export function PreviewPopover({ id, state, anchor, link, card, onClose, onMouseEnter, onMouseLeave }: PreviewPopoverProps) {
  const [placement, setPlacement] = useState<"below" | "above">("below");
  const [align, setAlign] = useState<"start" | "end">("start");
  // How far, in pixels, the card slides sideways to stay inside the screen.
  const [shift, setShift] = useState(0);

  // Below the link when there is room for the card, else above it, so the card never covers the link. Its left edge is the
  // link's; when the card would run past the right edge of the screen, its right edge is the link's instead, so a narrow
  // screen never scrolls sideways because of a card.
  const place = useCallback(() => {
    if (anchor.current === null || card.current === null) return;
    const anchorBox = anchor.current.getBoundingClientRect();
    const cardHeight = card.current.offsetHeight;
    const roomBelow = window.innerHeight - anchorBox.bottom;
    setPlacement(roomBelow < cardHeight && anchorBox.top >= cardHeight ? "above" : "below");
    const width = card.current.offsetWidth;
    const screenWidth = document.documentElement.clientWidth;
    const alignEnd = anchorBox.left + width > screenWidth;
    setAlign(alignEnd ? "end" : "start");
    // Then slide the card back inside the screen when its aligned edge still leaves it partly off: a narrow screen.
    const left = alignEnd ? anchorBox.right - width : anchorBox.left;
    const inside = Math.max(SCREEN_MARGIN, Math.min(left, screenWidth - width - SCREEN_MARGIN));
    setShift(inside - left);
  }, [anchor, card]);

  useLayoutEffect(() => {
    place();
  }, [state.status, place]);

  // The card is placed again when its own size changes (its content arrived). A window resize closes it instead: it was placed
  // for a width the screen no longer has, and it opens again, placed afresh, on the next hover.
  useEffect(() => {
    if (card.current === null) return;
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(place) : undefined;
    observer?.observe(card.current);
    window.addEventListener("resize", onClose);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", onClose);
    };
  }, [card, place, onClose]);

  // While the card is open, Escape closes it wherever focus is: the pointer may be resting on the link with focus elsewhere.
  // It is heard first and not passed on, so it does not also close a dialog the link sits in. Focus goes back to the link
  // only when it was inside the card or on the link, never pulled from somewhere else.
  useEffect(() => {
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      const focused = document.activeElement;
      onClose();
      if (focused !== null && (card.current?.contains(focused) === true || focused === link.current)) link.current?.focus();
    }
    document.addEventListener("keydown", onEscape, true);
    return () => document.removeEventListener("keydown", onEscape, true);
  }, [card, link, onClose]);

  return (
    <div
      ref={card}
      id={id}
      role="dialog"
      aria-label={previewName(state)}
      data-placement={placement}
      data-align={align}
      className="preview-card"
      data-testid="preview-card"
      style={{ "--size-preview-shift": `${shift}px` } as CSSProperties}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <PreviewBody state={state} />
    </div>
  );
}
