// The user's waiting items (F-018 FR-013; UI contract section 5): a listbox. One item is in the Tab order; the arrow
// keys move between items and Enter or a click opens one.
import { useRef, type KeyboardEvent } from "react";
import type { IconName } from "../../shared/components/icon-name";
import { formatDate } from "../../shared/format/date-time";
import { ListRow } from "../../shared/theme-components/ListRow";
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

  return (
    <ul ref={list} role="listbox" aria-label={INBOX_WORDS.listName} className="select-list" onKeyDown={onKeyDown}>
      {items.map((item) => (
        <li
          key={item.id} role="option" aria-selected={item.id === selectedId} tabIndex={item.id === tabStop ? 0 : -1}
          className="select-list-item" onClick={() => onOpen(item.id)}
        >
          <ListRow
            icon={SOURCE_KINDS[item.sourceType].icon} title={item.title}
            secondary={(
              <>
                {SOURCE_KINDS[item.sourceType].word} · {formatDate(item.date)}
                {item.marks.map((mark) => <span key={mark} className="kind-chip">{MARK_WORDS[mark]}</span>)}
              </>
            )}
          />
        </li>
      ))}
    </ul>
  );
}
