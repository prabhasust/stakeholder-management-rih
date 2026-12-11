// The mark on a role an AI suggested and no person has confirmed yet (F-015 FR-014; design-system.md "Built by F-015"; words W-16 and W-17).
// It is an icon and the visible words "AI suggested", never a colour alone (NFR-UX-04). The words a screen reader says are W-17; they
// describe what the person can do next. It goes once the person confirms, picks another role or removes the row (the caller decides).
import { W16_AI_SUGGESTED, W17_AI_SUGGESTED_SPOKEN } from "../role-lens/role-lens-words";
import { Icon } from "./Icon";
import "./primitives.css";

/** `id` lets the control it describes point at the spoken words with `aria-describedby`. */
export function AiSuggestedMark({ id }: { id?: string }) {
  return (
    <span className="chip chip-ai" data-testid="ai-suggested-mark">
      <Icon name="ai" />
      <span aria-hidden="true">{W16_AI_SUGGESTED}</span>
      <span id={id} className="visually-hidden">{W17_AI_SUGGESTED_SPOKEN}</span>
    </span>
  );
}
