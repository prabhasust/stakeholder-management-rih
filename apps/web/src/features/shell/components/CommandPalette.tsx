// The command palette (F-010 FR-029, R-16): Ctrl+K opens a quick jump to the pages the user's roles allow, the same set
// as the navigation (FS-ACC-01). A combobox filters the list by page name; the arrow keys move the active option, Enter
// opens it. It is a native modal dialog, so Escape closes it and focus goes back to where it was (NFR-UX-05).
// It finds pages only: no record search, which is F-031's. F-013 adds the entries a record page registers
// (shared/records/palette-hook.ts): "Go to record" and that record's allowed actions, after the pages.
import { useCallback, useState, type KeyboardEvent } from "react";
import { NAVIGATION_CATALOGUE, type NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import { usePaletteEntries } from "../../../shared/records/palette-hook";
import { navigate } from "../../../shared/shell/routing";
import { useCommandPaletteShortcut } from "../hooks/useCommandPaletteShortcut";
import { useModalDialog } from "../../../shared/components/useModalDialog";

const LIST_ID = "command-palette-list";
const NAME = "Go to a page";

/** One choice in the palette: a page, or an entry the record page on screen registered. */
interface PaletteOption {
  key: string;
  label: string;
  run: () => void;
}

/** @param openAtStart true when the palette was asked for before its code had arrived, so it arrives open (F-018) */
export function CommandPalette({ allowedKeys, openAtStart = false }: { allowedKeys: readonly NavigationItemKey[]; openAtStart?: boolean }) {
  const [open, setOpen] = useState(openAtStart);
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
  // The pages the roles allow, then what the page on screen registered (F-013 FR-044): "Go to record" and its actions.
  const recordEntries = usePaletteEntries();
  const options: PaletteOption[] = [
    ...NAVIGATION_CATALOGUE.filter((item) => allowedKeys.includes(item.itemKey))
      .map((item) => ({ key: item.itemKey, label: item.title, run: () => navigate(item.path) })),
    ...recordEntries.map((entry) => ({ key: `record-${entry.id}`, label: entry.label, run: entry.run })),
  ].filter((option) => option.label.toLowerCase().includes(wanted));
  const activeIndex = Math.min(active, Math.max(options.length - 1, 0));

  function choose(option: PaletteOption) {
    option.run();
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
      choose(options[activeIndex]);
    }
  }

  const optionId = (key: string) => `command-palette-option-${key}`;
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
            aria-activedescendant={options[activeIndex] ? optionId(options[activeIndex].key) : undefined}
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <ul role="listbox" id={LIST_ID} aria-label={NAME}>
            {options.map((option, index) => (
              <li
                key={option.key}
                id={optionId(option.key)}
                role="option"
                aria-selected={index === activeIndex}
                data-testid="command-palette-option"
                onClick={() => choose(option)}
              >
                {option.label}
              </li>
            ))}
          </ul>
        </>
      )}
    </dialog>
  );
}
