// The list's search box (F-013 FR-012, FR-038). The keyword is checked here before any call: 1 to 100 characters, or
// "Enter 1 to 100 characters." linked to the box, and nothing is sent. The keyword goes to the backend in a request
// body, never in the address (FR-015).
import { useId, useState, type FormEvent } from "react";
import { SecondaryButton } from "../components/SecondaryButton";

export const KEYWORD_LIMIT_MESSAGE = "Enter 1 to 100 characters.";
const MOST_KEYWORD_CHARACTERS = 100;

interface ListSearchProps {
  /** What is searched, for the box's label: "Search issues". */
  label: string;
  /** The keyword in use, if any. */
  keyword?: string;
  onSearch: (keyword: string) => void;
  onClear: () => void;
}

/** The keyword as it will be sent, or undefined when it breaks the 1 to 100 character rule. */
export function usableKeyword(typed: string): string | undefined {
  const keyword = typed.trim();
  return keyword.length >= 1 && keyword.length <= MOST_KEYWORD_CHARACTERS ? keyword : undefined;
}

export function ListSearch({ label, keyword, onSearch, onClear }: ListSearchProps) {
  const [typed, setTyped] = useState(keyword ?? "");
  const [showLimit, setShowLimit] = useState(false);
  const inputId = useId();
  const messageId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const usable = usableKeyword(typed);
    setShowLimit(usable === undefined);
    if (usable !== undefined) onSearch(usable);
  }

  function clear() {
    setTyped("");
    setShowLimit(false);
    onClear();
  }

  return (
    <form role="search" onSubmit={submit} noValidate data-testid="list-search" style={{ display: "flex", gap: "var(--space-1)", alignItems: "flex-end", flexWrap: "wrap" }}>
      <div>
        <label htmlFor={inputId} style={{ display: "block" }}>{label}</label>
        <input
          id={inputId}
          type="search"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-invalid={showLimit}
          aria-describedby={showLimit ? messageId : undefined}
        />
        {showLimit && <p id={messageId} data-testid="keyword-limit" style={{ margin: 0 }}>{KEYWORD_LIMIT_MESSAGE}</p>}
      </div>
      <button type="submit">Search</button>
      {keyword !== undefined && <SecondaryButton label="Clear search" onClick={clear} />}
    </form>
  );
}
