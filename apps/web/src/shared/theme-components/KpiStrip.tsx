// Up to four large serif numbers with their labels, divided by hairlines (design-system.md 8). A figure is shown only
// when the caller has it; a missing figure is left out, never shown as zero.
import "./theme-components.css";

export function KpiStrip({ figures }: { figures: ReadonlyArray<{ label: string; number: number }> }) {
  if (figures.length === 0) return null;
  return (
    <dl className="kpi-strip" data-testid="kpi-strip">
      {figures.slice(0, 4).map((figure) => (
        // The label comes first for a screen reader ("Commitments, 2"); the stylesheet draws the number above it.
        <div key={figure.label} className="kpi">
          <dt>{figure.label}</dt>
          <dd>{figure.number}</dd>
        </div>
      ))}
    </dl>
  );
}
