// What the register's two create forms share beyond the hub's form parts (F-014 UI-04; FR-007, FR-027, NFR-UX-01;
// shared/theme-components/form-fields.tsx). They follow F-013's RecordForm on every point a user sees, because a create
// form sends one new record rather than one call per changed field, so it cannot be a RecordForm itself:
// - an empty required field gets "Enter <label>. It is required." beside it, linked to it;
// - a refusal that names a field is shown beside that field; any other is said in words in an alert;
// - the form is one column below 768 CSS pixels, two above (F-013 FR-043).
import type { ReactNode } from "react";
import type { ProblemMessage } from "../../shared/records/problem-messages";
import type { Choice } from "../../shared/theme-components/form-fields";
import "../../shared/components/primitives.css";
import "./register.css";

/** The words beside an empty required field, as F-013's RecordForm says them. */
export const requiredWords = (label: string) => `Enter ${label.toLowerCase()}. It is required.`;

/** The fields in a grid: one column on a narrow screen, two otherwise. */
export function FieldGrid({ narrow, children }: { narrow: boolean; children: ReactNode }) {
  return (
    <div className={narrow ? "register-field-grid is-narrow" : "register-field-grid"}>
      {children}
    </div>
  );
}

/** What went wrong with the last save, in words, as an alert. */
export function FormProblem({ message }: { message: ProblemMessage }) {
  return (
    <div role="alert" data-testid="save-problem">
      {message.lines.map((line) => <p key={line} className="register-line">{line}</p>)}
    </div>
  );
}

/** The new record's primary owner, shown read-only: always the signed-in user (DEC-F014-12; FR-014). */
export function ReadOnlyOwner({ displayName }: { displayName: string }) {
  return (
    <div data-testid="form-primary-owner" className="form-field">
      <span className="form-label">Primary owner</span>
      <span>{displayName}</span>
      <p className="form-hint">You will be the primary owner. An S&amp;E lead or a data steward can change this after saving.</p>
    </div>
  );
}

/** The form's Save control: reads "Saving" and is disabled while the action runs (F-013 FR-023). */
export function SaveButton({ saving, disabled = false }: { saving: boolean; disabled?: boolean }) {
  return <button type="submit" className="button-primary" disabled={saving || disabled}>{saving ? "Saving" : "Save"}</button>;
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
