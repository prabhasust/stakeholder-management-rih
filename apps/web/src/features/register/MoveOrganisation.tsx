// Moving an organisation under another (F-014 FR-019; UI-04): the "Move" action and its dialog.
//   - The dialog lists only the organisations the user may open, from the list door with `kind=organisation`, less the
//     organisation itself and the units below it (the tree says which they are). The door checks again, and refuses a
//     move under itself or one of its own units (UI-07).
//   - Saving is one change of the organisation's parent on the version the page read (If-Match), as one user action
//     through F-013's `useSave`. On success the page is read again. A move changes the parent only: the units and
//     people stay under the organisation.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useSave } from "../../shared/records/useSave";
import type { TreeView } from "./register-client";
import { registerSaveMessage } from "./register-messages";
import { useRegisterClient } from "./register-session";

/** The most organisations the dialog reads: 10 pages of 100. */
const MAX_PAGES = 10;

interface Choice { id: string; name: string }

/** The ids of the organisation and every unit below it, from its tree. */
function idsOfTree(node: TreeView["descendants"]): string[] {
  return [node.id, ...node.children.flatMap(idsOfTree)];
}

export interface MoveOrganisationProps {
  id: string;
  /** The organisation's version, sent as If-Match. */
  version: string;
  /** Reads the page again after a move. */
  onChanged: () => void;
}

function MoveDialog({ id, version, onChanged, onClose }: MoveOrganisationProps & { onClose: () => void }) {
  const client = useRegisterClient();
  const { state, save } = useSave();
  const headingId = useId();
  const [choices, setChoices] = useState<Choice[] | undefined>(undefined);
  const [readFailed, setReadFailed] = useState(false);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const [refusal, setRefusal] = useState<readonly string[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    (async () => {
      // The units below are left out; when the tree cannot be read, only the organisation itself is, and the door decides.
      const own = new Set<string>([id]);
      try { idsOfTree((await client.getOrganisationTree(id)).descendants).forEach((unit) => own.add(unit)); } catch { /* the door still refuses */ }
      const read: Choice[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const cards = await client.listStakeholders({ kind: "organisation", pageSize: 100, cursor });
        read.push(...cards.cards.filter((card) => !own.has(card.id)).map((card) => ({ id: card.id, name: card.displayName === "" ? "Unnamed organisation" : card.displayName })));
        cursor = cards.nextCursor ?? undefined;
        if (cursor === undefined) break;
      }
      if (current) setChoices(read);
    })().catch(() => { if (current) setReadFailed(true); });
    return () => { current = false; };
  }, [client, id]);

  // Escape closes the dialog wherever focus is (UI-08): the button that opened it is gone, so focus may be on the page.
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function move() {
    if (chosen === undefined || state.saving) return;
    const write = { method: "PATCH" as const, path: `/organisations/${id}`, body: { parentOrganisation: chosen }, ifMatch: version };
    const results = await save([{
      id: "updateOrganisation", label: "Parent organisation", value: JSON.stringify(write),
      send: async (idempotencyKey) => { await client.sendWrite({ idempotencyKey }, write); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      setRefusal(registerSaveMessage({ kind: failed.kind, field: failed.field }, "updateOrganisation", { underOwnUnit: false }).lines);
    } else if (results !== undefined) {
      onClose();
      onChanged();
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby={headingId} data-testid="move-dialog"
      style={{ border: "1px solid var(--color-border)", padding: "var(--space-2)", display: "flex", flexDirection: "column", gap: "var(--space-1)", maxWidth: "100%" }}>
      <h4 id={headingId} style={{ margin: 0 }}>Move under another organisation</h4>
      {choices === undefined && !readFailed && <p>Loading organisations</p>}
      {readFailed && <p role="alert">The hub could not list organisations. Close this and try again.</p>}
      {choices !== undefined && (
        <ul role="listbox" aria-label="Organisations" style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: "16rem", overflowY: "auto" }}>
          {choices.map((choice) => {
            const selected = chosen === choice.id;
            return (
              <li key={choice.id} role="option" aria-selected={selected} tabIndex={0}
                onClick={() => setChosen(choice.id)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setChosen(choice.id); } }}
                style={{ padding: "var(--space-1)", cursor: "pointer", fontWeight: selected ? "bold" : undefined }}>
                {choice.name}
                {/* Said in words, not by weight alone (UI-08). */}
                {selected && <span> (chosen)</span>}
              </li>
            );
          })}
        </ul>
      )}
      {refusal && (
        <div role="alert" data-testid="move-problem">
          {refusal.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
        </div>
      )}
      <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
        <button type="button" onClick={() => { void move(); }} disabled={chosen === undefined || state.saving}>{state.saving ? "Saving" : "Save"}</button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={state.saving} />
      </div>
    </div>
  );
}

/** The "Move" button of an organisation's page and, once pressed, its dialog. */
export function MoveOrganisation(props: MoveOrganisationProps) {
  const [open, setOpen] = useState(false);
  return open
    ? <MoveDialog {...props} onClose={() => setOpen(false)} />
    : <SecondaryButton label="Move" onClick={() => setOpen(true)} />;
}
