// The form fields every form is made of (F-051 FR-056; design-system.md 12.4, 12.5): the label above the control, an
// error under it with an icon, then any hint. A required field says "(Required)" in words, and a screen reader reads
// the error before the hint.
import { useId, type ReactNode, type Ref } from "react";
import { Icon } from "../components/Icon";
import "./form.css";

export interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  /** True when the error arrives on its own, such as a refusal from the hub: a screen reader then says it at once. */
  announceError?: boolean;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  /** Lets the form move focus to this field, for example the first empty required one. */
  controlRef?: (element: HTMLInputElement | HTMLSelectElement | null) => void;
}

/** What a control needs so that its label, error and hint belong to it. */
export interface ControlProps {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

type FormFieldProps = Pick<FieldProps, "label" | "required" | "error" | "announceError" | "hint"> & { control: (props: ControlProps) => ReactNode };

/** The label, error and hint around one control. */
export function FormField({ label, required, error, announceError, hint, control }: FormFieldProps) {
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const hintId = `${baseId}-hint`;
  const describedBy = [error ? errorId : undefined, hint ? hintId : undefined].filter(Boolean).join(" ");
  return (
    <div className="form-field" data-testid="form-field">
      <label htmlFor={`${baseId}-control`} className="form-label">
        {label}{required === true && <span> (Required)</span>}
      </label>
      {control({ id: `${baseId}-control`, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined })}
      {error && (
        <p id={errorId} role={announceError ? "alert" : undefined} className="form-error" data-testid="field-error">
          <Icon name="error" />
          {error}
        </p>
      )}
      {hint && <p id={hintId} className="form-hint">{hint}</p>}
    </div>
  );
}

export function TextInput(props: FieldProps & { type?: "text" | "email" | "tel" | "datetime-local" }) {
  const { value, onChange, controlRef, type = "text" } = props;
  return (
    <FormField {...props} control={(control) => (
      <input {...control} className="form-control" ref={controlRef as Ref<HTMLInputElement>} type={type} value={value}
        onChange={(event) => onChange(event.target.value)} />
    )} />
  );
}

/** A day, as `YYYY-MM-DD`. */
export function DateField(props: FieldProps) {
  const { value, onChange, controlRef } = props;
  return (
    <FormField {...props} control={(control) => (
      <input {...control} className="form-control" ref={controlRef as Ref<HTMLInputElement>} type="date" value={value}
        onChange={(event) => onChange(event.target.value)} />
    )} />
  );
}

/** Longer text; it grows with what is typed. */
export function TextArea(props: Omit<FieldProps, "controlRef"> & { controlRef?: (element: HTMLTextAreaElement | null) => void; maxLength?: number }) {
  const { value, onChange, controlRef, maxLength } = props;
  return (
    <FormField {...props} control={(control) => (
      <textarea {...control} className="form-control form-text-area" ref={controlRef} rows={3} maxLength={maxLength} value={value}
        onChange={(event) => onChange(event.target.value)} />
    )} />
  );
}

export interface Choice {
  value: string;
  label: string;
}

/** A list to choose one value from. `placeholder` is the empty first option ("Choose …"). */
export function SelectField(props: FieldProps & { choices: readonly Choice[]; placeholder?: string; busy?: boolean }) {
  const { value, onChange, controlRef, choices, placeholder, busy } = props;
  return (
    <FormField {...props} control={(control) => (
      <select {...control} className="form-control" ref={controlRef as Ref<HTMLSelectElement>} value={value}
        aria-busy={busy ? true : undefined} onChange={(event) => onChange(event.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
    )} />
  );
}
