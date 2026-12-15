// "Selected interaction", beside the history (design-system.md 12.1 and 12.5; F-016 FR-002): the chosen entry's date and
// title, and its participants and roles. It shows only what the entry already holds, so choosing one asks the hub for
// nothing. The design's cards for linked records come with the features that hold those records.
import { forwardRef } from "react";
import { InAppLink } from "../components/InAppLink";
import { formatDate, formatTime } from "../format/date-time";
import "../theme-components/theme-components.css";
import { displayOfKind } from "./entry-kind-display";
import { ParticipantsTable } from "./ParticipantsTable";
import type { TimelineEntryView } from "./timeline-client";
import "./timeline.css";

interface SelectedItemPanelProps {
  entry: TimelineEntryView;
  /** Takes the keyboard back to the chosen entry, for a narrow screen where the panel is below the history. */
  onBack: () => void;
}

export const SelectedItemPanel = forwardRef<HTMLElement, SelectedItemPanelProps>(function SelectedItemPanel({ entry, onBack }, ref) {
  const kindWord = displayOfKind(entry.kind).kindWord.toLowerCase();
  return (
    <section ref={ref} tabIndex={-1} data-testid="selected-item" aria-label={`Selected ${kindWord}`} className="theme-card timeline-selected">
      <h3 className="timeline-title">{`Selected ${kindWord}`}</h3>
      <p className="timeline-note">
        {formatDate(entry.date)}
        {entry.hasTime && `, ${formatTime(entry.date)}`}
        {entry.type !== undefined && ` · ${entry.type.name}`}
      </p>
      <p className="timeline-selected-subject">{entry.subject}</p>
      {entry.people.length > 0 && <ParticipantsTable people={entry.people} />}
      <p><InAppLink path={entry.path}>{`Open ${kindWord}`}</InAppLink></p>
      <button type="button" className="button-ghost timeline-back" onClick={onBack}>Back to the history</button>
    </section>
  );
});
