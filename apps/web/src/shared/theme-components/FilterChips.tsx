// The active filters of a list as pills, each removable, with "Clear filters" (design-system.md 8 and 9).
import { Icon } from "../components/Icon";
import { GhostButton } from "./GhostButton";
import "./theme-components.css";

interface FilterChipsProps {
  chips: ReadonlyArray<{ key: string; label: string }>;
  onRemove: (key: string) => void;
  onClear: () => void;
}

/** The chip of one chosen filter, "Status: Open"; none while nothing is chosen. */
export function chipOf(key: string, label: string, options: ReadonlyArray<{ value: string; label: string }>, value: string | undefined) {
  if (value === undefined) return [];
  return [{ key, label: `${label}: ${options.find((option) => option.value === value)?.label ?? value}` }];
}

export function FilterChips({ chips, onRemove, onClear }: FilterChipsProps) {
  if (chips.length === 0) return null;
  return (
    <div className="filter-chips">
      {chips.map((chip) => (
        <button key={chip.key} type="button" className="filter-chip" aria-label={`Remove filter: ${chip.label}`} onClick={() => onRemove(chip.key)}>
          {chip.label}
          <Icon name="close" />
        </button>
      ))}
      <GhostButton label="Clear filters" onClick={onClear} />
    </div>
  );
}
