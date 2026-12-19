// F-031 T068 (FR-012, FR-014, NFR-DAT-07; UI-05): the four measures of the Data quality page, each as words and figures ("12 of 40, 30 percent").
// A measure whose setting could not be read has no figures and says so; nothing is guessed (A-10). A total of 0 has no percent (DEC-F031-16).
import type { DataQualitySummary } from "./data-quality-client";

const MEASURES = [
  { key: "completeness", label: "Complete records" },
  { key: "currency", label: "Records reviewed on time" },
  { key: "stewardCoverage", label: "Records with a steward" },
  { key: "unverified", label: "Unverified records" },
] as const;

function figuresOf(measure: DataQualitySummary["measures"]["completeness"]): string {
  if (measure.count === null || measure.total === null) return "Not available";
  const percent = measure.percent === null ? "" : `, ${measure.percent} percent`;
  return `${measure.count} of ${measure.total}${percent}`;
}

export function MeasuresStrip({ measures }: { measures: DataQualitySummary["measures"] }) {
  return (
    <ul className="data-quality-measures" aria-label="Data quality measures">
      {MEASURES.map(({ key, label }) => (
        <li key={key} data-testid={`dq-measure-${key}`} className="data-quality-measure">
          <span className="data-quality-measure-label">{label}</span>
          <strong>{figuresOf(measures[key])}</strong>
        </li>
      ))}
    </ul>
  );
}
