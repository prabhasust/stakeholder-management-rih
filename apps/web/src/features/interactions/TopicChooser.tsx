// The topics of an interaction, as check boxes (F-016 UI-02; FR-027, BRU-09). Only active topics are offered for a new choice;
// a topic the interaction already holds that has since been retired stays in the list, ticked and marked "(retired)", so
// saving the interaction never drops it by accident. The user may untick it.
import { useId } from "react";
import type { Choice } from "../register/register-form-parts";

export interface HeldTopic {
  id: string;
  name: string;
  retired: boolean;
}

interface TopicChooserProps {
  /** The active topics, by name. */
  active: readonly Choice[];
  /** The topics the interaction held when it was read. */
  held: readonly HeldTopic[];
  /** The ids that are ticked. */
  selected: readonly string[];
  onChange: (selected: string[]) => void;
}

export function TopicChooser({ active, held, selected, onChange }: TopicChooserProps) {
  const baseId = useId();
  // A held topic that the list still offers is shown once, by its list name; one that it no longer offers is added to the end.
  const retiredHeld = held.filter((topic) => !active.some((choice) => choice.value === topic.id));
  const options: Choice[] = [
    ...active,
    ...retiredHeld.map((topic) => ({ value: topic.id, label: topic.retired ? `${topic.name} (retired)` : topic.name })),
  ];
  if (options.length === 0) return null;

  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((candidate) => candidate !== id) : [...selected, id]);
  return (
    <fieldset data-testid="topic-chooser" style={{ border: "none", margin: 0, padding: 0 }}>
      <legend style={{ fontWeight: "bold" }}>Topics</legend>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1) var(--space-2)" }}>
        {options.map((option) => (
          <label key={option.value} htmlFor={`${baseId}-${option.value}`} style={{ display: "flex", gap: "var(--space-1)", alignItems: "center" }}>
            <input
              id={`${baseId}-${option.value}`} type="checkbox" checked={selected.includes(option.value)} onChange={() => toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
