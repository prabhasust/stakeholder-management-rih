// The words of the interaction feature's screens (F-016 contracts/interaction-screens-ui.md UI-07; FR-006, FR-028,
// NFR-UX-09, NFR-UX-10). No message holds a code, a status number or the word "scope".
//
// The timeline block itself lives in shared code and may not import a feature, so it holds the same four words
// (apps/web/src/shared/timeline/Timeline.tsx). tests/unit/interaction-messages.test.tsx fails if the two drift apart.
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";

/** M-01 to M-04: what a timeline says while loading, when busy, when empty and when its roll-up is partial. */
export const TIMELINE_MESSAGES = {
  loading: "Loading the history…", // M-01
  busy: "The hub is busy right now and can't show this history. Try again in a minute.", // M-02
  empty: "No interactions yet.", // M-03
  emptyAction: "Log one", // M-03
  rollUpIncomplete: "This history covers the first 300 people in this organisation and its units.", // M-04
} as const;

/** The problems M-02 answers: the history could not be got, and trying again in a minute may help. */
const BUSY_KINDS: readonly ProblemKind[] = ["throttled", "unavailable", "no_answer"];

/**
 * What to tell the user when a timeline read fails. A reply the app cannot read as a problem is treated as busy, so
 * nothing is ever shown as loaded and no raw error text reaches the screen.
 */
export function timelineProblemMessage(failure: unknown): string {
  if (!(failure instanceof RecordsProblem) || BUSY_KINDS.includes(failure.kind)) return TIMELINE_MESSAGES.busy;
  return problemMessage(failure.kind, "read").lines.join(" ");
}
