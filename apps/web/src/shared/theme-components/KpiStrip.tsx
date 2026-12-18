// Up to four large serif numbers with their labels, divided by hairlines (design-system.md 8). A figure is shown only
// when the caller has it; a missing figure is left out, never shown as zero.
import "./theme-components.css";

/** `number` may carry its unit, such as "60%". `testId` is for a screen whose tests must find one figure. */
export function KpiStrip({ figures }: { figures: ReadonlyArray<{ label: string; number: number | string; testId?: string }> }) {
  if (figures.length === 0) return null;
  return (
    <dl className="kpi-strip" data-testid="kpi-strip">
      {figures.slice(0, 4).map((figure) => (
        // The label comes first for a screen reader ("Commitments, 2"); the stylesheet draws the number above it.
        <div key={figure.label} className="kpi">
          <dt>{figure.label}</dt>
          <dd data-testid={figure.testId}>{figure.number}</dd>
        </div>
      ))}
    </dl>
  );
}
