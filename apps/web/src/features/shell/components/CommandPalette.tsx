// The command palette (F-010 FR-029, R-16): Ctrl+K opens a quick jump to the pages the user's roles allow, the same set
// as the navigation (FS-ACC-01). A combobox filters the list by page name; the arrow keys move the active option, Enter
// opens it. It is a native modal dialog, so Escape closes it and focus goes back to where it was (NFR-UX-05).
// It finds pages only: no record search, which is F-031's.
import { useCallback, useState, type KeyboardEvent } from "react";
import { NAVIGATION_CATALOGUE, type NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import { navigate } from "../../../shared/shell/routing";
import { useCommandPaletteShortcut } from "../hooks/useCommandPaletteShortcut";
import { useModalDialog } from "../hooks/useModalDialog";

const LIST_ID = "command-palette-list";
const NAME = "Go to a page";

export function CommandPalette({ allowedKeys }: { allowedKeys: readonly NavigationItemKey[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const openPalette = useCallback(() => {
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);
  const closePalette = useCallback(() => setOpen(false), []);
  useCommandPaletteShortcut(openPalette);
  const { dialogRef, handleClose } = useModalDialog(open, closePalette);

  const wanted = query.trim().toLowerCase();
  const options = NAVIGATION_CATALOGUE.filter(
    (item) => allowedKeys.includes(item.itemKey) && item.title.toLowerCase().includes(wanted),
  );
  const activeIndex = Math.min(active, Math.max(options.length - 1, 0));

  function choose(path: string) {
    navigate(path);
    dialogRef.current?.close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(activeIndex + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (event.key === "Enter" && options[activeIndex]) {
      event.preventDefault();
      choose(options[activeIndex].path);
    }
  }

  const optionId = (itemKey: string) => `command-palette-option-${itemKey}`;
  return (
    <dialog ref={dialogRef} aria-label={NAME} className="command-palette" data-testid="command-palette" onClose={handleClose}>
      {open && (
        <>
          <input
            type="text"
            role="combobox"
            aria-label={NAME}
            aria-expanded="true"
            aria-controls={LIST_ID}
            aria-autocomplete="list"
            aria-activedescendant={options[activeIndex] ? optionId(options[activeIndex].itemKey) : undefined}
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <ul role="listbox" id={LIST_ID} aria-label={NAME}>
            {options.map((item, index) => (
              <li
                key={item.itemKey}
                id={optionId(item.itemKey)}
                role="option"
                aria-selected={index === activeIndex}
                data-testid="command-palette-option"
                onClick={() => choose(item.path)}
              >
                {item.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </dialog>
  );
}
