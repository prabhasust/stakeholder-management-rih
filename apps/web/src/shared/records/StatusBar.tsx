// The record page's status bar at its foot (F-013 FR-016; Story 4 scenario 10): the record's status in words and the
// save indicator. The indicator is a live region, so "Saved" (or a failure) is read out when it changes.
import "./records.css";

export function StatusBar({ statusWords, saveStatus }: { statusWords?: string; saveStatus?: string }) {
  return (
    <footer data-testid="record-status-bar" className="status-bar">
      {statusWords !== undefined && <span data-testid="record-status-words">Status: {statusWords}</span>}
      <span role="status" aria-live="polite" data-testid="save-status">{saveStatus ?? ""}</span>
    </footer>
  );
}
