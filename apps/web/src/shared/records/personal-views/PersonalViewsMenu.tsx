// F-027 FR-021 (contracts/dashboards-ui.md section 5): the "Views" menu of a list: the user's own views by name, then
// "Save current filters…", and for the chosen view "Rename…" and "Delete". A role that keeps no views sees no menu.
import { useId, useState } from "react";
import { SECONDARY_BUTTON_CLASS, SecondaryButton } from "../../components/SecondaryButton";
import { useMenuButton } from "../../components/useMenuButton";
import { ModalCard } from "../../theme-components/ModalCard";
import { problemMessage } from "../problem-messages";
import { SaveViewDialog } from "./SaveViewDialog";
import { problemKindOf, type PersonalViews } from "./usePersonalViews";
import "../records.css";

type Dialog = "save" | "rename" | "delete";
const DELETE_HEADING_ID = "delete-view-heading";

function DeleteViewDialog({ name, onDelete, onClose }: { name: string; onDelete: () => Promise<void>; onClose: () => void }) {
  const [failureLines, setFailureLines] = useState<string[]>();

  const confirm = () => onDelete().then(onClose, (problem: unknown) => setFailureLines(problemMessage(problemKindOf(problem), "save").lines));

  return (
    <ModalCard labelledBy={DELETE_HEADING_ID} testId="delete-view-dialog" onClose={onClose}>
      <h2 id={DELETE_HEADING_ID}>Delete the view '{name}'?</h2>
      <p>This cannot be undone.</p>
      {failureLines && <div role="alert">{failureLines.map((line) => <p key={line}>{line}</p>)}</div>}
      <div className="view-dialog-buttons">
        <SecondaryButton label="Cancel" onClick={onClose} />
        <button type="button" className="button-primary" onClick={() => { void confirm(); }}>Delete</button>
      </div>
    </ModalCard>
  );
}

export function PersonalViewsMenu({ views }: { views: PersonalViews }) {
  const menuId = useId();
  const { isOpen, toggle, close, buttonRef, menuRef, onKeyDown } = useMenuButton();
  const [dialog, setDialog] = useState<Dialog>();
  const { chosen, loadProblem, listAvailable } = views;

  if (loadProblem === "not_allowed" || (views.views === undefined && loadProblem === undefined)) return null;
  if (views.views === undefined) return <p className="list-words">Your saved views could not be loaded.</p>;

  // Focus goes to the button first, so a dialog gives it back there when it closes.
  const pick = (act: () => void) => () => {
    close();
    act();
  };

  return (
    <div className="more-actions views-menu">
      <button ref={buttonRef} type="button" className={SECONDARY_BUTTON_CLASS} aria-haspopup="menu" aria-expanded={isOpen}
        aria-controls={menuId} onClick={toggle}>
        Views
      </button>
      {isOpen && (
        <ul ref={menuRef} role="menu" id={menuId} className="panel-list" onKeyDown={onKeyDown} aria-label="Views">
          {views.views.map((view) => (
            <li key={view.id} role="none">
              <button type="button" role="menuitemradio" aria-checked={view.id === chosen?.id} onClick={pick(() => { void views.open(view); })}>
                {view.name}
              </button>
            </li>
          ))}
          {listAvailable && (
            <li role="none"><button type="button" role="menuitem" onClick={pick(() => setDialog("save"))}>Save current filters…</button></li>
          )}
          {chosen !== undefined && listAvailable && (
            <li role="none"><button type="button" role="menuitem" onClick={pick(() => setDialog("rename"))}>Rename…</button></li>
          )}
          {chosen !== undefined && (
            <li role="none"><button type="button" role="menuitem" onClick={pick(() => setDialog("delete"))}>Delete</button></li>
          )}
        </ul>
      )}
      {dialog === "save" && (
        <SaveViewDialog title="Save current filters" chartColumns={views.chartColumns} onSave={views.save} onClose={() => setDialog(undefined)} />
      )}
      {dialog === "rename" && chosen !== undefined && (
        <SaveViewDialog title="Rename view" initialName={chosen.name} initialColumn={chosen.chartColumn} chartColumns={views.chartColumns}
          onSave={views.rename} onClose={() => setDialog(undefined)} />
      )}
      {dialog === "delete" && chosen !== undefined && (
        <DeleteViewDialog name={chosen.name} onDelete={views.remove} onClose={() => setDialog(undefined)} />
      )}
    </div>
  );
}
