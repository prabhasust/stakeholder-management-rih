// The original beside the form (F-018 FR-014, FR-031; design-system.md 12.3). The body is shown as plain text, never
// as HTML, and is kept nowhere. Who, when and the subject come from the review, so they show even when the original
// cannot be opened.
import { formatDateTime } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import type { CaptureReviewView, CaptureSourceView } from "./capture-client";
import { REVIEW_WORDS, SOURCE_WORDS } from "./capture-messages";

interface SourceCardProps {
  review: CaptureReviewView;
  /** Undefined while the original is being opened. */
  source: CaptureSourceView | undefined;
  matchingSwitchedOn: boolean;
}

/** Only an https address is ever offered as a link. */
const isHttps = (url: string | null | undefined): url is string => url?.startsWith("https://") === true;

/** Why the original is not shown, in words. */
function notShownWords(outcome: CaptureSourceView["outcome"], matchingSwitchedOn: boolean): string {
  if (outcome === "source_gone") return REVIEW_WORDS.sourceGone;
  if (outcome === "matching_off") return matchingSwitchedOn ? REVIEW_WORDS.matchingOff : REVIEW_WORDS.matchingNotSwitchedOn;
  return REVIEW_WORDS.sourceUnavailable;
}

function namesOf(review: CaptureReviewView, parts: readonly string[]): string {
  return review.people.filter((person) => parts.includes(person.part)).map((person) => person.displayName).join(", ");
}

/** The facts of an email or a meeting. A row with nothing to say is left out. */
function SourceFacts({ review }: { review: CaptureReviewView }) {
  const isEmail = review.sourceType === "email";
  const facts = [
    [isEmail ? REVIEW_WORDS.sender : REVIEW_WORDS.organiser, namesOf(review, isEmail ? ["sender"] : ["organiser"])],
    [isEmail ? REVIEW_WORDS.recipients : REVIEW_WORDS.attendees, namesOf(review, isEmail ? ["recipient"] : ["attendee"])],
    [REVIEW_WORDS.time, formatDateTime(review.occurredAt)],
  ].filter(([, value]) => value !== "");
  return (
    <dl className="capture-facts">
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function OpenedOriginal({ source }: { source: CaptureSourceView }) {
  const files = source.attachments ?? [];
  return (
    <>
      <div className="capture-body">{source.bodyText}</div>
      {files.length > 0 && (
        <ul className="capture-files" aria-label="Attachments">
          {files.map((file) => <li key={file.attachmentKey} className="kind-chip">{file.name}</li>)}
        </ul>
      )}
      {isHttps(source.openInOutlookUrl) && (
        <p><a href={source.openInOutlookUrl} target="_blank" rel="noopener noreferrer">{REVIEW_WORDS.openInOutlook}</a></p>
      )}
    </>
  );
}

export function SourceCard({ review, source, matchingSwitchedOn }: SourceCardProps) {
  const chip = <span className="kind-chip">{REVIEW_WORDS.sourceChip}</span>;
  if (review.sourceType === "note") {
    return (
      <Card title={SOURCE_WORDS.note} aside={chip}>
        <div className="capture-body">{review.noteText ?? REVIEW_WORDS.notesHidden}</div>
      </Card>
    );
  }
  return (
    <Card title={SOURCE_WORDS[review.sourceType]} aside={chip}>
      <p className="capture-subject">{source?.subject ?? review.title}</p>
      <SourceFacts review={review} />
      {source === undefined && <p role="status">{REVIEW_WORDS.loadingSource}</p>}
      {source !== undefined && source.outcome !== "opened" && <p role="status">{notShownWords(source.outcome, matchingSwitchedOn)}</p>}
      {source?.outcome === "opened" && <OpenedOriginal source={source} />}
      <p className="capture-note">{REVIEW_WORDS.sourceLinked}</p>
    </Card>
  );
}
