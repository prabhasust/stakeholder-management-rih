// Choosing a row of the stakeholder list to see it in the detail panel (design-system.md 9). A click selects; from the
// keyboard the list is one Tab stop, Up and Down move between rows, Enter selects and Escape closes the panel. A click
// or Enter on a link inside the row still follows the link, so the record page is never harder to reach than before.
import { useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent } from "react";

export interface RowSelection {
  selectedId: string | undefined;
  onSelect: (id: string, byKeyboard: boolean) => void;
  onClose: () => void;
}

export type RowProps = HTMLAttributes<HTMLElement> & { "data-selected"?: true };

/**
 * The attributes of each row or card. A list with no selection (an organisation's people) gets none.
 * @param ids the record ids in the order they are shown
 */
export function useRowSelection(ids: readonly string[], selection: RowSelection | undefined): (id: string) => RowProps {
  const [focusedId, setFocusedId] = useState<string>();

  if (selection === undefined) return () => ({});
  const { selectedId, onSelect, onClose } = selection;
  // Only one row takes Tab: the one last focused, else the selected one, else the first.
  const tabStop = [focusedId, selectedId].find((id) => id !== undefined && ids.includes(id)) ?? ids[0];

  function onKeyDown(event: KeyboardEvent<HTMLElement>, id: string) {
    if (event.key === "Escape") return onClose();
    // Keys pressed on a link inside the row belong to the link.
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter") return onSelect(id, true);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const row = event.currentTarget;
    const next = event.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
    (next as HTMLElement | null)?.focus();
  }

  return (id) => ({
    tabIndex: id === tabStop ? 0 : -1,
    "data-selected": id === selectedId ? true : undefined,
    // Only the row's own focus moves the Tab stop; tabbing through the links must not move it from under the user.
    onFocus: (event) => { if (event.target === event.currentTarget) setFocusedId(id); },
    onClick: (event: MouseEvent<HTMLElement>) => {
      if ((event.target as Element).closest("a, button") === null) onSelect(id, false);
    },
    onKeyDown: (event) => onKeyDown(event, id),
  });
}
