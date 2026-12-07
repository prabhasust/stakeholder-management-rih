// One entry of the timeline (F-016 contracts/timeline-building-block.md TB-02; design-system.md 12.1; FR-002, FR-003,
// NFR-UX-04). It shows the date as a block, the type's icon as the node on the line, then the subject as a link to the
// record with its status, the type in words, at most two lines of summary, the people with one chip per role, and a
// footer: "Details", which shows the entry beside the history, and whatever its kind adds (such as "Open source").
// It shows only what the door returned: no count of people who are not shown, and no placeholder for them (FR-010).
import type { MouseEvent } from "react";
import { Icon } from "../components/Icon";
import { InAppLink } from "../components/InAppLink";
import { RoleChip } from "../components/RoleChip";
import { StatusChip } from "../components/StatusChip";
import { formatDate, formatTime } from "../format/date-time";
import { displayOfKind } from "./entry-kind-display";
import type { TimelineEntryView } from "./timeline-client";
import "../components/primitives.css";
import "../theme-components/theme-components.css";
import "./timeline.css";

/** The day, month and year as a block beside the entry (design-system.md 12.1); a screen reader gets the date in one. */
function DateBlock({ date }: { date: string }) {
  const [day, month, year] = date.split(" ");
  return (
    <div className="timeline-date">
      <span aria-hidden="true" className="timeline-date-day">{day}</span>
      <span aria-hidden="true">{month}</span>
      <span aria-hidden="true">{year}</span>
      <span className="visually-hidden">{date}</span>
    </div>
  );
}

/** "calendar-event" as "calendar event". */
function sourceWord(sourceType: string): string {
  return sourceType.replace(/-/g, " ");
}

interface TimelineEntryRowProps {
  entry: TimelineEntryView;
  isSelected: boolean;
  onSelect: () => void;
}

export function TimelineEntryRow({ entry, isSelected, onSelect }: TimelineEntryRowProps) {
  const display = displayOfKind(entry.kind);
  const kindIcon = entry.type === undefined ? display.icon : display.iconOfType(entry.type.code);
  const typeIcon = entry.systemEntry ? display.systemIcon : kindIcon;
  const typeWord = entry.type?.name ?? display.kindWord;

  // A click anywhere on the entry chooses it too; a click on a link or a button does only what that control says.
  const onClick = (event: MouseEvent<HTMLLIElement>) => {
    if ((event.target as HTMLElement).closest("a, button, [role='region']") === null) onSelect();
  };

  return (
    // The keyboard chooses with "Details" below, so the click on the whole entry adds nothing only a pointer can do.
    <li
      data-testid="timeline-entry"
      data-entry-id={entry.id}
      data-kind={entry.kind}
      data-group={entry.group}
      data-system-entry={entry.systemEntry}
      data-selected={isSelected}
      className="timeline-entry"
      onClick={onClick}
    >
      <DateBlock date={formatDate(entry.date)} />
      <div className="timeline-body">
        <span className="timeline-node"><Icon name={typeIcon} /></span>
        <div className="timeline-row">
          <span className="timeline-subject"><InAppLink path={entry.path}>{entry.subject}</InAppLink></span>
          {entry.group === "overdue" && <StatusChip tone="overdue" word={display.overdueWord} />}
          <StatusChip tone={entry.status.tone} word={entry.status.word} />
        </div>

        <div data-testid="entry-type" className="timeline-row timeline-type">
          <span data-testid="entry-type-word">{typeWord}</span>
          {/* A system entry says so in words, so it never relies on its icon or colour alone (NFR-UX-04). */}
          {entry.systemEntry && <span data-testid="entry-system-word">System</span>}
          {entry.hasTime && <span>{formatTime(entry.date)}</span>}
          {entry.source && (
            <span>
              <Icon name="source" />
              <span>Source: {sourceWord(entry.source.sourceType)}</span>
            </span>
          )}
        </div>

        {/* A summary the user may not see arrives as null: then there is no trace of it. */}
        {entry.summary !== null && <p data-testid="entry-summary" className="timeline-summary">{entry.summary}</p>}

        {entry.people.length > 0 && (
          <ul className="timeline-people">
            {entry.people.map((person) => (
              <li key={person.id} className="timeline-row">
                <span>{person.displayName}</span>
                {person.organisationName !== null && <span>{person.organisationName}</span>}
                {person.roles.map((role) => (
                  <RoleChip key={role.id} roleName={role.name} />
                ))}
              </li>
            ))}
          </ul>
        )}

        <div className="timeline-row timeline-footer">
          <button
            type="button" className="button-ghost" data-testid="entry-details"
            aria-label={`Details of ${entry.subject}`} aria-pressed={isSelected} onClick={onSelect}
          >
            Details
          </button>
          {display.footer?.(entry)}
        </div>
      </div>
    </li>
  );
}
