// Confirming an unverified record (F-014 FR-025; UI-06): the "Confirm record" button and its dialog.
//   - The button shows only when the page's `registerActions.mayConfirm` is true and the record is unverified (the door
//     decides again, with F-006's approve and edit).
//   - It opens a dialog. Cancel changes nothing. "Confirm this record" is one POST on the version the page read
//     (If-Match), as one user action through F-013's `useSave`; on success the page is read again and no longer says
//     "Unverified". Who confirmed it and when are kept by the store's change history.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useSave } from "../../shared/records/useSave";
import { registerSaveMessage, REGISTER_WORDS } from "./register-messages";
import { useRegisterClient } from "./register-session";

export interface ConfirmRecordProps {
  kind: "person" | "organisation";
  id: string;
  /** The record's version, sent as If-Match. */
  version: string;
  /** Reads the page again after the confirm. */
  onChanged: () => void;
}

function ConfirmDialog({ kind, id, version, onChanged, onClose }: ConfirmRecordProps & { onClose: () => void }) {
  const client = useRegisterClient();
  const { state, save } = useSave();
  const headingId = useId();
  const [refusal, setRefusal] = useState<readonly string[] | undefined>(undefined);

  // Escape closes the dialog wherever focus is (UI-08), as the move dialog does.
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function confirm() {
    if (state.saving) return;
    const write = { method: "POST" as const, path: `/${kind === "person" ? "people" : "organisations"}/${id}/confirm`, body: undefined, ifMatch: version };
    const results = await save([{
      id: "confirmStakeholder", label: "Confirm record", value: JSON.stringify(write),
      send: async (idempotencyKey) => { await client.sendWrite({ idempotencyKey }, write); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      setRefusal(registerSaveMessage({ kind: failed.kind, field: failed.field }, "confirmStakeholder").lines);
    } else if (results !== undefined) {
      onClose();
      onChanged();
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby={headingId} data-testid="confirm-record"
      style={{ border: "1px solid var(--color-border)", padding: "var(--space-2)", display: "flex", flexDirection: "column", gap: "var(--space-1)", maxWidth: "100%" }}>
      <p id={headingId} style={{ margin: 0 }}>{REGISTER_WORDS.confirmRecord}</p>
      {refusal && (
        <div role="alert" data-testid="confirm-problem">
          {refusal.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
        </div>
      )}
      <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
        <button type="button" onClick={() => { void confirm(); }} disabled={state.saving}>{state.saving ? "Saving" : "Confirm this record"}</button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={state.saving} />
      </div>
    </div>
  );
}

/** The "Confirm record" button of an unverified record's page and, once pressed, its dialog. */
export function ConfirmRecord(props: ConfirmRecordProps) {
  const [open, setOpen] = useState(false);
  return open
    ? <ConfirmDialog {...props} onClose={() => setOpen(false)} />
    : <SecondaryButton label="Confirm record" onClick={() => setOpen(true)} />;
}
