// The AI label of FS §9.5 (F-013 FR-035; NFR-AI-06 via FE-16): a small "AI" tag with an icon that sits beside a value
// an AI suggested, until a person confirms the value. After that the value is the person's and the tag goes.
import type { ReactNode } from "react";
import { chipStyle } from "./chip-style";
import { Icon } from "./Icon";

interface AiLabelProps {
  /** True once a person has confirmed the suggested value. */
  isConfirmed: boolean;
  /** The value itself. Text in it is shown as text. */
  children: ReactNode;
}

/** A value, with the "AI" tag beside it while it is still an unconfirmed suggestion. */
export function AiLabel({ isConfirmed, children }: AiLabelProps) {
  return (
    <span>
      {children}
      {!isConfirmed && (
        <span style={{ ...chipStyle("var(--color-ai)"), marginLeft: "var(--space-1)" }}>
          <Icon name="ai" colour="var(--color-ai)" />
          <span>AI</span>
        </span>
      )}
    </span>
  );
}
