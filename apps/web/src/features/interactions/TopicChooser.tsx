// The topics of an interaction (F-016 UI-02; FR-027, BRU-09): each chosen topic is a removable chip and each other
// topic a button that adds it (design-system.md 12.4, several values). Only active topics are offered for a new choice;
// a topic the interaction already holds that has since been retired is shown chosen and marked "(retired)", so saving the
// interaction never drops it by accident. The user may remove it.
import { useEffect, useRef } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import type { Choice } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import { RemovableChip } from "../../shared/theme-components/RemovableChip";
import "./interactions.css";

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
  /** The ids that are chosen. */
  selected: readonly string[];
  onChange: (selected: string[]) => void;
}

export function TopicChooser({ active, held, selected, onChange }: TopicChooserProps) {
  const block = useRef<HTMLDivElement>(null);
  // The button just pressed goes away, so focus follows the topic to its new button.
  const moved = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (moved.current === undefined) return;
    block.current?.querySelector<HTMLElement>(`[data-topic="${moved.current}"] button`)?.focus();
    moved.current = undefined;
  }, [selected]);

  // A held topic that the list still offers is shown once, by its list name; one that it no longer offers is added to the end.
  const retiredHeld = held.filter((topic) => !active.some((choice) => choice.value === topic.id));
  const options: Choice[] = [
    ...active,
    ...retiredHeld.map((topic) => ({ value: topic.id, label: topic.retired ? `${topic.name} (retired)` : topic.name })),
  ];
  if (options.length === 0) return null;

  const change = (id: string, next: string[]) => {
    moved.current = id;
    onChange(next);
  };
  const chosen = options.filter((option) => selected.includes(option.value));
  const others = options.filter((option) => !selected.includes(option.value));
  return (
    // The wrapper draws the section's hairline: inside it the section is the first of its kind and draws none.
    <div data-testid="topic-chooser" ref={block} className="interaction-group">
      <FormSection title="Topics">
        {chosen.length > 0 && (
          <ul aria-label="Chosen topics" className="interaction-row interaction-chips">
            {chosen.map((option) => (
              <li key={option.value} data-topic={option.value}>
                <RemovableChip label={option.label} onRemove={() => change(option.value, selected.filter((id) => id !== option.value))} />
              </li>
            ))}
          </ul>
        )}
        {others.length > 0 && (
          <ul aria-label="Topics to add" className="interaction-chips interaction-topics-to-add">
            {others.map((option) => (
              <li key={option.value} data-topic={option.value}>
                <SecondaryButton label={`+ ${option.label}`} name={`Add ${option.label}`} onClick={() => change(option.value, [...selected, option.value])} />
              </li>
            ))}
          </ul>
        )}
      </FormSection>
    </div>
  );
}
