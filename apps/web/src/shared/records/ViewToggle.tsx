// Table or cards (F-013 FR-008, Story 2 scenario 13; F-051 FR-052): two joined icon buttons, the pressed one stated by
// `aria-pressed` and filled, and the current view also stated in words for a screen reader (FR-038).
import { Icon } from "../components/Icon";
import "../components/primitives.css";
import "./records.css";

export type ListView = "table" | "cards";

const CHOICES = [
  { view: "table", name: "Table", icon: "list" },
  { view: "cards", name: "Cards", icon: "grid" },
] as const;

const VIEW_WORDS: Record<ListView, string> = { table: "Showing as a table", cards: "Showing as cards" };

export function ViewToggle({ view, onChange }: { view: ListView; onChange: (view: ListView) => void }) {
  return (
    <div role="group" aria-label="View" data-testid="view-toggle" className="view-toggle">
      {CHOICES.map((choice) => (
        <button
          key={choice.view}
          type="button"
          title={choice.name}
          aria-pressed={view === choice.view}
          onClick={() => onChange(choice.view)}
        >
          <Icon name={choice.icon} />
          <span className="visually-hidden">{choice.name}</span>
        </button>
      ))}
      <span data-testid="view-words" className="visually-hidden">{VIEW_WORDS[view]}</span>
    </div>
  );
}
