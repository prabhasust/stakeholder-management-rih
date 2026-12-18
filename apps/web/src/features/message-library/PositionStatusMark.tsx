// A position's status as the viewer sees it, in an icon and a word together (F-022 FR-014, FR-025, NFR-UX-04). The words are the
// contract's `viewerStatus`; Retired and Discarded are said in words with an icon, never by colour alone.
import { StatusPill } from "../../shared/components/StatusPill";
import type { StatusTone } from "../../shared/components/status-tones";
import type { ViewerStatus } from "./library-types";

const STATUS: Record<ViewerStatus, { tone: StatusTone; word: string }> = {
  draft: { tone: "cooling", word: "Draft" },
  "in-review": { tone: "steady", word: "In review" },
  approved: { tone: "good", word: "Approved" },
  retired: { tone: "steady", word: "Retired" },
  discarded: { tone: "risk", word: "Discarded" },
};

export function PositionStatusMark({ status }: { status: ViewerStatus }) {
  return (
    <span data-testid="position-status">
      <StatusPill tone={STATUS[status].tone} word={STATUS[status].word} />
    </span>
  );
}
