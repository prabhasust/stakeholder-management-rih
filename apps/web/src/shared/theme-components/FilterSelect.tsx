// One list filter: a labelled choice whose first entry, "Any", removes the filter (design-system.md 8).
import { useId } from "react";
import "./theme-components.css";

interface FilterSelectProps {
  label: string;
  value: string | undefined;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string | undefined) => void;
}

export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  const selectId = useId();
  return (
    <div className="filter-select">
      <label htmlFor={selectId}>{label}</label>
      <select id={selectId} value={value ?? ""} onChange={(event) => onChange(event.target.value || undefined)}>
        <option value="">Any</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
}
