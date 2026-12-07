// A search box with a magnifier (design-system.md 8). The label is read by screen readers and shown as the
// placeholder, so the toolbar stays on one line.
import { useId } from "react";
import { Icon } from "../components/Icon";
import "./theme-components.css";

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** True while what is typed breaks a rule; `describedBy` then names the message. */
  invalid?: boolean;
  describedBy?: string;
}

export function SearchField({ label, value, onChange, invalid, describedBy }: SearchFieldProps) {
  const inputId = useId();
  return (
    <span className="search-field">
      <label htmlFor={inputId} className="visually-hidden">{label}</label>
      <Icon name="search" />
      <input
        id={inputId}
        type="search"
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
    </span>
  );
}
