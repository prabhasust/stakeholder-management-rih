// The commitments toolbar (F-021 FR-017, FR-018, FR-019; UI-02 S-1, S-2): the title search, the choice filters, the role filter,
// the due-date range, the owner filter with F-014's owner picker, and the active filters as removable chips. On the board the
// status, column and sort have no meaning (the board reads every status and orders its own columns), so they are not offered.
// Owner, 15 Dec 2026: every control sits in one row of the same height, the dates beside the selects, the owner button last.
import { useEffect, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { DateField } from "../../shared/theme-components/form-fields";
import { FilterChips } from "../../shared/theme-components/FilterChips";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { SearchField } from "../../shared/theme-components/SearchField";
import { Toolbar } from "../../shared/theme-components/Toolbar";
import { OwnerPicker } from "../register/OwnerPicker";
import { useRegisterClient } from "../register/register-session";
import { DUE_CHOICES, MADE_BY_CHOICES, modeOf, SORT_CHOICES, STATUS_CHOICES, type ListViewControls } from "./commitment-list-view";
import { dueDateWords } from "./commitment-display";
import "./commitments.css";

/** Typing pauses this long before the search is made, so each letter is not a request. */
const SEARCH_PAUSE_MILLISECONDS = 300;
const COLUMN_WORDS: Record<string, string> = { open: "Open", "in-progress": "In progress", overdue: "Overdue", done: "Done" };

function TitleSearch({ keyword, onSearch }: { keyword: string | undefined; onSearch: (keyword: string | undefined) => void }) {
  const [typed, setTyped] = useState(keyword ?? "");
  useEffect(() => {
    // The door takes a keyword of two letters or more.
    const asked = typed.trim().length >= 2 ? typed.trim() : undefined;
    if (asked === keyword) return undefined;
    const timer = setTimeout(() => onSearch(asked), SEARCH_PAUSE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [typed, keyword, onSearch]);
  return <SearchField label="Search commitment titles" value={typed} onChange={setTyped} />;
}

/** The roles the filter offers, read once from the hub's role list; an old role stays offered, as it is still on old links. */
function useRoleChoices(): Array<{ value: string; label: string }> {
  const client = useRegisterClient();
  const [roles, setRoles] = useState<Array<{ value: string; label: string }>>([]);
  useEffect(() => {
    let current = true;
    client.listReferenceValues("role", { pageSize: 100 })
      .then((page) => { if (current) setRoles(page.values.map((value) => ({ value: value.id, label: value.active ? value.name : `${value.name} (no longer in use)` }))); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [client]);
  return roles;
}

export function CommitmentFilterBar({ state }: { state: ListViewControls }) {
  const { view, setFilters, setKeyword, clearAll } = state;
  const board = modeOf(view) === "board";
  const roles = useRoleChoices();
  const [picking, setPicking] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  // Changing it empties the search box when every filter is cleared.
  const [searchReset, setSearchReset] = useState(0);
  const { owner, dueFrom, dueTo, column } = view.filter;
  const reversed = dueFrom !== undefined && dueTo !== undefined && dueTo < dueFrom;

  const choices = [
    ...(board ? [] : [{ name: "status", label: "Status", options: STATUS_CHOICES }]),
    { name: "dueState", label: "Due", options: DUE_CHOICES },
    { name: "madeBy", label: "Made by", options: MADE_BY_CHOICES },
    { name: "role", label: "Role", options: roles },
    ...(board ? [] : [{ name: "sort", label: "Sort by", options: SORT_CHOICES }]),
  ];

  const chips = [
    ...choices.flatMap((choice) => {
      const option = choice.options.find((each) => each.value === view.filter[choice.name]);
      return option === undefined ? [] : [{ key: choice.name, label: `${choice.label}: ${option.label}` }];
    }),
    ...(owner === undefined ? [] : [{ key: "owner", label: `Owner: ${ownerName || "chosen person"}` }]),
    ...(dueFrom === undefined ? [] : [{ key: "dueFrom", label: `Due from ${dueDateWords(dueFrom)}` }]),
    ...(dueTo === undefined ? [] : [{ key: "dueTo", label: `Due by ${dueDateWords(dueTo)}` }]),
    ...(column === undefined ? [] : [{ key: "column", label: `Column: ${COLUMN_WORDS[column] ?? column}` }]),
  ];

  return (
    <>
      <div className="commitment-toolbar">
        <Toolbar>
          <TitleSearch key={searchReset} keyword={view.keyword} onSearch={setKeyword} />
          {choices.map((choice) => (
            <FilterSelect key={choice.name} label={choice.label} value={view.filter[choice.name]} options={choice.options}
              onChange={(value) => setFilters({ [choice.name]: value })} />
          ))}
          <DateField label="Due from" value={dueFrom ?? ""} onChange={(value) => setFilters({ dueFrom: value || undefined })} />
          <DateField label="Due by" value={dueTo ?? ""} onChange={(value) => setFilters({ dueTo: value || undefined })}
            error={reversed ? "Choose a day on or after the day it is due from." : undefined} />
          <SecondaryButton label="Filter by owner" onClick={() => setPicking(true)} />
        </Toolbar>
      </div>
      <FilterChips
        chips={chips}
        onRemove={(key) => setFilters({ [key]: undefined })}
        onClear={() => { setSearchReset((count) => count + 1); clearAll(); }}
      />
      {picking && (
        <OwnerPicker
          title="Show the commitments of one owner"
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
