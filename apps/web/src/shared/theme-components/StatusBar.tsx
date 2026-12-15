// One labelled progress bar with its count (design-system.md 8). The word and the number carry the meaning; the bar
// only shows the size, so it is hidden from screen readers. A bar that opens the records behind it (F-027 FR-007) is a
// button, with a name that says so.
import type { CSSProperties } from "react";
import "./theme-components.css";

interface StatusBarProps {
  label: string;
  count: number;
  total: number;
  detail?: string;
  /** The fill's colour (design-system.md 6); without one it is the "good" green. The word beside it says the state. */
  tone?: "good" | "warning" | "risk" | "neutral";
  onSelect?: () => void;
  /** The button's accessible name; used with `onSelect`. */
  selectName?: string;
}

export function StatusBar({ label, count, total, detail, tone = "good", onSelect, selectName }: StatusBarProps) {
  const share = total > 0 ? Math.min(count / total, 1) : 0;
  const parts = (
    <>
      <span>{label}</span>
      {/* In a button the space keeps the words and the number apart in its text, so they match its name. */}
      {onSelect !== undefined && " "}
      <span className="status-track" aria-hidden="true">
        <span className={`status-fill status-fill-${tone}`} style={{ "--size-share": share } as CSSProperties} />
      </span>
      <strong>{count}{detail !== undefined && <span className="status-detail"> {detail}</span>}</strong>
    </>
  );
  if (onSelect === undefined) return <div className="status-row" data-testid="status-row">{parts}</div>;
  return (
    <button type="button" className="status-row status-row-button" data-testid="status-row" aria-label={selectName} onClick={onSelect}>
      {parts}
    </button>
  );
}
