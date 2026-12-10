// F-026 T043 (FR-005, FR-006, FR-013, NFR-UX-05; contracts/accountability-screens-ui.md UI-03): the filter bar.
// Owner, stakeholder, role and status pickers, then the applied filters in words, one removable chip each. Every choice
// offered comes from the backend: the owner choices of what the user may see, the stakeholder search door, and the
// role list (retired roles said so). A filter the backend dropped is not named: the bar says only that one was left out.
import { useId, useRef, useState } from "react";
import { Callout } from "../../shared/theme-components/Callout";
import { FilterChips } from "../../shared/theme-components/FilterChips";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { Toolbar } from "../../shared/theme-components/Toolbar";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";
import type { AccountabilityListPage, OwnerChoices } from "./accountability-client";
import { droppedFilterWords, STATUS_FILTER_WORDS } from "./accountability-messages";
import type { AccountabilityAddress, StatusFilter } from "./accountability-paths";
import "../../shared/theme-components/theme-components.css";

/** A stakeholder the search found: a person or an organisation the user may open. */
export interface FoundStakeholder {
  id: string;
  name: string;
  kind: "person" | "organisation";
}

interface FilterBarProps {
  address: AccountabilityAddress;
  applied: AccountabilityListPage["appliedFilters"];
  droppedFilters: number;
  owners: OwnerChoices["owners"];
  roles: ReadonlyArray<{ value: string; label: string }>;
  searchStakeholders: (keyword: string) => Promise<FoundStakeholder[]>;
  onChange: (address: AccountabilityAddress) => void;
}

const STATUS_VALUES = Object.keys(STATUS_FILTER_WORDS) as StatusFilter[];

/** The status picker. Its first choice is the default, "All open items", so it is not the shared picker's "Any". */
function StatusSelect({ value, onChange }: { value: StatusFilter; onChange: (value: StatusFilter) => void }) {
  const selectId = useId();
  return (
    <div className="filter-select">
      <label htmlFor={selectId}>Status</label>
      <select id={selectId} value={value} onChange={(event) => onChange(event.target.value as StatusFilter)}>
        {STATUS_VALUES.map((status) => <option key={status} value={status}>{STATUS_FILTER_WORDS[status]}</option>)}
      </select>
    </div>
  );
}

/** The address with one filter taken away; the stakeholder goes with its kind. */
function without(address: AccountabilityAddress, key: string): AccountabilityAddress {
  const rest: Partial<AccountabilityAddress> = { ...address };
  delete rest[key as keyof AccountabilityAddress];
  if (key === "stakeholder") delete rest.stakeholderKind;
  return rest as AccountabilityAddress;
}

/** The applied filters in words; the default status is said with nothing to remove. */
function AppliedFilterLine({ applied, address, onChange }: Pick<FilterBarProps, "applied" | "address" | "onChange">) {
  const chips = [
    ...(applied.owner ? [{ key: "owner", label: `Owner: ${applied.owner.displayName}` }] : []),
    ...(applied.stakeholder ? [{ key: "stakeholder", label: `Stakeholder: ${applied.stakeholder.displayName}` }] : []),
    ...(applied.role ? [{ key: "role", label: `Role: ${applied.role.name}` }] : []),
    ...(applied.status !== "all-open" ? [{ key: "status", label: STATUS_FILTER_WORDS[applied.status] }] : []),
  ];
  return (
    <div data-testid="applied-filters">
      {applied.status === "all-open" && <p className="register-count">{STATUS_FILTER_WORDS["all-open"]}</p>}
      <FilterChips chips={chips} onRemove={(key) => onChange(without(address, key))} onClear={() => onChange({ view: address.view })} />
    </div>
  );
}

export function AccountabilityFilterBar({ address, applied, droppedFilters, owners, roles, searchStakeholders, onChange }: FilterBarProps) {
  // RecordSearch gives back what it was given, without the kind, so the kind of each stakeholder found is kept here.
  const kindOf = useRef(new Map<string, FoundStakeholder["kind"]>());
  const [chosen, setChosen] = useState<FoundRecord | undefined>(undefined);
  const set = (changes: Partial<AccountabilityAddress>) => onChange({ ...address, ...changes });

  async function search(keyword: string): Promise<FoundRecord[]> {
    const found = await searchStakeholders(keyword);
    for (const stakeholder of found) kindOf.current.set(stakeholder.id, stakeholder.kind);
    return found.map(({ id, name }) => ({ id, name }));
  }

  return (
    <>
      <Toolbar>
        <FilterSelect label="Owner" value={address.owner} options={owners.map((owner) => ({ value: owner.id, label: owner.displayName }))}
          onChange={(owner) => onChange(owner === undefined ? without(address, "owner") : { ...address, owner })} />
        <RecordSearch label="Stakeholder" inline search={search} chosen={chosen} onChoose={(record) => {
          setChosen(record);
          if (record !== undefined) set({ stakeholder: record.id, stakeholderKind: kindOf.current.get(record.id) });
        }} />
        <FilterSelect label="Role" value={address.role} options={roles}
          onChange={(role) => onChange(role === undefined ? without(address, "role") : { ...address, role })} />
        <StatusSelect value={address.status ?? "all-open"}
          onChange={(status) => onChange(status === "all-open" ? without(address, "status") : { ...address, status })} />
      </Toolbar>
      <AppliedFilterLine applied={applied} address={address} onChange={onChange} />
      {droppedFilters > 0 && <Callout tone="info">{droppedFilterWords(droppedFilters)}</Callout>}
    </>
  );
}
