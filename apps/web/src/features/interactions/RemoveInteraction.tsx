// "Soft delete" and "Archive" on an interaction's page, each with a confirm step (F-016 UI-04; FR-035).
// - A button is shown only when the door's hint says the user may (`maySoftDelete`, `mayArchive`); the door decides again.
// - The confirm step says what removing does and who can restore it, with the kind's button and "Cancel". Cancel changes
//   nothing and gives focus back to the button that opened the step.
// - One click on the kind's button is one user action: one Idempotency-Key, which a retry of the same click reuses.
// - A refusal says who can do it (M-18) or the save words; the page stays. After a conflict (M-09) "Reload" reads the
//   interaction again. Success goes to the Interactions page, because the interaction has no page of its own any more.
import { useRef, useState } from "react";
import { SecondaryButton, SECONDARY_BUTTON_STYLE } from "../../shared/components/SecondaryButton";
import { RecordsProblem, type WriteAction } from "../../shared/records/records-client";
import { navigate } from "../../shared/shell/routing";
import { UNDER_THE_BUTTONS } from "./action-bar-layout";
import type { InteractionView, Removal } from "./interaction-client";
import { interactionSaveMessage, REMOVAL_WORDS } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";

const INTERACTIONS_PATH = "/interactions";

/** The kinds the door's hints allow, in the order the page shows them. */
function allowedKinds(hints: InteractionView["interactionActions"]): Removal[] {
  return [...(hints.maySoftDelete ? ["soft-deleted" as const] : []), ...(hints.mayArchive ? ["archived" as const] : [])];
}

export function RemoveInteraction({ view, reload }: { view: InteractionView; reload: () => void }) {
  const client = useInteractionClient();
  const [choosing, setChoosing] = useState<Removal | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<readonly string[]>([]);
  const [conflicted, setConflicted] = useState(false);
  const action = useRef<WriteAction | undefined>(undefined);
  const openers = useRef<Partial<Record<Removal, HTMLButtonElement | null>>>({});
  const kinds = allowedKinds(view.interactionActions);
  if (kinds.length === 0) return null;

  function cancel() {
    const kind = choosing;
    setChoosing(undefined);
    setLines([]);
    setConflicted(false);
    action.current = undefined;
    if (kind !== undefined) openers.current[kind]?.focus();
  }

  async function remove(kind: Removal) {
    action.current ??= client.newWriteAction();
    setBusy(true);
    try {
      await client.removeInteraction(action.current, view.id, view.version, kind);
      navigate(INTERACTIONS_PATH);
    } catch (failure) {
      if (!(failure instanceof RecordsProblem)) throw failure;
      setLines(failure.kind === "not_allowed" ? [REMOVAL_WORDS.notAllowed(REMOVAL_WORDS.roleWordOf[kind])] : interactionSaveMessage(failure).lines);
      setConflicted(failure.kind === "conflict");
      // A refusal is final for this click; a retry after an unknown outcome is the same click and keeps its key.
      if (failure.kind !== "unavailable" && failure.kind !== "outcome_unknown" && failure.kind !== "no_answer") action.current = undefined;
    } finally {
      setBusy(false);
    }
  }

  return (
    // `contents` puts the buttons straight into the action bar; the confirm step takes a whole line under them.
    <div data-testid="remove-actions" style={{ display: "contents" }}>
      {kinds.map((kind) => (
        <button key={kind} type="button" style={SECONDARY_BUTTON_STYLE} ref={(element) => { openers.current[kind] = element; }} onClick={() => setChoosing(kind)}>
          {REMOVAL_WORDS.buttonOf[kind]}
        </button>
      ))}
      {choosing !== undefined && (
        <div data-testid="remove-confirm" role="group" aria-label={`Confirm: ${REMOVAL_WORDS.buttonOf[choosing]}`} style={UNDER_THE_BUTTONS}>
          <p>{REMOVAL_WORDS.confirm(REMOVAL_WORDS.roleWordOf[choosing])}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
            <SecondaryButton label={REMOVAL_WORDS.buttonOf[choosing]} onClick={() => void remove(choosing)} disabled={busy} />
            <SecondaryButton label={REMOVAL_WORDS.cancel} onClick={cancel} disabled={busy} />
          </div>
          {lines.length > 0 && <div role="alert">{lines.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}</div>}
          {conflicted && <SecondaryButton label="Reload" onClick={reload} />}
        </div>
      )}
    </div>
  );
}
