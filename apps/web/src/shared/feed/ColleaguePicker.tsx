// F-035 T061 (FR-015, FR-016, NFR-002; contracts/activity-screens-ui.md UI-06, UI-07 M-09, M-11): the colleague picker. A combobox: the
// person types part of a name, a listbox offers the colleagues whose name holds it, and each choice becomes a removable chip.
// There is no free-text box: what is typed only searches the list, it is never sent as a name or a message. At most 10 are chosen;
// the 11th is refused with M-09. Up and Down move through the options, Enter chooses the active one, and Escape is left to the
// dialog that holds the picker (focus then returns to "Mention a colleague"). It makes no request of its own: the page gives it a
// `search` function, so the picker is shared by any feature that needs to choose colleagues.
import { useEffect, useId, useRef, useState } from "react";
import { RemovableChip } from "../theme-components/RemovableChip";
import "../components/primitives.css";
import "./feed.css";

export interface Colleague { id: string; displayName: string }

/** The least characters the backend searches for, and the most colleagues one mention takes. */
export const LEAST_SEARCH_CHARACTERS = 2;
export const MOST_COLLEAGUES = 10;

interface ColleaguePickerProps {
  /** The names holding the typed text. A rejection shows `searchFailed`. */
  search: (text: string) => Promise<readonly Colleague[]>;
  chosen: readonly Colleague[];
  onChange: (chosen: readonly Colleague[]) => void;
  /** The words of M-09, M-11 and a failed search, given by the feature so this part holds no product words. */
  words: { label: string; tooMany: string; noMatch: string; searchFailed: string };
}

export function ColleaguePicker({ search, chosen, onChange, words }: ColleaguePickerProps) {
  const inputId = useId();
  const listId = useId();
  const [text, setText] = useState("");
  const [found, setFound] = useState<readonly Colleague[] | undefined>();
  const [failed, setFailed] = useState(false);
  const [tooMany, setTooMany] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Searches after a short pause in typing, and only for enough characters. A slower, older answer is ignored.
  useEffect(() => {
    if (text.trim().length < LEAST_SEARCH_CHARACTERS) { setFound(undefined); setFailed(false); return; }
    let current = true;
    const timer = setTimeout(() => {
      search(text.trim()).then(
        (names) => { if (current) { setFound(names); setFailed(false); setActive(0); } },
        () => { if (current) { setFound(undefined); setFailed(true); } },
      );
    }, 200);
    return () => { current = false; clearTimeout(timer); };
  }, [text, search]);

  const offered = (found ?? []).filter((one) => !chosen.some((already) => already.id === one.id));
  const open = text.trim().length >= LEAST_SEARCH_CHARACTERS && found !== undefined && offered.length > 0;

  function choose(colleague: Colleague) {
    if (chosen.length >= MOST_COLLEAGUES) { setTooMany(true); return; }
    setTooMany(false);
    onChange([...chosen, colleague]);
    setText("");
    setFound(undefined);
    inputRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && open) { event.preventDefault(); setActive((index) => Math.min(index + 1, offered.length - 1)); }
    else if (event.key === "ArrowUp" && open) { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
    // Enter only ever chooses from the list; it never turns the typed text into a name.
    else if (event.key === "Enter") { event.preventDefault(); if (open && offered[active] !== undefined) choose(offered[active]); }
  }

  return (
    <div className="colleague-picker" data-testid="colleague-picker">
      {chosen.length > 0 && (
        <ul className="colleague-chips" aria-label="Chosen colleagues" data-testid="colleague-chips">
          {chosen.map((one) => (
            <li key={one.id}><RemovableChip label={one.displayName} onRemove={() => { setTooMany(false); onChange(chosen.filter((other) => other.id !== one.id)); inputRef.current?.focus(); }} /></li>
          ))}
        </ul>
      )}
      <label htmlFor={inputId} className="visually-hidden">{words.label}</label>
      <input
        ref={inputRef} id={inputId} type="text" role="combobox" className="colleague-search" placeholder={words.label} autoComplete="off"
        aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open ? `${listId}-${active}` : undefined}
        value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown}
      />
      <ul id={listId} role="listbox" aria-label="Colleagues" className="colleague-options" hidden={!open}>
        {offered.map((one, index) => (
          <li key={one.id} id={`${listId}-${index}`} role="option" aria-selected={index === active} className="colleague-option" onMouseDown={(event) => { event.preventDefault(); choose(one); }}>
            {one.displayName}
          </li>
        ))}
      </ul>
      {found !== undefined && offered.length === 0 && text.trim().length >= LEAST_SEARCH_CHARACTERS && <p data-testid="colleague-no-match">{words.noMatch}</p>}
      {failed && <p role="alert" data-testid="colleague-search-failed">{words.searchFailed}</p>}
      {tooMany && <p role="alert" data-testid="colleague-too-many">{words.tooMany}</p>}
    </div>
  );
}
