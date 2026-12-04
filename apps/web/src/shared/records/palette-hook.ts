// What a record page adds to F-010's command palette (F-013 FR-044; contracts/building-blocks-ui.md "Registries"):
// "Go to record" and the record's allowed actions. A page registers its entries while it is shown and they go when it
// closes. Each entry runs the same function as its button, so the palette and the button send the same request.
import { useEffect, useSyncExternalStore } from "react";

export interface PaletteEntry {
  id: string;
  /** The words shown in the palette: "Go to record: Grid connection delays". */
  label: string;
  run: () => void;
}

let entries: readonly PaletteEntry[] = [];
const listeners = new Set<() => void>();

function setEntries(next: readonly PaletteEntry[]): void {
  entries = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The entries registered now, for the palette. */
export function usePaletteEntries(): readonly PaletteEntry[] {
  return useSyncExternalStore(subscribe, () => entries, () => entries);
}

/**
 * Registers a page's palette entries while the page is shown. `key` must change when the entries change (the record and
 * its allowed actions), so the palette never offers an action for a record that is no longer on screen.
 */
export function useRegisterPaletteEntries(key: string, pageEntries: readonly PaletteEntry[]): void {
  useEffect(() => {
    setEntries(pageEntries);
    return () => setEntries([]);
    // `key` stands for the entries; the array itself is new on every render.
  }, [key]);
}
