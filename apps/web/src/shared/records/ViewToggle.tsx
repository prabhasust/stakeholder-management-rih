// Table or cards (F-013 FR-008, Story 2 scenario 13): two buttons, the pressed one stated by `aria-pressed`, and the
// current view stated in words, so the choice never rests on a visual cue alone (FR-038).

export type ListView = "table" | "cards";

const VIEW_WORDS: Record<ListView, string> = { table: "Showing as a table", cards: "Showing as cards" };

export function ViewToggle({ view, onChange }: { view: ListView; onChange: (view: ListView) => void }) {
  return (
    <div role="group" aria-label="View" data-testid="view-toggle" style={{ display: "flex", gap: "var(--space-1)", alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" aria-pressed={view === "table"} onClick={() => onChange("table")}>Table</button>
      <button type="button" aria-pressed={view === "cards"} onClick={() => onChange("cards")}>Cards</button>
      <span data-testid="view-words">{VIEW_WORDS[view]}</span>
    </div>
  );
}
