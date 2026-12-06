// The conversation list row (F-050 FR-061): an avatar, the name, a one-line preview and a relative time. The time is a
// <time datetime> element; the exact date ("27 Nov 2026") and Canberra time show on hover and on focus, and are read with the
// row. An unread row has an icon with the word "Unread" for a screen reader. A preview of a hidden field says "Hidden" and
// nothing else. It is its own small row with no dependency on the feed family, which F-051 may reuse (design note in tasks T024).
import { formatDateTime, formatRelative } from "../format/date-time";
import { HIDDEN_WORD, UNREAD_WORD } from "../design-messages";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import "./primitives.css";

export interface ConversationRow {
  id: string;
  name: string;
  preview: string;
  /** An ISO 8601 instant. */
  occurredAt: string;
  unread: boolean;
  /** True when the preview comes from a field the user may not see: it is then shown as "Hidden". */
  previewHidden?: boolean;
}

interface ConversationListProps {
  rows: readonly ConversationRow[];
  /** The time the relative words count from. */
  now: string;
}

export function ConversationList({ rows, now }: ConversationListProps) {
  return (
    <ul className="conversation-list" aria-label="Conversations">
      {rows.map((row) => {
        const exact = formatDateTime(row.occurredAt);
        return (
          <li key={row.id} className="conversation-row" data-testid="conversation-row">
            <Avatar name={row.name} besideName />
            <div className="conversation-main">
              <p className="conversation-name">{row.name}</p>
              <p className="conversation-preview" data-testid="conversation-preview">{row.previewHidden === true ? HIDDEN_WORD : row.preview}</p>
            </div>
            {/* Focusable, so the exact time shows for a keyboard user as well as on hover. */}
            <time className="conversation-time" dateTime={row.occurredAt} title={exact} data-exact={exact} tabIndex={0}>
              {formatRelative(row.occurredAt, now)}
            </time>
            <span className="visually-hidden">{exact}</span>
            {row.unread && (
              <span data-testid="unread-mark" className="unread-mark">
                <Icon name="steady" />
                <span className="visually-hidden">{UNREAD_WORD}</span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
