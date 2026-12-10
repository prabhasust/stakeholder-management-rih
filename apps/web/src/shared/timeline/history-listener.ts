// Lets the page around a timeline know what its unfiltered history holds, so a fact the page states (a person's "Last
// contact") comes from the read the timeline already makes, not from a second one. Only what the door returned to this
// user reaches the page.
import { createContext } from "react";
import type { TimelineEntryView, TimelineSubject } from "./timeline-client";

export interface ShownHistory {
  recordId: TimelineSubject["recordId"];
  /** The entries loaded so far with no filter chosen, in the order shown. */
  entries: readonly TimelineEntryView[];
  /** True while older pages have not been loaded. */
  hasMore: boolean;
}

export const HistoryListener = createContext<((history: ShownHistory) => void) | undefined>(undefined);
