// "Soft delete" and "Archive" on an interaction's page, each with a confirm step (F-016 UI-04; FR-035).
// - A button is shown only when the door's hint says the user may (`maySoftDelete`, `mayArchive`); the door decides again.
// - The confirm step says what removing does and who can restore it, with the kind's button and "Cancel". Cancel changes
//   nothing and gives focus back to the button that opened the step.
// - One click on the kind's button is one user action: one Idempotency-Key, which a retry of the same click reuses.
//   Soft delete and Archive each have their own key, so one is never sent as a retry of the other.
// - A refusal says who can do it (M-18) or the save words; the page stays. After a conflict (M-09) "Reload" reads the
//   interaction again. Success goes to the Interactions page, because the interaction has no page of its own any more.
import { useRef, useState } from "react";
import { SecondaryButton, SECONDARY_BUTTON_CLASS } from "../../shared/components/SecondaryButton";
import "./interactions.css";
import { RecordsProblem, type WriteAction } from "../../shared/records/records-client";
import { navigate } from "../../shared/shell/routing";
import { UNDER_THE_BUTTONS } from "./action-bar-layout";
import { mayHaveBeenApplied, type InteractionView, type Removal } from "./interaction-client";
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
  const actions = useRef<Partial<Record<Removal, WriteAction>>>({});
  const openers = useRef<Partial<Record<Removal, HTMLButtonElement | null>>>({});
  const kinds = allowedKinds(view.interactionActions);
  if (kinds.length === 0) return null;

  /** Opens the confirm step of one kind (or closes it), without what the other kind's try said. */
  function choose(kind: Removal | undefined) {
    setChoosing(kind);
    setLines([]);
    setConflicted(false);
  }

  function cancel() {
    const kind = choosing;
    choose(undefined);
    if (kind === undefined) return;
    delete actions.current[kind];
    openers.current[kind]?.focus();
  }

  async function remove(kind: Removal) {
    const action = (actions.current[kind] ??= client.newWriteAction());
    setBusy(true);
    try {
      await client.removeInteraction(action, view.id, view.version, kind);
      navigate(INTERACTIONS_PATH);
    } catch (failure) {
      if (!(failure instanceof RecordsProblem)) throw failure;
      setLines(failure.kind === "not_allowed" ? [REMOVAL_WORDS.notAllowed(REMOVAL_WORDS.roleWordOf[kind])] : interactionSaveMessage(failure).lines);
      setConflicted(failure.kind === "conflict");
      // A refusal is final for this click; a retry after an unknown outcome is the same click and keeps its key.
      if (!mayHaveBeenApplied(failure.kind)) delete actions.current[kind];
    } finally {
      setBusy(false);
    }
  }

  return (
    // `contents` puts the buttons straight into the action bar; the confirm step takes a whole line under them.
    <div data-testid="remove-actions" style={{ display: "contents" }}>
      {kinds.map((kind) => (
        <button key={kind} type="button" className={SECONDARY_BUTTON_CLASS} ref={(element) => { openers.current[kind] = element; }} onClick={() => choose(kind)}>
          {REMOVAL_WORDS.buttonOf[kind]}
        </button>
      ))}
      {choosing !== undefined && (
        <div data-testid="remove-confirm" className="interaction-remove-confirm" role="group" aria-label={`Confirm: ${REMOVAL_WORDS.buttonOf[choosing]}`} style={UNDER_THE_BUTTONS}>
          <p>{REMOVAL_WORDS.confirm(REMOVAL_WORDS.roleWordOf[choosing])}</p>
          <div className="interaction-row">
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
