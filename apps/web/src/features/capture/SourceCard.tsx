// The original beside the form (F-018 FR-014, FR-031; design-system.md 12.3). The body is shown as plain text, never
// as HTML, and is kept nowhere. Who, when and the subject come from the review, so they show even when the original
// cannot be opened. F-020 (T039) marks the parts of the body the AI's summary used.
import { formatDateTime } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import { HighlightedText, type TextSpan } from "../../shared/theme-components/HighlightedText";
import type { CaptureReviewView, CaptureSourceView } from "./capture-client";
import { REVIEW_WORDS, SOURCE_WORDS } from "./capture-messages";
import { OneNoteCaptureReview } from "./OneNoteCaptureReview";

interface SourceCardProps {
  review: CaptureReviewView;
  /** Undefined while the original is being opened. */
  source: CaptureSourceView | undefined;
  matchingSwitchedOn: boolean;
  /** True when the review offers its form: a note's text is then in the Notes box, and is not shown a second time. */
  formIsShown: boolean;
  /** F-020: the parts of the body the AI's summary used (FR-007). Left out, nothing is highlighted. */
  highlights?: readonly TextSpan[];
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

function OpenedOriginal({ source, highlights }: { source: CaptureSourceView; highlights: readonly TextSpan[] }) {
  const files = source.attachments ?? [];
  return (
    <>
      {/* F-020: the parts the AI's summary used are marked; with none, this is the plain text it always was. */}
      <div className="capture-body">{highlights.length === 0 ? source.bodyText : <HighlightedText text={source.bodyText ?? ""} spans={highlights} />}</div>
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

/** A pasted note's own card. The note is shown once: here, unless the form already holds it. */
function NoteOriginal({ noteText, formIsShown }: { noteText: string | null | undefined; formIsShown: boolean }) {
  if (noteText === null || noteText === undefined) return <div className="capture-body">{REVIEW_WORDS.notesHidden}</div>;
  if (formIsShown) return <p className="capture-note">{REVIEW_WORDS.notesAreInTheForm}</p>;
  return <div className="capture-body">{noteText}</div>;
}

export function SourceCard({ review, source, matchingSwitchedOn, formIsShown, highlights = [] }: SourceCardProps) {
  const chip = <span className="kind-chip">{REVIEW_WORDS.sourceChip}</span>;
  if (review.sourceType === "onenote-page") return <OneNoteCaptureReview review={review} source={source} />;
  if (review.sourceType === "note") {
    return (
      <Card title={SOURCE_WORDS.note} aside={chip}>
        <NoteOriginal noteText={review.noteText} formIsShown={formIsShown} />
      </Card>
    );
  }
  return (
    <Card title={SOURCE_WORDS[review.sourceType]} aside={chip}>
      <p className="capture-subject">{source?.subject ?? review.title}</p>
      <SourceFacts review={review} />
      {source === undefined && <p role="status">{REVIEW_WORDS.loadingSource}</p>}
      {source !== undefined && source.outcome !== "opened" && <p role="status">{notShownWords(source.outcome, matchingSwitchedOn)}</p>}
      {source?.outcome === "opened" && <OpenedOriginal source={source} highlights={highlights} />}
      <p className="capture-note">{REVIEW_WORDS.sourceLinked}</p>
    </Card>
  );
}
