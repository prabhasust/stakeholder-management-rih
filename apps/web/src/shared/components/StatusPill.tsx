// The status pill of FS §9.5 (F-013 FR-035, FR-038; F-050 FR-013; NFR-UX-04): a state shown with a colour, an icon and a
// word together. Each tone has its own icon, so the meaning stays when colour cannot be seen. The colours come from the
// chip component tokens through the `status-pill-<tone>` classes (primitives.css); there is no colour in this file.
import { Icon } from "./Icon";
import type { StatusTone } from "./status-tones";
import "./primitives.css";

interface StatusPillProps {
  /** Which colour and icon the state takes. */
  tone: StatusTone;
  /** The state in words, for example "Open" or "Overdue". Shown as text. */
  word: string;
}

/** A state shown as colour, icon and word together. */
export function StatusPill({ tone, word }: StatusPillProps) {
  return (
    <span className={`chip status-pill status-pill-${tone}`} data-testid="status-pill">
      <Icon name={tone} />
      <span>{word}</span>
    </span>
  );
}
