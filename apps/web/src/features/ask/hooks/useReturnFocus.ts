// Focus in and out of the Ask pane (F-028 FR-028, NFR-UX-03; ask-pane-ui.md §4). Opening moves focus into the question
// box so a keyboard or screen-reader user can type at once; closing gives focus back to the control that opened the
// pane, so they are where they were. `opener` is that control, set by the Ask button.
import { useEffect, type MutableRefObject, type RefObject } from "react";

export function useReturnFocus(isOpen: boolean, region: RefObject<HTMLElement | null>, opener: MutableRefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!isOpen) return undefined;
    region.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    const from = opener.current;
    return () => { from?.focus(); };
  }, [isOpen, region, opener]);
}
