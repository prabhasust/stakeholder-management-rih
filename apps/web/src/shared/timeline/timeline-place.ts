// The actions a timeline offers to start a new entry (F-016 contracts/timeline-building-block.md TB-02, FR-025): "Log
// an interaction" from F-016, and others from later features. A feature registers its action here; the block offers
// it only when the user's access allows `create` on the action's record class, the same rule as F-013's quick create.
// The list only guides the user: the door that creates the record decides again on the server.
import { useSyncExternalStore } from "react";
import type { KindClass } from "../records/quick-create-registry";
import type { TimelineSubject } from "./timeline-client";

export interface TimelineQuickAction {
  /** Names the action, for example "log-an-interaction". A second action with the same key replaces the first. */
  key: string;
  label: string;
  /** The record class the action creates; the user needs `create` on it. */
  kindClass: KindClass;
  /** Starts the entry. It is told whose timeline it was asked from, so the new entry can begin linked to that subject. */
  run: (subject: TimelineSubject) => void;
}

let actions: readonly TimelineQuickAction[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Adds one action. Returns the way to take it away again. */
export function registerTimelineQuickAction(action: TimelineQuickAction): () => void {
  actions = [...actions.filter((registered) => registered.key !== action.key), action];
  notify();
  return () => {
    actions = actions.filter((registered) => registered !== action);
    notify();
  };
}

/** The registered actions, read again whenever one is added or taken away. */
export function useTimelineQuickActions(): readonly TimelineQuickAction[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => actions,
    () => actions,
  );
}
