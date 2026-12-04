// The status chip of FS §9.5 (F-013 FR-035, FR-038; NFR-UX-04): a record's state shown with a colour, an icon and a
// word. Each tone has its own icon, so the meaning stays when colour cannot be seen.
import { chipStyle } from "./chip-style";
import { Icon } from "./Icon";

/** The tones F-010's tokens hold a colour for: color.status.good, .steady, .cooling, .risk and color.alert.overdue. */
export type StatusTone = "good" | "steady" | "cooling" | "risk" | "overdue";

const TONE_COLOUR: Record<StatusTone, string> = {
  good: "var(--color-status-good)",
  steady: "var(--color-status-steady)",
  cooling: "var(--color-status-cooling)",
  risk: "var(--color-status-risk)",
  overdue: "var(--color-alert-overdue)",
};

interface StatusChipProps {
  /** Which colour and icon the state takes. */
  tone: StatusTone;
  /** The state in words, for example "Open" or "Overdue". Shown as text. */
  word: string;
}

/** A state shown as colour, icon and word together. */
export function StatusChip({ tone, word }: StatusChipProps) {
  const colour = TONE_COLOUR[tone];
  return (
    <span style={chipStyle(colour)}>
      <Icon name={tone} colour={colour} />
      <span>{word}</span>
    </span>
  );
}
