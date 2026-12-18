// One AI value and what a person can do with it (F-020 T045; FR-009, FR-010, NFR-UX-04; UI contract AIC-03): the value's
// words, the mark "AI suggested" until a decision and "Accepted", "Edited" or "Rejected" after it, and the buttons Accept, Edit
// and Reject. Every decision can be changed until confirm or dismiss, so the buttons stay. What a decision does to the form
// is in `value-decisions.ts`; this file only shows and asks.
// A draft commitment is not shown here: it needs a due date and an owner, so it has its own controls (`DraftCommitmentCallout`, T054).
import { useEffect, useRef, useState } from "react";
import { AiLabel } from "../../../shared/components/AiLabel";
import type { Choice } from "../../../shared/theme-components/form-fields";
import type { ProposedValue } from "../capture-client";
import { AI_WORDS } from "./ai-capture-messages";
import type { components } from "./ai-capture-types";
import type { Decision } from "./decision-types";

type Schemas = components["schemas"];

/** How much of a long value (a summary) goes into the name a screen reader reads for a button. */
const NAME_LENGTH = 40;

export interface ValueDecisionProps {
  shown: ProposedValue;
  /** The kind of value, as the row says it ("Summary", "Role"). */
  kind: string;
  /** The value as words, never HTML. */
  words: string;
  decision: Decision | undefined;
  /** The roles a person may choose instead of the suggested one; absent while they are loading, then Edit is not offered for a role. */
  roleChoices: readonly Choice[] | undefined;
  onDecide: (decision: Decision) => void;
}

/** What the value was before any edit: the text, the sentiment or the role the AI suggested. */
function suggestedOf(shown: ProposedValue): string {
  if (shown.field === "summary") return (shown.value as Schemas["SummaryValue"]).text;
  if (shown.field === "sentiment") return (shown.value as Schemas["SentimentValue"]).sentiment;
  if (shown.field === "roles") return (shown.value as Schemas["RoleValue"]).roleId;
  return ""; // the other kinds have nothing to edit
}

const CAN_EDIT = ["summary", "sentiment", "roles"];

/** The box the person types or chooses in. A summary is typed, a sentiment or a role is chosen. */
function EditControl({ shown, name, value, onChange, roleChoices }: {
  shown: ProposedValue; name: string; value: string; onChange: (value: string) => void; roleChoices: readonly Choice[] | undefined;
}) {
  const control = useRef<HTMLTextAreaElement & HTMLSelectElement>(null);
  // The person pressed Edit, so the box they are meant to use takes the focus.
  useEffect(() => { control.current?.focus(); }, []);

  if (shown.field === "summary") {
    return <textarea ref={control} className="form-control" aria-label={name} rows={3} maxLength={4000} value={value} onChange={(event) => onChange(event.target.value)} />;
  }
  const choices: readonly Choice[] = shown.field === "sentiment"
    ? Object.entries(AI_WORDS.sentiments).map(([choice, label]) => ({ value: choice, label }))
    : roleChoices ?? [];
  return (
    <select ref={control} className="form-control" aria-label={name} value={value} onChange={(event) => onChange(event.target.value)}>
      {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
    </select>
  );
}

export function ValueDecision({ shown, kind, words, decision, roleChoices, onDecide }: ValueDecisionProps) {
  const suggested = suggestedOf(shown);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(suggested);
  const canEdit = CAN_EDIT.includes(shown.field) && (shown.field !== "roles" || roleChoices !== undefined);
  const about = `${kind.toLowerCase()}: ${words.length > NAME_LENGTH ? `${words.slice(0, NAME_LENGTH)}…` : words}`;
  // An edit that changes nothing is an accept, which the hub would refuse as a mismatch, so Save waits for a real change.
  const canSave = draft.trim() !== "" && draft !== suggested;

  function startEdit() {
    setDraft(decision?.edit ?? suggested);
    setEditing(true);
  }

  function saveEdit() {
    onDecide({ state: "edited", edit: draft });
    setEditing(false);
  }

  const wordsText = <span data-testid="ai-words">{words}</span>;
  // The button of the decision taken looks chosen, beside the mark that says it in words.
  const chosen = (state: Decision["state"]) => `capture-ai-action${decision?.state === state ? " is-chosen" : ""}`;
  // One row (owner, 15 Dec 2026): the value and its mark on the left, the three small joined buttons on the right.
  return (
    <div className="capture-ai-row">
      <div className="capture-ai-words">
        {decision === undefined
          ? <AiLabel isConfirmed={false} words={AI_WORDS.suggested} tagTestId="ai-label">{wordsText}</AiLabel>
          : <>{wordsText}{" "}<span className={`chip capture-ai-mark capture-ai-mark-${decision.state}`} data-testid="ai-mark">{AI_WORDS.decided[decision.state]}</span></>}
      </div>
      {editing ? (
        <div className="capture-ai-edit">
          <EditControl shown={shown} name={`${AI_WORDS.edit} ${kind.toLowerCase()}`} value={draft} onChange={setDraft} roleChoices={roleChoices} />
          <div className="capture-ai-decide">
            <button type="button" className="capture-ai-action capture-ai-action-strong" disabled={!canSave} onClick={saveEdit}>{AI_WORDS.saveEdit}</button>
            <button type="button" className="capture-ai-action" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="capture-ai-decide">
          <button type="button" className={chosen("accepted")} aria-label={`${AI_WORDS.accept} ${about}`} onClick={() => onDecide({ state: "accepted" })}>{AI_WORDS.accept}</button>
          {canEdit && <button type="button" className={chosen("edited")} aria-label={`${AI_WORDS.edit} ${about}`} onClick={startEdit}>{AI_WORDS.edit}</button>}
          <button type="button" className={chosen("rejected")} aria-label={`${AI_WORDS.reject} ${about}`} onClick={() => onDecide({ state: "rejected" })}>{AI_WORDS.reject}</button>
        </div>
      )}
    </div>
  );
}
