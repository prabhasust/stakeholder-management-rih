// The record form building block (F-013 FR-022 to FR-027, FR-043; contracts/building-blocks-ui.md "RecordForm"), and the
// in-place edit of one field behind a pencil (Story 4 scenario 11). A screen gives the fields that may change, their
// values as shown, and how to send one field's change; this block does the rest the same way on every screen:
//
// - every field has a visible label; a required one says "Required" in words, and a hint is shown under its field;
// - Save checks required fields before any call: an empty one gets a message beside it, linked to it, and focus;
// - one press of Save is one user action (useSave): the control reads "Saving" and is disabled until it ends;
// - a failure is said in words (problem-messages.ts) in an alert, and what was typed stays in the form;
// - a conflict offers **Reload**; the typed values stay, so the user can save them again on the new version;
// - a problem that names a field is shown beside that field;
// - several changed fields are several calls, and their results are shown one by one (MultiCallResults).
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SecondaryButton } from "../components/SecondaryButton";
import type { DetailField } from "./DetailSections";
import { MultiCallResults } from "./MultiCallResults";
import { problemMessage } from "./problem-messages";
import type { ProblemKind } from "./records-client";
import { useSave, type CallResult, type SaveCall } from "./useSave";

/** Sends one field's new value; resolves on success, throws a RecordsProblem on failure. */
export type SendFieldChange = (field: string, value: string, idempotencyKey: string) => Promise<void>;

/** The words beside an empty required field. */
const requiredWords = (label: string) => `Enter ${label.toLowerCase()}. It is required.`;
/** The words beside a field the store refused (a 400 that names it). */
const refusedWords = (label: string) => `The hub could not use this ${label.toLowerCase()}. Check it and try again.`;

const fieldStyle: CSSProperties = { display: "flex", flexDirection: "column", gap: "var(--space-0, 4px)", minWidth: 0 };
// Colours come only from the design tokens (NFR-ARC-10): a field error uses the risk colour, a hint the muted text.
const errorStyle: CSSProperties = { color: "var(--color-status-risk)", margin: 0 };
const hintStyle: CSSProperties = { color: "var(--color-text-muted)", margin: 0 };

/** The failure of the last action, when exactly one kind of problem applies to the whole form. */
function firstFailure(results: ReadonlyArray<{ result: CallResult }>): { kind: ProblemKind; field?: string } | undefined {
  for (const { result } of results) if (result.state === "failed") return { kind: result.kind, field: result.field };
  return undefined;
}

interface FieldInputProps {
  field: DetailField;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  inputRef?: (element: HTMLInputElement | null) => void;
}

/** One labelled field: label (with "Required" in words), input, its error and its hint, linked for screen readers. */
function FieldInput({ field, value, error, onChange, inputRef }: FieldInputProps) {
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const hintId = `${baseId}-hint`;
  // The error comes first, so it is read first.
  const describedBy = [error ? errorId : undefined, field.hint ? hintId : undefined].filter(Boolean).join(" ");
  return (
    <div style={fieldStyle} data-testid="form-field">
      <label htmlFor={`${baseId}-input`} style={{ fontWeight: "bold" }}>
        {field.label}{field.required === true && <span> (Required)</span>}
      </label>
      <input
        id={`${baseId}-input`}
        ref={inputRef}
        type="text"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy === "" ? undefined : describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <p id={errorId} style={errorStyle} data-testid="field-error">{error}</p>}
      {field.hint && <p id={hintId} style={hintStyle}>{field.hint}</p>}
    </div>
  );
}

