// F-025 T046 (FR-001, FR-005, FR-022, BRU-14, NFR-UX-10; contracts/relationship-screens-ui.md UI-02, UI-06): the dialog that
// records one assessment. M-01 sits at the top. Relationship status offers the active values of the status-rating pick list
// (required; F-034 FR-005, so a retired value such as Cooling is never offered, DEC-F034-10), sentiment three choices and
// "Not recorded", power, proximity, interest and urgency each 1 to 5 (required), and a comment with its count out of 4,000.
// There is no score, assessed-by or date to type: the hub sets them. Save sends one Idempotency-Key for the change; the same
// change sent again (after a failure) reuses it, so nothing is saved twice. Every entry is kept on every failure.
// One column under 768 px: the choices wrap and nothing sits side by side.
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../../shared/components/Icon";
import type { IconName } from "../../shared/components/icon-name";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { useRegisterClient } from "../register/register-session";
import type { AssessedStatus, AssessmentInput, StakeholderAssessmentsView, StakeholderKind } from "./relationship-client";
import { RELATIONSHIP_WORDS, relationshipSaveMessage } from "./relationship-messages";
import { useRelationshipClient } from "./relationship-session";
import "../../shared/components/primitives.css";
import "../register/register.css";
import "./relationships.css";

export const COMMENT_LIMIT = 4000;
/** Every status an assessment can hold. The form offers only those the pick list holds as active, in the list's order. */
const ASSESSED_STATUSES: readonly AssessedStatus[] = ["strong", "steady", "cooling", "at-risk"];
const isAssessedStatus = (code: string | undefined): code is AssessedStatus => ASSESSED_STATUSES.some((status) => status === code);
/** ASSUMPTION: the shared icons have no sentiment drawings, so the three words take the shared status icons that read the same way. */
const SENTIMENTS: ReadonlyArray<{ value: "positive" | "neutral" | "negative" | "none"; word: string; icon?: IconName }> = [
  { value: "positive", word: "Positive", icon: "good" },
  { value: "neutral", word: "Neutral", icon: "steady" },
  { value: "negative", word: "Negative", icon: "risk" },
  { value: "none", word: "Not recorded" },
];
const SCORE_FIELDS = ["power", "proximity", "interest", "urgency"] as const;
type ScoreField = (typeof SCORE_FIELDS)[number];
const SCORE_LABELS: Record<ScoreField, string> = { power: "Power", proximity: "Proximity", interest: "Interest", urgency: "Urgency" };
const SCORE_WORDS = ["1 (low)", "2", "3", "4", "5 (high)"] as const;

interface Entries {
  status?: AssessedStatus;
  sentiment: "positive" | "neutral" | "negative" | "none";
  levels: Partial<Record<ScoreField, number>>;
  comment: string;
}

/** The fields still to choose, as the contract's field names, in the order they sit on the form. */
function missingFields(entries: Entries): string[] {
  const missing: string[] = [];
  if (entries.status === undefined) missing.push("relationshipStatus");
  for (const field of SCORE_FIELDS) if (entries.levels[field] === undefined) missing.push(field);
  if (entries.comment.length > COMMENT_LIMIT) missing.push("comment");
  return missing;
}

/** What goes to the door. Only called when `missingFields` is empty. */
function inputOf(entries: Entries): AssessmentInput {
  const comment = entries.comment.trim();
  return {
    relationshipStatus: entries.status as AssessedStatus,
    sentiment: entries.sentiment === "none" ? null : entries.sentiment,
    power: entries.levels.power as number,
    proximity: entries.levels.proximity as number,
    interest: entries.levels.interest as number,
    urgency: entries.levels.urgency as number,
    comment: comment === "" ? null : comment,
  };
}

interface Failure { kind: ProblemKind; field?: string }

export interface AssessmentFormProps {
  kind: StakeholderKind;
  id: string;
  /** The stakeholder's name, for the dialog's heading. */
  name: string;
  /** The assessment was saved: the page's new view. */
  onSaved: (view: StakeholderAssessmentsView) => void;
  onClose: () => void;
}

