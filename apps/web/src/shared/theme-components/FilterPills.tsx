// Single-choice pills above a page's content, for example "All", "People", "Organisations" (design-system.md 8).
// The chosen pill is stated by `aria-pressed` and drawn mint and bold.
import "./theme-components.css";

interface FilterPillsProps {
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

export function FilterPills({ label, value, options, onChange }: FilterPillsProps) {
  return (
    <div role="group" aria-label={label} className="filter-pills">
      <span className="filter-pills-label" aria-hidden="true">{label}</span>
      {options.map((option) => (
        <button key={option.value} type="button" className="filter-pill" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
