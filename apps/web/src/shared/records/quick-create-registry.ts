// The header's quick create (+) (F-013 FR-021; contracts/building-blocks-ui.md "Registries"): each feature registers its
// create actions; the header lists only those the user's `GET /api/v1/me/access` actions allow `create` on, and is not
// shown at all when there are none. The list guides the user only: each create door decides again on the server.
import { useSyncExternalStore } from "react";

/** The record-kind classes of F-006's MyAccess `actions`. */
export type KindClass = "business" | "report" | "configuration" | "technical";

export interface QuickCreateEntry {
  label: string;
  kindClass: KindClass;
  run: () => void;
}

let entries: readonly QuickCreateEntry[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Adds one create action. Returns the way to take it away again. */
export function registerQuickCreate(entry: QuickCreateEntry): () => void {
  entries = [...entries, entry];
  notify();
  return () => {
    entries = entries.filter((candidate) => candidate !== entry);
    notify();
  };
}

/** The registered create actions, for the header. */
export function useQuickCreateEntries(): readonly QuickCreateEntry[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => entries,
    () => entries,
  );
}

/** The registered entries the user may use: those whose class holds `create` in the user's actions. */
export function allowedQuickCreates<Entry extends { kindClass: KindClass }>(
  registered: readonly Entry[],
  actions: Partial<Record<KindClass, readonly string[]>>,
): Entry[] {
  return registered.filter((entry) => actions[entry.kindClass]?.includes("create") === true);
}
