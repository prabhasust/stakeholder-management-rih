// F-031 T067 (FR-001, FR-013, FR-028; UI-05): the data quality section of a person or organisation record page, in words. It shows the
// steward by name (or why there is none), the review state and the stale reasons. Every flag is a word with an icon, never colour alone
// (NFR-UX-04). It holds only what it is given: the loader that reads the record's data quality lives with the feature.
import { StatusPill } from "../components/StatusPill";
import { DATA_QUALITY_WORDS, reviewStateWord, staleReasonWord } from "./data-quality-words";

/** What the section needs of a record's data quality (the same names as the contract's RecordDataQuality). */
export interface RecordDataQualityShown {
  steward: { displayName: string } | null;
  stewardState: "named" | "none" | "left" | "no-role" | "cannot-open" | "not-stewarded";
  nextReviewDate: string | null;
  reviewState: "overdue" | "due-today" | "not-due" | "none";
  staleReasons: ReadonlyArray<"no-contact" | "moved" | "left">;
  unverified: boolean;
}

/** The steward line: the name when named, otherwise the reason there is no usable steward. */
function stewardWords(data: RecordDataQualityShown): string {
  switch (data.stewardState) {
    case "named": return data.steward?.displayName ?? DATA_QUALITY_WORDS.noSteward;
    case "left": return DATA_QUALITY_WORDS.stewardLeft;
    case "no-role": return DATA_QUALITY_WORDS.stewardNoRole;
    case "cannot-open": return DATA_QUALITY_WORDS.stewardCannotOpen;
    default: return DATA_QUALITY_WORDS.noSteward;
  }
}

export function RecordDataQualitySection({ data }: { data: RecordDataQualityShown }) {
  // Our own staff are not stewarded; there is nothing to say.
  if (data.stewardState === "not-stewarded") return null;
  const reviewTone = data.reviewState === "overdue" ? "overdue" : data.reviewState === "due-today" ? "cooling" : "steady";
  return (
    <section data-testid="record-data-quality" aria-label="Data quality">
      <h3>Data quality</h3>
      <p data-testid="record-steward"><span>Steward: </span>{stewardWords(data)}</p>
      <p><StatusPill tone={reviewTone} word={reviewStateWord(data.reviewState, data.nextReviewDate)} /></p>
      {data.unverified && <p><StatusPill tone="cooling" word={DATA_QUALITY_WORDS.unverified} /></p>}
      {data.staleReasons.map((reason) => <p key={reason}><StatusPill tone="cooling" word={staleReasonWord(reason)} /></p>)}
    </section>
  );
}
