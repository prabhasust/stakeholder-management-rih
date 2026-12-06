// The list's equality filters (F-013 FR-011): one choice per filter, the active filters stated in words above the list
// ("Showing: status Open, type Issue"), and **Clear filters**, which goes back to the default view. Filter values stay in
// the list's view state for the session, never in the address (FR-015).
import { useId } from "react";
import { SecondaryButton } from "../components/SecondaryButton";
import "./records.css";

export interface ListFilter {
  field: string;
  /** The filter's name in words, lower case where it sits inside a sentence: "status". */
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
}

interface ListFilterBarProps {
  filters: readonly ListFilter[];
  active: Readonly<Record<string, string>>;
  onChange: (field: string, value: string | undefined) => void;
  onClear: () => void;
}

/** "Showing: status Open, type Issue", or undefined when no filter is set. */
export function activeFilterWords(filters: readonly ListFilter[], active: Readonly<Record<string, string>>): string | undefined {
  const parts = filters
    .filter((filter) => active[filter.field] !== undefined)
    .map((filter) => {
      const option = filter.options.find((candidate) => candidate.value === active[filter.field]);
      return `${filter.label} ${option?.label ?? active[filter.field]}`;
    });
  return parts.length === 0 ? undefined : `Showing: ${parts.join(", ")}`;
}

export function ListFilterBar({ filters, active, onChange, onClear }: ListFilterBarProps) {
  const words = activeFilterWords(filters, active);
  const baseId = useId();
  return (
    <div data-testid="list-filters" className="list-filter">
      <div className="list-filter-row" role="group" aria-label="Filters">
        {filters.map((filter) => (
          <div key={filter.field}>
            <label htmlFor={`${baseId}-${filter.field}`}>Filter by {filter.label}</label>
            <select
              id={`${baseId}-${filter.field}`}
              value={active[filter.field] ?? ""}
              onChange={(event) => onChange(filter.field, event.target.value === "" ? undefined : event.target.value)}
            >
              <option value="">Any</option>
              {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        ))}
        {words !== undefined && <SecondaryButton label="Clear filters" onClick={onClear} />}
      </div>
      {words !== undefined && <p data-testid="active-filters" className="list-words">{words}</p>}
    </div>
  );
}
