// The parts the register's create forms share (F-014 UI-04; FR-007, FR-027, NFR-UX-01). They follow F-013's RecordForm
// (shared/records/RecordForm.tsx) on every point a user sees, because a create form sends one new record rather than
// one call per changed field, so it cannot be a RecordForm itself:
// - every field has a visible label; a required one says "(Required)" in words;
// - an empty required field gets "Enter <label>. It is required." beside it, linked to it;
// - a refusal that names a field is shown beside that field; any other is said in words in an alert;
// - the form is one column below 768 CSS pixels, two above (F-013 FR-043).
import { useId, type CSSProperties, type ReactNode } from "react";
import type { ProblemMessage } from "../../shared/records/problem-messages";

/** The words beside an empty required field, as F-013's RecordForm says them. */
export const requiredWords = (label: string) => `Enter ${label.toLowerCase()}. It is required.`;

const fieldStyle: CSSProperties = { display: "flex", flexDirection: "column", gap: "var(--space-0, 4px)", minWidth: 0 };
// Colours come only from the design tokens (NFR-ARC-10).
const errorStyle: CSSProperties = { color: "var(--color-status-risk)", margin: 0 };
const hintStyle: CSSProperties = { color: "var(--color-text-muted)", margin: 0 };

export interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  /** True when the error arrives on its own, such as a refusal from the hub: a screen reader then says it at once. */
  announceError?: boolean;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  /** Lets the form move focus to this field (the first empty required one). */
  controlRef?: (element: HTMLInputElement | HTMLSelectElement | null) => void;
}

/** The label, error and hint around one control, with their ids, so a screen reader reads the error first. */
export function FieldFrame({ label, required, error, announceError, hint, control }: Pick<FieldProps, "label" | "required" | "error" | "announceError" | "hint"> & {
  control: (ids: { id: string; describedBy?: string }) => ReactNode;
}) {
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const hintId = `${baseId}-hint`;
  const describedBy = [error ? errorId : undefined, hint ? hintId : undefined].filter(Boolean).join(" ");
  return (
    <div style={fieldStyle} data-testid="form-field">
      <label htmlFor={`${baseId}-control`} style={{ fontWeight: "bold" }}>
        {label}{required === true && <span> (Required)</span>}
      </label>
      {control({ id: `${baseId}-control`, describedBy: describedBy === "" ? undefined : describedBy })}
      {error && <p id={errorId} role={announceError ? "alert" : undefined} style={errorStyle} data-testid="field-error">{error}</p>}
      {hint && <p id={hintId} style={hintStyle}>{hint}</p>}
    </div>
  );
}

/** A text field. */
export function TextField(props: FieldProps & { type?: "text" | "email" | "tel" | "datetime-local" }) {
  const { value, onChange, controlRef, error, type = "text" } = props;
  return (
    <FieldFrame {...props} control={({ id, describedBy }) => (
      <input
        id={id} ref={controlRef} type={type} value={value} aria-invalid={error ? true : undefined} aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
    )} />
  );
}

export interface Choice {
  value: string;
  label: string;
}

/** A list to choose one value from. `placeholder` is the empty first option ("Choose …"). */
export function SelectField(props: FieldProps & { choices: readonly Choice[]; placeholder?: string; busy?: boolean }) {
  const { value, onChange, controlRef, error, choices, placeholder, busy } = props;
  return (
    <FieldFrame {...props} control={({ id, describedBy }) => (
      <select
        id={id} ref={controlRef} value={value} aria-invalid={error ? true : undefined} aria-describedby={describedBy}
        aria-busy={busy ? true : undefined} onChange={(event) => onChange(event.target.value)}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
    )} />
  );
}

/** The fields in a grid: one column on a narrow screen, two otherwise. */
export function FieldGrid({ narrow, children }: { narrow: boolean; children: ReactNode }) {
  return (
    <div style={{ display: "grid", gap: "var(--space-1) var(--space-2)", gridTemplateColumns: narrow ? "1fr" : "repeat(2, minmax(0, 1fr))" }}>
      {children}
    </div>
  );
}

/** What went wrong with the last save, in words, as an alert. */
export function FormProblem({ message }: { message: ProblemMessage }) {
  return (
    <div role="alert" data-testid="save-problem">
      {message.lines.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
    </div>
  );
}

/** The new record's primary owner, shown read-only: always the signed-in user (DEC-F014-12; FR-014). */
export function ReadOnlyOwner({ displayName }: { displayName: string }) {
  return (
    <div data-testid="form-primary-owner" style={fieldStyle}>
      <span style={{ fontWeight: "bold" }}>Primary owner</span>
      <span>{displayName}</span>
      <p style={hintStyle}>You will be the primary owner. An S&amp;E lead or a data steward can change this after saving.</p>
    </div>
  );
}

/** The form's Save control: reads "Saving" and is disabled while the action runs (F-013 FR-023). */
export function SaveButton({ saving }: { saving: boolean }) {
  return <button type="submit" disabled={saving}>{saving ? "Saving" : "Save"}</button>;
}

/** The team a new record is in, in the words the hub shows: never the word "scope" (FR-027). */
export const TEAM_CHOICES: readonly Choice[] = [
  { value: "network", label: "Network" },
  { value: "retail-facing", label: "Retail-facing" },
];

/** The sensitivity a new record is kept at. */
export const SENSITIVITY_CHOICES: readonly Choice[] = [
  { value: "general", label: "General" },
  { value: "sensitive", label: "Sensitive" },
  { value: "restricted", label: "Restricted" },
];
