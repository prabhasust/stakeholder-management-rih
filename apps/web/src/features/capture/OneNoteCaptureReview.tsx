// F-033 T066 (FR-019, FR-042; UI-06): the original beside the form for a OneNote item. It shows the source as "OneNote page", the
// page's title and changed time (from the review), and the page text the backend read when the item was opened. The text is shown as
// text, never as HTML, and is kept nowhere. While no suggestions exist it says so in the approved words (data-model §8).
import { formatDateTime } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import { MIGRATION_WORDS } from "../migration/migration-messages";
import type { CaptureReviewView, CaptureSourceView } from "./capture-client";
import { REVIEW_WORDS } from "./capture-messages";

interface OneNoteCaptureReviewProps {
  review: CaptureReviewView;
  /** Undefined while the page is being opened. */
  source: CaptureSourceView | undefined;
}

const PAGE_WORDS = {
  title: "OneNote page",
  changed: "Changed",
  opening: "Opening the page…",
  noText: "No text found",
  gone: "The page is no longer in your notebooks, so this item cannot be confirmed. You can dismiss it.",
  unavailable: "The page can't be opened right now. Try again later.",
} as const;

function PageText({ source }: { source: CaptureSourceView }) {
  if (source.outcome === "source_gone") return <p role="status">{PAGE_WORDS.gone}</p>;
  if (source.outcome !== "opened") return <p role="status">{PAGE_WORDS.unavailable}</p>;
  // A page with only a picture has no text of its own: say so instead of showing an empty box.
  return source.bodyText ? <div className="capture-body">{source.bodyText}</div> : <p>{PAGE_WORDS.noText}</p>;
}

export function OneNoteCaptureReview({ review, source }: OneNoteCaptureReviewProps) {
  return (
    <Card title={PAGE_WORDS.title} aside={<span className="kind-chip">{REVIEW_WORDS.sourceChip}</span>}>
      <p className="capture-subject">{source?.subject ?? review.title}</p>
      <dl className="capture-facts">
        <div>
          <dt>{PAGE_WORDS.changed}</dt>
          <dd>{formatDateTime(review.occurredAt)}</dd>
        </div>
      </dl>
      {source === undefined ? <p role="status">{PAGE_WORDS.opening}</p> : <PageText source={source} />}
      <p className="capture-note">{MIGRATION_WORDS.ai_unavailable}</p>
    </Card>
  );
}
