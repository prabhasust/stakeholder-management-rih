// A name link that opens the hover preview card (F-050 FR-016, FR-027; UI-30; threat T-06). It is a real link first: a plain
// click follows it. The card opens after the pointer rests 400 ms on the link, or at once when the link takes keyboard focus,
// and asks the loader for the card view once per opening. It stays open while the pointer is on it, closes on Escape with focus
// left on the link, sits below the link or above it when there is no room, and on a touch screen with no hover it does not
// open at all, so a tap just follows the link.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { RecordsProblem } from "../records/records-client";
import { navigate } from "../shell/routing";
import { PreviewBody, previewName, type PreviewState } from "./PreviewCard";
import { usePreviewLoader } from "./preview-context";
import "./primitives.css";

/** How long the pointer rests on the link before the card opens (FR-027). */
const REST_MILLISECONDS = 400;
/** How long the card waits after the pointer leaves, so moving from the link onto the card does not close it. */
const LEAVE_MILLISECONDS = 150;
/** The gap, in pixels, the card keeps from the screen's edge. */
const SCREEN_MARGIN = 8;

interface PreviewLinkProps {
  path: string;
  previewOf: { kind: "person" | "organisation"; id: string };
  accessibleName?: string;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}

/** True on a screen that has no hover (a phone or tablet): the card does not open there. */
function hasNoHover(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
}

export function PreviewLink({ path, previewOf, accessibleName, style, className, children }: PreviewLinkProps) {
  const loader = usePreviewLoader();
  const cardId = useId();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<PreviewState>({ status: "loading" });
  const [placement, setPlacement] = useState<"below" | "above">("below");
  const [align, setAlign] = useState<"start" | "end">("start");
  // How far, in pixels, the card slides sideways to stay inside the screen.
  const [shift, setShift] = useState(0);
  const anchor = useRef<HTMLSpanElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const restTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // True once this opening has asked for the card, so a second hover in the same opening asks nothing more (T-06).
  const asked = useRef(false);
  // Counts openings, so a reply that arrives after the card closed is dropped.
  const opening = useRef(0);

  const clearTimers = useCallback(() => {
    clearTimeout(restTimer.current);
    clearTimeout(leaveTimer.current);
  }, []);

  const close = useCallback(() => {
    clearTimers();
    asked.current = false;
    opening.current += 1;
    setOpen(false);
  }, [clearTimers]);

  const show = useCallback(() => {
    if (loader === undefined || hasNoHover()) return;
    clearTimeout(leaveTimer.current);
    setOpen(true);
    if (asked.current) return;
    asked.current = true;
    const thisOpening = opening.current;
    setState({ status: "loading" });
    loader(previewOf.kind, previewOf.id).then(
      (data) => { if (opening.current === thisOpening) setState({ status: "ready", data }); },
      (problem: unknown) => { if (opening.current === thisOpening) setState({ status: "failed", kind: problem instanceof RecordsProblem ? problem.kind : "unavailable" }); },
    );
  }, [loader, previewOf.kind, previewOf.id]);

  const closeSoon = useCallback(() => {
    clearTimeout(restTimer.current);
    clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(close, LEAVE_MILLISECONDS);
  }, [close]);

  // Nothing is left running when the link goes away.
  useEffect(() => clearTimers, [clearTimers]);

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
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, state.status, place]);

  // The card is placed again when its own size changes (its content arrived). A window resize closes it instead: it was placed
  // for a width the screen no longer has, and it opens again, placed afresh, on the next hover.
  useEffect(() => {
    if (!open || card.current === null) return;
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(place) : undefined;
    observer?.observe(card.current);
    window.addEventListener("resize", close);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", close);
    };
  }, [open, place, close]);

  // While the card is open, Escape closes it wherever focus is: the pointer may be resting on the link with focus elsewhere.
  // It is heard first and not passed on, so it does not also close a dialog the link sits in. Focus goes back to the link
  // only when it was inside the card or on the link, never pulled from somewhere else.
  useEffect(() => {
    if (!open) return;
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      const focused = document.activeElement;
      close();
      if (focused !== null && (card.current?.contains(focused) === true || focused === link.current)) link.current?.focus();
    }
    document.addEventListener("keydown", onEscape, true);
    return () => document.removeEventListener("keydown", onEscape, true);
  }, [open, close]);

  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    close();
    navigate(path);
  }

  return (
    <span className="preview-anchor" ref={anchor}>
      <a
        ref={link}
        href={path}
        aria-label={accessibleName}
        aria-describedby={open ? cardId : undefined}
        style={style}
        className={className}
        onClick={onClick}
        onMouseEnter={() => { clearTimeout(leaveTimer.current); if (!open && !hasNoHover()) restTimer.current = setTimeout(show, REST_MILLISECONDS); }}
        onMouseLeave={closeSoon}
        onFocus={show}
        onBlur={(event) => { if (!card.current?.contains(event.relatedTarget)) closeSoon(); }}
      >
        {children}
      </a>
      {open && (
        <div
          ref={card}
          id={cardId}
          role="dialog"
          aria-label={previewName(state)}
          data-placement={placement}
          data-align={align}
          className="preview-card"
          data-testid="preview-card"
          style={{ "--size-preview-shift": `${shift}px` } as CSSProperties}
          onMouseEnter={() => clearTimeout(leaveTimer.current)}
          onMouseLeave={closeSoon}
        >
          <PreviewBody state={state} />
        </div>
      )}
    </span>
  );
}
