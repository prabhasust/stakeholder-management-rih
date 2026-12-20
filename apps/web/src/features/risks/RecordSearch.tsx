// Finding the record to link in a risk dialog (F-023 UI-02): a keyword, a search, then one choice from what the user
// may open. The search door decides what is listed.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import "../register/register.css";
import "./risks.css";

export interface FoundRecord {
  id: string;
  name: string;
  /** For a person: which side of roles fits. */
  personType?: "external" | "internal";
}

interface RecordSearchProps {
  /** The words on the field, for example "Search people". */
  label: string;
  search: (keyword: string) => Promise<FoundRecord[]>;
  chosen: FoundRecord | undefined;
  onChoose: (record: FoundRecord | undefined) => void;
  /** True when the search sits in a row of filter pickers: it then lines up with them (risks.css .risk-field-inline). */
  inline?: boolean;
}

/** The search doors refuse a shorter keyword. */
const SHORTEST_KEYWORD = 2;

export function RecordSearch({ label, search, chosen, onChoose, inline = false }: RecordSearchProps) {
  const fieldId = useId();
  const [keyword, setKeyword] = useState("");
  const [found, setFound] = useState<FoundRecord[] | "failed" | undefined>(undefined);

  async function run() {
    if (keyword.trim().length < SHORTEST_KEYWORD) return;
    onChoose(undefined);
    try {
      setFound(await search(keyword.trim()));
    } catch {
      setFound("failed");
    }
  }

  return (
    <div className={inline ? "risk-field risk-field-inline" : "risk-field"}>
      <label htmlFor={fieldId}>{label}</label>
      <div className="risk-search">
        <input id={fieldId} type="search" value={keyword} maxLength={100} onChange={(event) => setKeyword(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void run();
          }} />
        <SecondaryButton label="Search" onClick={() => { void run(); }} />
      </div>
      {found === "failed" && <p role="alert">The hub could not search. Try again.</p>}
      {Array.isArray(found) && found.length === 0 && <p role="status">Nothing matches. Try other words.</p>}
      {Array.isArray(found) && found.length > 0 && (
        <ul role="listbox" aria-label="Matches" className="register-listbox">
          {found.map((record) => {
            const selected = chosen?.id === record.id;
            return (
              <li key={record.id} role="option" aria-selected={selected} tabIndex={0}
                className={selected ? "register-option register-option-selected" : "register-option"}
                onClick={() => onChoose(record)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  onChoose(record);
                }}>
                {record.name}
                {/* Said in words, not by colour alone. */}
                {selected && <span> (chosen)</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