/** The alert that says what went wrong with the last save, with Reload for a conflict. */
function SaveProblem({ kind, onReload }: { kind: ProblemKind; onReload: () => void }) {
  const message = problemMessage(kind, "save");
  return (
    <div role="alert" data-testid="save-problem">
      {message.lines.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
      {message.action === "reload" && (
        <>
          <p style={{ margin: 0 }}>What you typed is still in the form. Reload to see their change, then save again.</p>
          <SecondaryButton label="Reload" onClick={onReload} />
        </>
      )}
    </div>
  );
}

/**
 * Runs one save of the changed fields: the required check first, then the calls. Shared by the form and the in-place
 * edit so both behave the same. Returns the field errors to show and whether every call was saved.
 */
function useFieldSave(fields: readonly DetailField[], shown: Record<string, string>, sendChange: SendFieldChange) {
  const { state, save, tryAgain, clear } = useSave();
  const [requiredErrors, setRequiredErrors] = useState<Record<string, string>>({});

  /** Saves what changed in `values`. Resolves with the first empty required field, or the calls' results. */
  async function saveChanged(values: Record<string, string>): Promise<{ emptyRequired?: string; allSaved: boolean; nothingChanged: boolean }> {
    const empty = fields.filter((field) => field.required === true && (values[field.field] ?? "").trim() === "");
    setRequiredErrors(Object.fromEntries(empty.map((field) => [field.field, requiredWords(field.label)])));
    if (empty.length > 0) return { emptyRequired: empty[0].field, allSaved: false, nothingChanged: false };
    const calls: SaveCall[] = fields
      .filter((field) => (values[field.field] ?? "") !== (shown[field.field] ?? ""))
      .map((field) => {
        const value = values[field.field] ?? "";
        // The value goes with the call, so Save again with the same value reuses its key (FR-024, W1).
        return { id: field.field, label: field.label, value, send: (key: string) => sendChange(field.field, value, key) };
      });
    if (calls.length === 0) return { allSaved: true, nothingChanged: true };
    const done = await save(calls);
    return { allSaved: done !== undefined && done.every((entry) => entry.result.state === "saved"), nothingChanged: false };
  }

  // A store refusal that names a field is shown beside it; the required check's own words come first.
  const failure = firstFailure(state.results);
  const fieldErrors: Record<string, string> = { ...requiredErrors };
  if (failure?.kind === "bad_request" && failure.field !== undefined && fieldErrors[failure.field] === undefined) {
    const field = fields.find((candidate) => candidate.field === failure.field);
    if (field) fieldErrors[field.field] = refusedWords(field.label);
  }
  return { state, saveChanged, tryAgain, clear, failure, fieldErrors };
}

export interface RecordFormProps {
  /** The fields the form changes, in order. */
  fields: readonly DetailField[];
  /** Each field's value as the record page shows it now. */
  shown: Record<string, string>;
  sendChange: SendFieldChange;
  /** Called once every change was saved. */
  onSaved: () => void;
  onCancel: () => void;
  /** Reads the record again (after a conflict). */
  onReload: () => void;
  /** Narrower than 768 CSS pixels: one column. */
  narrow: boolean;
}

export function RecordForm({ fields, shown, sendChange, onSaved, onCancel, onReload, narrow }: RecordFormProps) {
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...shown }));
  const [note, setNote] = useState("");
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const { state, saveChanged, tryAgain, failure, fieldErrors } = useFieldSave(fields, shown, sendChange);

  async function onSave() {
    setNote("");
    const outcome = await saveChanged(values);
    if (outcome.emptyRequired !== undefined) {
      inputs.current[outcome.emptyRequired]?.focus();
      return;
    }
    if (outcome.nothingChanged) {
      setNote("Nothing has changed, so there is nothing to save.");
      return;
    }
    if (outcome.allSaved) onSaved();
  }

  async function onTryAgain() {
    const done = await tryAgain();
    if (done !== undefined && done.every((entry) => entry.result.state === "saved")) onSaved();
  }

  const severalCalls = state.results.length > 1;
  return (
    <form
      data-testid="record-form"
      aria-label="Edit record"
      noValidate
      onSubmit={(event) => { event.preventDefault(); void onSave(); }}
      style={{ margin: "var(--space-2) 0", display: "flex", flexDirection: "column", gap: "var(--space-1)" }}
    >
      <div style={{ display: "grid", gap: "var(--space-1) var(--space-2)", gridTemplateColumns: narrow ? "1fr" : "repeat(2, minmax(0, 1fr))" }}>
        {fields.map((field) => (
          <FieldInput
            key={field.field}
            field={field}
            value={values[field.field] ?? ""}
            error={fieldErrors[field.field]}
            onChange={(value) => setValues((current) => ({ ...current, [field.field]: value }))}
            inputRef={(element) => { inputs.current[field.field] = element; }}
          />
        ))}
      </div>
      {!state.saving && failure && !severalCalls && <SaveProblem kind={failure.kind} onReload={onReload} />}
      {!state.saving && severalCalls && failure && (
        <div role="alert"><MultiCallResults results={state.results} onTryAgain={() => void onTryAgain()} saving={state.saving} /></div>
      )}
      {note && <p role="status">{note}</p>}
      <div style={{ display: "flex", gap: "var(--space-1)" }}>
        {/* A submit button, so Enter in a field saves too; the type is set by the form, not by PrimaryButton. */}
        <SubmitButton saving={state.saving} />
        <SecondaryButton label="Cancel" onClick={onCancel} disabled={state.saving} />
      </div>
    </form>
  );
}

