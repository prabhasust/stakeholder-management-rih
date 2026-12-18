// The register's toolbar (F-023 FR-017, UI-02; design-system.md 9): the title search, the choice filters, the owner
// filter with F-014's owner picker, and the active filters as removable chips.
import { useEffect, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { FilterChips } from "../../shared/theme-components/FilterChips";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { SearchField } from "../../shared/theme-components/SearchField";
import { Toolbar } from "../../shared/theme-components/Toolbar";
import { OwnerPicker } from "../register/OwnerPicker";
import type { RiskSettingsView } from "./risk-client";
import { filterChoicesOf, type RegisterViewState } from "./risk-register-view";

/** Typing pauses this long before the search is made, so each letter is not a request. */
const SEARCH_PAUSE_MILLISECONDS = 300;

function TitleSearch({ keyword, onSearch }: { keyword: string | undefined; onSearch: (keyword: string | undefined) => void }) {
  const [typed, setTyped] = useState(keyword ?? "");
  useEffect(() => {
    // The list door takes a keyword of two letters or more.
    const asked = typed.trim().length >= 2 ? typed.trim() : undefined;
    if (asked === keyword) return undefined;
    const timer = setTimeout(() => onSearch(asked), SEARCH_PAUSE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [typed, keyword, onSearch]);
  return <SearchField label="Search risk titles" value={typed} onChange={setTyped} />;
}

export function RiskFilterBar({ state, settings }: { state: RegisterViewState; settings: RiskSettingsView | undefined }) {
  const { view, setFilters, setKeyword, clearAll } = state;
  const [picking, setPicking] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  // Changing it empties the search box when every filter is cleared.
  const [searchReset, setSearchReset] = useState(0);
  const choices = filterChoicesOf(settings);
  const { likelihood, consequence, owner } = view.filter;

  const chips = [
    ...choices.flatMap((choice) => {
      const option = choice.options.find((each) => each.value === view.filter[choice.name]);
      return option === undefined ? [] : [{ key: choice.name, label: `${choice.label}: ${option.label}` }];
    }),
    ...(owner === undefined ? [] : [{ key: "owner", label: `Owner: ${ownerName || "chosen person"}` }]),
    ...(likelihood === undefined ? [] : [{ key: "cell", label: `Likelihood ${likelihood}, consequence ${consequence}` }]),
  ];

  return (
    <>
      {/* In the register's controls panel: the title search has the first line, the choices and the owner the next. */}
      <div className="risk-toolbar">
        <Toolbar>
          <TitleSearch key={searchReset} keyword={view.keyword} onSearch={setKeyword} />
          {choices.map((choice) => (
            <FilterSelect key={choice.name} label={choice.label} value={view.filter[choice.name]} options={choice.options}
              onChange={(value) => setFilters({ [choice.name]: value })} />
          ))}
          <SecondaryButton label="Filter by owner" onClick={() => setPicking(true)} />
        </Toolbar>
      </div>
      <FilterChips
        chips={chips}
        onRemove={(key) => setFilters(key === "cell" ? { likelihood: undefined, consequence: undefined } : { [key]: undefined })}
        onClear={() => { setSearchReset((count) => count + 1); clearAll(); }}
      />
      {picking && (
        <OwnerPicker
          title="Show the risks of one owner"
          confirmLabel="Apply"
          onClose={() => setPicking(false)}
          onName={setOwnerName}
          onChoose={async (hubUser) => {
            setFilters({ owner: hubUser });
            setPicking(false);
          }}
        />
      )}
    </>
  );
}
