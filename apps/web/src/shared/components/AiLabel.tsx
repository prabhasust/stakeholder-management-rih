// The AI label of FS §9.5 (F-013 FR-035; NFR-AI-06 via FE-16): a small "AI" tag with an icon that sits beside a value
// an AI suggested, until a person confirms the value. After that the value is the person's and the tag goes.
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import "./primitives.css";

interface AiLabelProps {
  /** True once a person has confirmed the suggested value. */
  isConfirmed: boolean;
  /** The value itself. Text in it is shown as text. */
  children: ReactNode;
  /** A test id for the tag, for a screen whose tests must find it (F-028's `ask-ai-label`). Changes nothing else. */
  tagTestId?: string;
  /** The words of the tag. CR-F020-07: capture review says "AI suggested". Every other screen keeps "AI". */
  words?: string;
}

/** A value, with the "AI" tag beside it while it is still an unconfirmed suggestion. */
export function AiLabel({ isConfirmed, children, tagTestId, words = "AI" }: AiLabelProps) {
  return (
    <span>
      {children}
      {!isConfirmed && (
        <span className="chip chip-ai" data-testid={tagTestId}>
          <Icon name="ai" />
          <span>{words}</span>
        </span>
      )}
    </span>
  );
}
