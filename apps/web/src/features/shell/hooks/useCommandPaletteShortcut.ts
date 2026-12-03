// Ctrl+K opens the command palette on any page where the shell shows (F-010 FR-029; contracts/shell-ui.md section 3).
// The browser's own Ctrl+K (a search box in some browsers) is prevented, so the key does one thing here.
import { useEffect } from "react";

export function useCommandPaletteShortcut(onOpen: () => void): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!event.ctrlKey || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      onOpen();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpen]);
}
