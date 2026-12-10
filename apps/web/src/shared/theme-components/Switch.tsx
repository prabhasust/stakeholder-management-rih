// An on/off setting that takes effect as soon as it is changed (F-018 FR-006; "one switch"). It is a real checkbox
// with the role "switch", so the keyboard and screen readers work as the browser gives them. The word beside it says
// the state, so colour and position are not the only signal.
import "./form.css";

interface SwitchProps {
  /** What the switch turns on, for example "Calendar matching". */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Switch({ label, checked, onChange, disabled = false }: SwitchProps) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="form-label">{label}</span>
      <span aria-hidden="true">{checked ? "On" : "Off"}</span>
    </label>
  );
}