/**
 * The form's Save control: reads "Saving" and is disabled while the action runs (FR-023). A plain submit button, not
 * PrimaryButton: Enter in a field must save, and the record page already has its own main action. The colours come
 * from F-010's stylesheet rule for `button`.
 */
function SubmitButton({ saving }: { saving: boolean }) {
  return <button type="submit" disabled={saving}>{saving ? "Saving" : "Save"}</button>;
}

export interface InPlaceFieldProps {
  field: DetailField;
  shown: string;
  sendChange: SendFieldChange;
  onSaved: () => void;
  onReload: () => void;
  /** What the field shows when it is not being edited. */
  children: ReactNode;
}

/** A field with a pencil: the pencil turns it into an input with Save and Cancel, in place. Cancel sends nothing. */
export function InPlaceField({ field, shown, sendChange, onSaved, onReload, children }: InPlaceFieldProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(shown);
  const input = useRef<HTMLInputElement | null>(null);
  const pencil = useRef<HTMLButtonElement | null>(null);
  const { state, saveChanged, failure, fieldErrors, clear } = useFieldSave([field], { [field.field]: shown }, sendChange);

  function stop() {
    clear();
    setEditing(false);
    // Focus goes back to the pencil, so a keyboard user stays where they were.
    queueMicrotask(() => pencil.current?.focus());
  }

  async function onSave() {
    const outcome = await saveChanged({ [field.field]: value });
    if (outcome.emptyRequired !== undefined) { input.current?.focus(); return; }
    if (outcome.allSaved) {
      stop();
      onSaved();
    }
  }

  if (!editing) {
    return (
      <span style={{ display: "inline-flex", gap: "var(--space-1)", alignItems: "baseline", flexWrap: "wrap" }}>
        <span>{children}</span>
        <button
          ref={pencil}
          type="button"
          aria-label={`Edit ${field.label}`}
          data-testid="pencil"
          onClick={() => { setValue(shown); setEditing(true); }}
        >
          <span aria-hidden="true">✎</span>
        </button>
      </span>
    );
  }
  return (
    <form
      data-testid="in-place-form"
      aria-label={`Edit ${field.label}`}
      noValidate
      onSubmit={(event) => { event.preventDefault(); void onSave(); }}
      style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}
    >
      <FieldInput field={field} value={value} error={fieldErrors[field.field]} onChange={setValue} inputRef={(element) => { input.current = element; }} />
      {!state.saving && failure && <SaveProblem kind={failure.kind} onReload={onReload} />}
      <div style={{ display: "flex", gap: "var(--space-1)" }}>
        <SubmitButton saving={state.saving} />
        <SecondaryButton label="Cancel" onClick={stop} disabled={state.saving} />
      </div>
    </form>
  );
}
