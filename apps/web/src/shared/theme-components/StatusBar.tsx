// One labelled progress bar with its count (design-system.md 8). The word and the number carry the meaning; the bar
// only shows the size, so it is hidden from screen readers.
import type { CSSProperties } from "react";
import "./theme-components.css";

export function StatusBar({ label, count, total, detail }: { label: string; count: number; total: number; detail?: string }) {
  const share = total > 0 ? Math.min(count / total, 1) : 0;
  return (
    <div className="status-row" data-testid="status-row">
      <span>{label}</span>
      <span className="status-track" aria-hidden="true">
        <span className="status-fill" style={{ "--size-share": share } as CSSProperties} />
      </span>
      <strong>{count}{detail !== undefined && <span className="status-detail"> {detail}</span>}</strong>
    </div>
  );
}
