// F-031 T068 (FR-012, FR-014, NFR-DAT-07; UI-05): the four measures of the Data quality page, each a percentage over the words and figures
// it comes from ("30%", "Complete records", "12 of 40"). A measure whose setting could not be read has no figures and says so; nothing is
// guessed (A-10). A total of 0 has no percent (DEC-F031-16).
import type { DataQualitySummary } from "./data-quality-client";

const MEASURES = [
  { key: "completeness", label: "Complete records" },
  { key: "currency", label: "Records reviewed on time" },
  { key: "stewardCoverage", label: "Records with a steward" },
  { key: "unverified", label: "Unverified records" },
] as const;

type Measure = DataQualitySummary["measures"]["completeness"];

/** The headline: the percentage, or a dash when there is none; the line under the label says why. */
const percentOf = (measure: Measure): string => (measure.percent === null ? "–" : `${measure.percent}%`);

const countsOf = (measure: Measure): string => (measure.count === null || measure.total === null ? "Not available" : `${measure.count} of ${measure.total}`);

export function MeasuresStrip({ measures }: { measures: DataQualitySummary["measures"] }) {
  return (
    <ul className="theme-card figure-row" aria-label="Data quality measures">
      {MEASURES.map(({ key, label }) => (
        <li key={key} data-testid={`dq-measure-${key}`}>
          <span>{label}</span>{" "}
          <strong>{percentOf(measures[key])}</strong>{" "}
          <small>{countsOf(measures[key])}</small>
        </li>
      ))}
    </ul>
  );
}
