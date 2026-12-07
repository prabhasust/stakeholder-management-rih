// The risk owner on the form (F-023 UI-02): chosen on create from the hub's internal people with F-014's owner picker,
// and shown read-only on edit, where changing the owner is its own action on the risk page.
import { useRef, useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { OwnerPicker } from "../register/OwnerPicker";

export function RiskOwnerField({ name, error, onChoose }: {
  name: string;
  error?: string;
  /** Absent on edit: the owner is then only shown. */
  onChoose?: (hubUser: string, displayName: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  // The picker names the person just before it hands over their id; a ref holds the name between the two calls.
  const chosenName = useRef("");
  const setChosenName = (displayName: string) => { chosenName.current = displayName; };
  return (
    <div className="form-field">
      <span className="form-label">Owner{onChoose !== undefined && <span> (Required)</span>}</span>
      <span>{name === "" ? "Nobody chosen yet" : name}</span>
      {onChoose !== undefined && (
        <SecondaryButton label={name === "" ? "Choose owner" : "Change owner"} onClick={() => setPicking(true)} />
      )}
      {error !== undefined && (
        <p className="form-error" data-testid="field-error" role="alert">
          <Icon name="error" />
          {error}
        </p>
      )}
      {picking && (
        <OwnerPicker
          title="Choose the risk owner"
          onClose={() => setPicking(false)}
          onName={setChosenName}
          onChoose={async (hubUser) => {
            onChoose?.(hubUser, chosenName.current);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
