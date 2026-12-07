// How the top bar's search box opens the command palette (F-051 FR-036): the palette keeps its own state and listens
// for this event, as it listens for Ctrl+K, so the header needs no hold on it.
export const OPEN_PALETTE_EVENT = "srih:open-palette";

export function openCommandPalette(): void {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}
