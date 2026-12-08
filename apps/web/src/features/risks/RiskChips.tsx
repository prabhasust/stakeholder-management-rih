// How a risk's rating, status and escalation are shown wherever a risk appears (F-023 FR-022, NFR-UX-04): each state
// has its icon and its word, so colour is never the only signal.
import { StatusPill } from "../../shared/components/StatusPill";
import { bandToneOf, bandWordsOf, type RatingBand } from "./band-colours";
import { LEVEL_WORDS } from "./risk-messages";

/** The rating number with its band. A cell with no band says so in a plain chip. */
export function RatingChip({ rating, band }: { rating: number; band: RatingBand }) {
  const tone = bandToneOf(band);
  return (
    <span className="risk-rating" data-testid="risk-rating">
      <strong>{rating}</strong>
      {tone === "card" ? <span className="chip">{bandWordsOf(band)}</span> : <StatusPill tone={tone} word={bandWordsOf(band)} />}
    </span>
  );
}

export function RiskStatusPills({ status, archived }: { status: "open" | "closed"; archived: boolean }) {
  return (
    <span className="risk-rating">
      <StatusPill tone={status === "open" ? "steady" : "good"} word={status === "open" ? "Open" : "Closed"} />
      {archived && <StatusPill tone="steady" word="Archived" />}
    </span>
  );
}

export function EscalationPill({ level }: { level: "elt" | "board" | undefined }) {
  return level === undefined
    ? <StatusPill tone="steady" word="Not escalated" />
    : <StatusPill tone="risk" word={`Escalated to ${LEVEL_WORDS[level]}`} />;
}
