// The one privacy skip of the calendar connector, used on every route that returns events (FR-008, Q5, DEC-F017-21).
// Only an event marked `normal` passes. Private, confidential and personal events are skipped, and so is an event
// whose marking is missing or unknown: the skip fails closed. The caller learns only how many were skipped.
//
// A removed delta entry has no event and so no marking; it passes with its reference only (`toEventChange` gives it
// `event: null`), so a caller can still forget an event that is gone.
import { isRemovedEntry, privacyMarkingOf, type GraphEvent, type GraphRemovedEvent } from "./mapping";

export interface SkipOutcome<Entry> {
  kept: Entry[];
  skippedCount: number;
}

/** True when an event may be returned: it is marked `normal`, and nothing else. */
export function mayReturn(event: { sensitivity?: unknown }): boolean {
  return privacyMarkingOf(event) === "none";
}

/** Keeps the entries that may be returned, in their order, and counts the rest. */
export function skipPrivacyMarked<Entry extends GraphEvent | GraphRemovedEvent>(entries: readonly Entry[]): SkipOutcome<Entry> {
  const kept = entries.filter((entry) => isRemovedEntry(entry) || mayReturn(entry));
  return { kept, skippedCount: entries.length - kept.length };
}
