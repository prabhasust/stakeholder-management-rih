// The record page's action bar (F-013 FR-017, FR-043): only the actions the backend listed in the record's
// `allowedActions` are shown, so a view-only user never sees Edit or Export. "Why can I see this?" follows the actions,
// and only when a feature has filled it. Each action's door decides again on the server.
import type { ReactNode } from "react";
import { SecondaryButton } from "../components/SecondaryButton";
import "./records.css";

/** F-006's actions (contract Action). */
export type RecordActionKind = "view" | "create" | "edit" | "approve" | "export" | "delete";

export interface RecordAction {
  id: string;
  label: string;
  /** The action the backend must allow on this record for the button to show. */
  action: RecordActionKind;
  run: () => void;
}

/** The actions the record's `allowedActions` hold, in the order given. */
export function allowedRecordActions(actions: readonly RecordAction[], allowed: readonly string[]): RecordAction[] {
  return actions.filter((candidate) => allowed.includes(candidate.action));
}

export function ActionBar({ actions, whyCanISeeThis }: { actions: readonly RecordAction[]; whyCanISeeThis?: ReactNode }) {
  return (
    <div className="action-bar">
      <div data-testid="record-actions" className="action-bar-buttons">
        {actions.map((action) => <SecondaryButton key={action.id} label={action.label} onClick={action.run} />)}
      </div>
      {whyCanISeeThis !== undefined && whyCanISeeThis !== null && (
        <div data-testid="why-can-i-see-this">{whyCanISeeThis}</div>
      )}
    </div>
  );
}
