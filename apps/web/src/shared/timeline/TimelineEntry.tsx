// One entry of the timeline (F-016 contracts/timeline-building-block.md TB-02; FR-002, FR-003, NFR-UX-04).
// It shows the type as an icon and a word, the date, the subject as a link to the record, the status, an overdue
// marker where it applies, the source, the people with one chip per role, and a summary the user opens with a button.
// It shows only what the door returned: no count of people who are not shown, and no placeholder for them (FR-010).
import { useId, useState } from "react";
import { Icon } from "../components/Icon";
import { InAppLink } from "../components/InAppLink";
import { RoleChip } from "../components/RoleChip";
import { StatusChip } from "../components/StatusChip";
import { TruncatedText } from "../components/TruncatedText";
import { formatDate, formatTime } from "../format/date-time";
import { displayOfKind } from "./entry-kind-display";
import type { TimelineEntryView } from "./timeline-client";
import "../components/primitives.css";
import "../theme-components/theme-components.css";
import "./timeline.css";

/** About two lines of text on a narrow column; a longer summary is cut with "…" and shown whole on focus. */
const SUMMARY_CHARACTERS = 200;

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

export function TimelineEntryRow({ entry }: { entry: TimelineEntryView }) {
  const [summaryOpen, setSummaryOpen] = useState(false);
  const summaryId = useId();
  const display = displayOfKind(entry.kind);
  const typeIcon = entry.systemEntry ? display.systemIcon : display.icon;
  const typeWord = entry.type?.name ?? display.kindWord;

  return (
    <li
      data-testid="timeline-entry"
      data-entry-id={entry.id}
      data-kind={entry.kind}
      data-group={entry.group}
      data-system-entry={entry.systemEntry}
      className="timeline-entry"
    >
      <DateBlock date={formatDate(entry.date)} />
      <div className="timeline-body">
      <div data-testid="entry-type" className="timeline-row timeline-type">
        <span aria-hidden="true" className="timeline-node">{typeIcon}</span>
        <span data-testid="entry-type-word">{typeWord}</span>
        {/* A system entry says so in words, so it never relies on its icon or colour alone (NFR-UX-04). */}
        {entry.systemEntry && <span data-testid="entry-system-word">System</span>}
        {entry.hasTime && <span>{formatTime(entry.date)}</span>}
      </div>

      <div className="timeline-row">
        <InAppLink path={entry.path}>{entry.subject}</InAppLink>
        {entry.group === "overdue" && <StatusChip tone="overdue" word={display.overdueWord} />}
        <StatusChip tone={entry.status.tone} word={entry.status.word} />
        {entry.source && (
          <span>
            <Icon name="source" />
            <span>Source: {sourceWord(entry.source.sourceType)}</span>
          </span>
        )}
      </div>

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

      {/* A summary the user may not see arrives as null: then there is no button and no trace of it. */}
      {entry.summary !== null && (
        <div>
          <button type="button" className="button-ghost" aria-expanded={summaryOpen} aria-controls={summaryId} onClick={() => setSummaryOpen(!summaryOpen)}>
            {summaryOpen ? "Hide summary" : "Show summary"}
          </button>
          <p id={summaryId} hidden={!summaryOpen}>
            {summaryOpen && <TruncatedText text={entry.summary} maxCharacters={SUMMARY_CHARACTERS} />}
          </p>
        </div>
      )}
      </div>
    </li>
  );
}
