// Archiving a stakeholder (F-014 FR-022; UI-06): the "Archive" button and its confirm step.
//   - The button shows only when the page's `registerActions.mayArchive` is true (the door decides again).
//   - It opens a confirm step with the words of UI-06. Cancel changes nothing. "Archive this record" is one POST on the
//     version the page read (If-Match), as one user action through F-013's `useSave`; on success the page is read again
//     and says "Archived" in words. Links, owners and history are kept by the door.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useSave } from "../../shared/records/useSave";
import { registerSaveMessage, REGISTER_WORDS } from "./register-messages";
import { useRegisterClient } from "./register-session";

export interface ArchiveStakeholderProps {
  kind: "person" | "organisation";
  id: string;
  /** The record's version, sent as If-Match. */
  version: string;
  /** True for an internal person: a refusal is then told as "kept in the directory". */
  internalPerson?: boolean;
  /** Reads the page again after the archive. */
  onChanged: () => void;
}

function ConfirmStep({ kind, id, version, internalPerson, onChanged, onClose }: ArchiveStakeholderProps & { onClose: () => void }) {
  const client = useRegisterClient();
  const { state, save } = useSave();
  const headingId = useId();
  const [refusal, setRefusal] = useState<readonly string[] | undefined>(undefined);

  // Escape closes the step wherever focus is (UI-08), as the move dialog does.
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function archive() {
    if (state.saving) return;
    const write = { method: "POST" as const, path: `/${kind === "person" ? "people" : "organisations"}/${id}/archive`, body: undefined, ifMatch: version };
    const results = await save([{
      id: "archiveStakeholder", label: "Archive", value: JSON.stringify(write),
      send: async (idempotencyKey) => { await client.sendWrite({ idempotencyKey }, write); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      setRefusal(registerSaveMessage({ kind: failed.kind, field: failed.field }, "archiveStakeholder", { internalPerson: internalPerson === true }).lines);
    } else if (results !== undefined) {
      onClose();
      onChanged();
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby={headingId} data-testid="archive-confirm"
      style={{ border: "1px solid var(--color-border)", padding: "var(--space-2)", display: "flex", flexDirection: "column", gap: "var(--space-1)", maxWidth: "100%" }}>
      <p id={headingId} style={{ margin: 0 }}>{REGISTER_WORDS.archiveConfirm}</p>
      {refusal && (
        <div role="alert" data-testid="archive-problem">
          {refusal.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
        </div>
      )}
      <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
        <button type="button" onClick={() => { void archive(); }} disabled={state.saving}>{state.saving ? "Saving" : "Archive this record"}</button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={state.saving} />
      </div>
    </div>
  );
}

/** The "Archive" button of a record's page and, once pressed, its confirm step. */
export function ArchiveStakeholder(props: ArchiveStakeholderProps) {
  const [open, setOpen] = useState(false);
  return open
    ? <ConfirmStep {...props} onClose={() => setOpen(false)} />
    : <SecondaryButton label="Archive" onClick={() => setOpen(true)} />;
}
