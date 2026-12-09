// Keeps the Ask pane above the bottom bar on a narrow screen (F-028 FR-028, NFR-UX-06; ask-pane-ui.md §3). The bottom bar
// is sticky, so on a short page it sits partway up the screen, not at the bottom; a fixed gap under the pane would then
// cover it. Here the pane's bottom edge follows the bar's top edge. Wider than 767 px there is no bottom bar and the
// style sheet decides. Nothing is read from or written to anything but this one element's style.
import { useEffect, type RefObject } from "react";

const NARROW = "(max-width: 767px)";
const BOTTOM_BAR = "[data-testid='bottom-bar']";

export function useAboveBottomBar(isOpen: boolean, region: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const pane = region.current;
    if (!isOpen || !pane) return undefined;

    function place() {
      const bar = document.querySelector<HTMLElement>(BOTTOM_BAR);
      const gap = bar && window.matchMedia(NARROW).matches ? window.innerHeight - bar.getBoundingClientRect().top : undefined;
      (pane as HTMLElement).style.bottom = gap === undefined ? "" : `${Math.max(0, gap)}px`;
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [isOpen, region]);
}
