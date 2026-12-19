// The top bar's controls that later features add (F-051 FR-036; ADR-F051-01): "Ask" and the capture inbox count. With
// nothing registered nothing shows. A control reads its own data through its own feature's door; when that is refused
// its `render` gives null, so the bar never hints at what the user may not see.
import { useSyncExternalStore, type ReactNode } from "react";

export type HeaderPlace = "ask" | "capture-inbox" | "notifications";

export interface HeaderControl {
  place: HeaderPlace;
  render: () => ReactNode;
}

let controls: readonly HeaderControl[] = [];
const listeners = new Set<() => void>();

function set(next: readonly HeaderControl[]): void {
  controls = next;
  for (const listener of listeners) listener();
}

/** Adds one control. Returns the way to take it away again. */
export function registerHeaderControl(control: HeaderControl): () => void {
  set([...controls, control]);
  return () => set(controls.filter((candidate) => candidate !== control));
}

/** The registered controls, for the top bar. */
export function useHeaderControls(): readonly HeaderControl[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => controls,
    () => controls,
  );
}