export function AssessmentForm({ kind, id, name, onSaved, onClose }: AssessmentFormProps) {
  const client = useRelationshipClient();
  const statuses = useActiveStatuses();
  const headingId = useId();
  const commentId = useId();
  const [entries, setEntries] = useState<Entries>({ sentiment: "none", levels: {}, comment: "" });
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<Failure | undefined>(undefined);
  // The change being sent and its key: the same change again reuses the key, so a retry never saves a second assessment.
  const action = useRef<{ change: string; key: string } | undefined>(undefined);

  const problem = failure === undefined ? undefined : relationshipSaveMessage(failure, "recordAssessment");

  async function save() {
    if (saving) return;
    const missing = missingFields(entries);
    if (missing.length > 0) {
      // Words for the first field to put right; the entries stay as they are and nothing is sent.
      setFailure({ kind: "bad_request", field: missing[0] });
      return;
    }
    const input = inputOf(entries);
    const change = JSON.stringify(input);
    if (action.current?.change !== change) action.current = { change, key: crypto.randomUUID() };
    setSaving(true);
    setFailure(undefined);
    try {
      const view = await client.recordAssessment(kind, id, action.current.key, input);
      action.current = undefined;
      onSaved(view);
    } catch (error) {
      setFailure(error instanceof RecordsProblem ? { kind: error.kind, field: error.field } : { kind: "unavailable" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="assessment-form" onClose={onClose}>
      <p id={headingId} className="register-panel-title">Record an assessment of {name}</p>
      <form className="assessment-form" onSubmit={(event) => { event.preventDefault(); void save(); }} noValidate>
        <p data-testid="assessment-reminder">{RELATIONSHIP_WORDS.M01}</p>

        <fieldset className="assessment-choices" data-testid="field-relationshipStatus">
          <legend>Relationship status (required)</legend>
          {statuses.map((status) => (
            <label key={status} className="assessment-choice">
              <input type="radio" name="relationshipStatus" checked={entries.status === status} onChange={() => setEntries({ ...entries, status })} />
              <Icon name={RELATIONSHIP_STATUS_TONES[status].icon} />
              <span>{RELATIONSHIP_STATUS_TONES[status].word}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="assessment-choices" data-testid="field-sentiment">
          <legend>Sentiment</legend>
          {SENTIMENTS.map((sentiment) => (
            <label key={sentiment.value} className="assessment-choice">
              <input type="radio" name="sentiment" checked={entries.sentiment === sentiment.value} onChange={() => setEntries({ ...entries, sentiment: sentiment.value })} />
              {sentiment.icon !== undefined && <Icon name={sentiment.icon} />}
              <span>{sentiment.word}</span>
            </label>
          ))}
        </fieldset>

        {SCORE_FIELDS.map((field) => (
          <fieldset key={field} className="assessment-choices" data-testid={`field-${field}`}>
            <legend>{SCORE_LABELS[field]} (required)</legend>
            {SCORE_WORDS.map((words, index) => (
              <label key={words} className="assessment-choice">
                <input
                  type="radio" name={field} checked={entries.levels[field] === index + 1}
                  onChange={() => setEntries({ ...entries, levels: { ...entries.levels, [field]: index + 1 } })}
                />
                <span>{words}</span>
              </label>
            ))}
          </fieldset>
        ))}

        <div className="assessment-comment">
          <label htmlFor={commentId}>Comment</label>
          <textarea
            id={commentId} rows={4} value={entries.comment} aria-describedby={`${commentId}-count`}
            onChange={(event) => setEntries({ ...entries, comment: event.target.value })}
          />
          <p id={`${commentId}-count`} className="assessment-counter" data-testid="comment-count">
            {entries.comment.length.toLocaleString("en-AU")} of {COMMENT_LIMIT.toLocaleString("en-AU")}
          </p>
        </div>

        {problem !== undefined && (
          <div role="alert" data-testid="save-problem">
            {problem.lines.map((line) => <p key={line} className="register-line">{line}</p>)}
          </div>
        )}
        <div className="register-buttons">
          {problem?.action === "reload"
            ? <button type="button" className="button-primary" onClick={onClose}>Reload</button>
            : <button type="submit" className="button-primary" disabled={saving}>{saving ? "Saving" : "Save assessment"}</button>}
          <SecondaryButton label="Cancel" onClick={onClose} disabled={saving} />
        </div>
      </form>
    </ModalCard>
  );
}

/**
 * The active values of the status-rating pick list (F-034 FR-005), in the list's set order, as the codes an assessment holds.
 * The register door already leaves retired values out; the `active` check keeps that true here too. Until the list is read,
 * or if the read fails, there is nothing to choose and Save asks for a relationship status, so a retired value is never sent.
 */
function useActiveStatuses(): AssessedStatus[] {
  const register = useRegisterClient();
  const [statuses, setStatuses] = useState<AssessedStatus[]>([]);
  useEffect(() => {
    let current = true;
    register.listReferenceValues("status-rating", { pageSize: 100 })
      .then((page) => {
        const codes = page.values.filter((value) => value.active).map((value) => value.code);
        if (current) setStatuses(codes.filter(isAssessedStatus));
      })
      .catch(() => undefined);
    return () => { current = false; };
  }, [register]);
  return statuses;
}
