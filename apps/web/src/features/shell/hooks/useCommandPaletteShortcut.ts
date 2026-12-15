// Ctrl+K opens the command palette on any page where the shell shows (F-010 FR-029; contracts/shell-ui.md section 3).
// The browser's own Ctrl+K (a search box in some browsers) is prevented, so the key does one thing here.
// The top bar's search box opens it the same way (F-051 FR-036).
import { useEffect } from "react";
import { OPEN_PALETTE_EVENT } from "../../../shared/shell/open-palette";

export function useCommandPaletteShortcut(onOpen: () => void): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!event.ctrlKey || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      onOpen();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, [onOpen]);
}
