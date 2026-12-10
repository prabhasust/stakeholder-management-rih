// F-021 T055 (FR-026, FR-030; F-016 contracts/timeline-building-block.md TB-02): how a commitment entry looks on a timeline.
// The kind's icon and word; the entry's own title, due date, people and status pill are drawn by the timeline block from
// the entry's facts (T071 registers this where the commitment screens start).
import type { EntryKindDisplay } from "../../shared/timeline/entry-kind-display";

export const commitmentTimelineDisplay = { icon: "commitments", kindWord: "Commitment" } as const satisfies EntryKindDisplay;
