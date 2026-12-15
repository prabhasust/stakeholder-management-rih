// One chosen value of a field that takes several (F-051; design-system.md 12.4), with a button that removes it and
// says what it removes.
import { Icon } from "../components/Icon";
import "./form.css";

export function RemovableChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="removable-chip">
      {label}
      <button type="button" className="removable-chip-button" aria-label={`Remove ${label}`} onClick={onRemove}>
        <Icon name="close" />
      </button>
    </span>
  );
}
