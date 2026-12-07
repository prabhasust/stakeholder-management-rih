// The list's equality filters (F-013 FR-011): one choice per filter, each active filter as a removable chip with
// **Clear filters**, and the same filters stated in words for a screen reader ("Showing: status Open, type Issue").
// Filter values stay in the list's view state for the session, never in the address (FR-015).
import { FilterChips } from "../theme-components/FilterChips";
import { FilterSelect } from "../theme-components/FilterSelect";
import "../components/primitives.css";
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

/** The filters that are set, each with the words of the chosen value. */
function setFilters(filters: readonly ListFilter[], active: Readonly<Record<string, string>>) {
  return filters
    .filter((filter) => active[filter.field] !== undefined)
    .map((filter) => {
      const option = filter.options.find((candidate) => candidate.value === active[filter.field]);
      return { field: filter.field, name: filter.label, value: option?.label ?? active[filter.field] };
    });
}

/** "Showing: status Open, type Issue", or undefined when no filter is set. */
export function activeFilterWords(filters: readonly ListFilter[], active: Readonly<Record<string, string>>): string | undefined {
  const parts = setFilters(filters, active).map((filter) => `${filter.name} ${filter.value}`);
  return parts.length === 0 ? undefined : `Showing: ${parts.join(", ")}`;
}

/** "Status: Open", as a chip shows it. */
const chipWords = (name: string, value: string) => `${name.charAt(0).toUpperCase()}${name.slice(1)}: ${value}`;

export function ListFilterBar({ filters, active, onChange, onClear }: ListFilterBarProps) {
  const words = activeFilterWords(filters, active);
  return (
    <div data-testid="list-filters" className="list-filter">
      <div className="list-filter-row" role="group" aria-label="Filters">
        {filters.map((filter) => (
          <FilterSelect
            key={filter.field}
            label={`Filter by ${filter.label}`}
            value={active[filter.field]}
            options={filter.options}
            onChange={(value) => onChange(filter.field, value)}
          />
        ))}
      </div>
      <FilterChips
        chips={setFilters(filters, active).map((filter) => ({ key: filter.field, label: chipWords(filter.name, filter.value) }))}
        onRemove={(field) => onChange(field, undefined)}
        onClear={onClear}
      />
      {words !== undefined && <p data-testid="active-filters" className="visually-hidden">{words}</p>}
    </div>
  );
}
