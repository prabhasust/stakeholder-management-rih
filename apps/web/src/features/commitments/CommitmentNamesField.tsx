// A list of hub users chosen with F-014's owner picker: the Consulted and Informed lists of the commitment form (F-021 UI-02
// S-4). Each name can be taken off again; the order is the order they were added in. Naming someone gives them no access
// (FR-006): the door refuses a name that may not open the commitment.
import { useRef, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { OwnerPicker } from "../register/OwnerPicker";

export interface NamedUser {
  id: string;
  displayName: string;
}

export function CommitmentNamesField({ label, testId, names, onChange, error }: {
  label: string;
  testId: string;
  names: readonly NamedUser[];
  onChange: (names: NamedUser[]) => void;
  error?: string;
}) {
  const [picking, setPicking] = useState(false);
  // The picker names the person just before it hands over their id; a ref holds the name between the two calls.
  const chosenName = useRef("");
  return (
    <div className="form-field" data-testid={testId}>
      <span className="form-label">{label}</span>
      {names.length === 0 && <span>Nobody added yet</span>}
      <ul className="commitment-names">
        {names.map((person) => (
          <li key={person.id}>
            <span>{person.displayName}</span>
            <SecondaryButton label={`Remove ${person.displayName}`} onClick={() => onChange(names.filter((other) => other.id !== person.id))} />
          </li>
        ))}
      </ul>
      <SecondaryButton label={`Add ${label.toLowerCase()}`} onClick={() => setPicking(true)} />
      {error !== undefined && <p className="form-error" data-testid="field-error" role="alert">{error}</p>}
      {picking && (
        <OwnerPicker
          title={`Add to ${label.toLowerCase()}`}
          exclude={names.map((person) => person.id)}
          onClose={() => setPicking(false)}
          onName={(displayName) => { chosenName.current = displayName; }}
          onChoose={async (hubUser) => {
            onChange([...names, { id: hubUser, displayName: chosenName.current }]);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
