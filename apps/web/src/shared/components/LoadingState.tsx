// The loading state every building block shows while it waits for the backend (F-013 FR-014): "Loading…" in a status
// region marked busy, so a screen reader is told the content is on its way.

/** "Loading…", marked busy for assistive technology. */
export function LoadingState() {
  return (
    <div role="status" aria-busy="true">
      <p>Loading…</p>
    </div>
  );
}
