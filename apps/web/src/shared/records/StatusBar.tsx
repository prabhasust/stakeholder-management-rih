// The record page's status bar at its foot (F-013 FR-016; Story 4 scenario 10): the record's status in words and the
// save indicator. The indicator is a live region, so "Saved" (or a failure) is read out when it changes.

export function StatusBar({ statusWords, saveStatus }: { statusWords?: string; saveStatus?: string }) {
  return (
    <footer data-testid="record-status-bar" style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", borderTop: "1px solid var(--color-border, currentColor)", paddingTop: "var(--space-1)", marginTop: "var(--space-2)" }}>
      {statusWords !== undefined && <span data-testid="record-status-words">Status: {statusWords}</span>}
      <span role="status" aria-live="polite" data-testid="save-status">{saveStatus ?? ""}</span>
    </footer>
  );
}
