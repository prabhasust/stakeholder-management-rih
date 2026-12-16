// F-030 T032 (FR-010, FR-013, NFR-UX-04; contracts/briefing-page-ui.md section 5): a line an AI wrote, set apart from the lines that come
// from records. While it is a draft it shows the AI icon and the word "AI" and the three actions Confirm, Edit and Remove; once confirmed
// it says "AI, confirmed" and has no actions. The state is always in words, never colour alone. Editing happens in the parent, which
// swaps this row for its own text box, so this part holds no state about the text.
import type { ReactNode } from "react";
import { AiLabel } from "../components/AiLabel";
import { SecondaryButton } from "../components/SecondaryButton";
import "./doc-parts.css";

export type AiRowState = "ai-draft" | "ai-edited" | "ai-confirmed";

interface AiDraftRowProps {
  text: string;
  state: AiRowState;
  /** The row's numbered citations, drawn after the text. */
  citations?: ReactNode;
  onConfirm?: () => void;
  onEdit?: () => void;
  onRemove?: () => void;
  /** True while a request for this row is in flight, so a second one cannot start. */
  busy?: boolean;
}

export function AiDraftRow({ text, state, citations, onConfirm, onEdit, onRemove, busy = false }: AiDraftRowProps) {
  const confirmed = state === "ai-confirmed";
  return (
    <li className="ai-draft-row" data-state={state}>
      <p className="ai-draft-text">
        {confirmed ? <span className="ai-draft-word">AI, confirmed</span> : <AiLabel isConfirmed={false}>{null}</AiLabel>}
        {" "}{text}{" "}{citations}
      </p>
      {!confirmed && (
        <div className="ai-draft-actions">
          <SecondaryButton label="Confirm" name="Confirm AI statement" onClick={() => onConfirm?.()} disabled={busy} />
          <SecondaryButton label="Edit" name="Edit AI statement" onClick={() => onEdit?.()} disabled={busy} />
          <SecondaryButton label="Remove" name="Remove AI statement" onClick={() => onRemove?.()} disabled={busy} />
        </div>
      )}
    </li>
  );
}
