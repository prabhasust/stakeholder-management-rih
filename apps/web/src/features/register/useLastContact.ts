// A person's "Last contact" (F-014 FR-001): the date of their latest confirmed interaction. It is taken from the history
// the page already reads, so it asks the hub for nothing more and counts only interactions this user may open.
import { useCallback, useState } from "react";
import { formatDate } from "../../shared/format/date-time";
import type { ShownHistory } from "../../shared/timeline/history-listener";

/**
 * The words for the history loaded so far: the date; "None yet" when the whole history holds no confirmed interaction;
 * or nothing while older pages, not yet loaded, could still hold one. Drafts and meetings still to come are not contact.
 */
export function lastContactWords({ entries, hasMore }: Pick<ShownHistory, "entries" | "hasMore">): string {
  // The history group is newest first, so the first match is the latest.
  const latest = entries.find((entry) =>
    entry.kind === "interaction" && entry.group === "history" && !entry.systemEntry && entry.status.word === "Confirmed");
  if (latest !== undefined) return formatDate(latest.date);
  return hasMore ? "" : "None yet";
}

/** The words for one person, and what to give the timeline so it can tell. Empty until the history has been read. */
export function useLastContact(personId: string): { words: string; listener: (history: ShownHistory) => void } {
  const [shown, setShown] = useState<ShownHistory>();
  const listener = useCallback((history: ShownHistory) => setShown(history), []);
  // Another person's history is never shown as this one's.
  const words = shown?.recordId === personId ? lastContactWords(shown) : "";
  return { words, listener };
}
