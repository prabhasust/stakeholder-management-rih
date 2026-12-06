// The quietest button: words in the brand colour with no fill or edge, for a minor action (design-system.md 8).
import "./theme-components.css";

export function GhostButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="button-ghost" onClick={onClick}>
      {label}
    </button>
  );
}
