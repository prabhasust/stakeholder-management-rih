// The filter strip of the timeline (F-016 contracts/timeline-building-block.md TB-02, TB-W6). This is the shell only:
// it says in words which filters are on and offers "Clear all filters". The controls that choose the filters, and the
// choices they offer, are added with the filter task (T027). Shown only while a filter is on.
import { SecondaryButton } from "../components/SecondaryButton";

interface TimelineFiltersProps {
  /** The active filters in words, for example "Showing meetings with Regulator, from 1 Jun 2026 to 30 Nov 2026". */
  summary?: string;
  onClearAll?: () => void;
}

export function TimelineFilters({ summary, onClearAll }: TimelineFiltersProps) {
  if (summary === undefined) return null;
  return (
    <div data-testid="timeline-filters">
      <p>{summary}</p>
      {onClearAll && <SecondaryButton label="Clear all filters" onClick={onClearAll} />}
    </div>
  );
}
