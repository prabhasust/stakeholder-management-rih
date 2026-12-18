// The user's waiting items (F-018 FR-013; UI contract section 5): a listbox. One item is in the Tab order; the arrow
// keys move between items and Enter or a click opens one. Each item is two short lines, as on Home (owner, 15 Dec
// 2026): its title, then the kind of source, how long ago it came and any marks.
import { useRef, type KeyboardEvent } from "react";
import type { IconName } from "../../shared/components/icon-name";
import { Icon } from "../../shared/components/Icon";
import { formatDate, formatRelative } from "../../shared/format/date-time";
import type { CaptureItemSummary } from "./capture-client";
import { INBOX_WORDS, MARK_WORDS } from "./capture-messages";

export const SOURCE_KINDS: Record<CaptureItemSummary["sourceType"], { word: string; icon: IconName }> = {
  email: { word: "Email", icon: "email" },
  "calendar-event": { word: "Meeting", icon: "calendar" },
  note: { word: "Notes", icon: "briefings" },
  "onenote-page": { word: "OneNote page", icon: "briefings" },
};

interface CaptureItemListProps {
  items: readonly CaptureItemSummary[];
  selectedId: string | undefined;
  onOpen: (id: string) => void;
}

export function CaptureItemList({ items, selectedId, onOpen }: CaptureItemListProps) {
  const list = useRef<HTMLUListElement>(null);
  // The one item Tab reaches: the selected one, or the first.
  const tabStop = items.some((item) => item.id === selectedId) ? selectedId : items[0]?.id;

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const options = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const at = options.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      options[at + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(items[at].id);
    }
  }

  const now = new Date().toISOString();
  return (
    <ul ref={list} role="listbox" aria-label={INBOX_WORDS.listName} className="select-list capture-items" onKeyDown={onKeyDown}>
      {items.map((item) => {
        const kind = SOURCE_KINDS[item.sourceType];
        return (
          <li
            key={item.id} role="option" aria-selected={item.id === selectedId} tabIndex={item.id === tabStop ? 0 : -1}
            className="select-list-item capture-item" onClick={() => onOpen(item.id)}
          >
            <span className="capture-item-tile" aria-hidden="true"><Icon name={kind.icon} /></span>
            <span className="capture-item-text">
              <span className="capture-item-title">{item.title}</span>
              <span className="capture-item-meta">
                {/* The date in full on hover; "6 days ago" on screen, as on Home. */}
                <span>{kind.word}</span>
                <span aria-hidden="true">·</span>
                <span title={formatDate(item.date)}>{formatRelative(item.date, now)}</span>
                {item.marks.map((mark) => <span key={mark} className="kind-chip">{MARK_WORDS[mark]}</span>)}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
