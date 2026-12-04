// The small icons the shared components put beside a word (F-013 FR-035; FS §9.5, §9.2 "colour is never the only
// signal"). An icon is always paired with a word, so it is hidden from screen readers: the word carries the meaning.
// The icons are text characters, so they take the colour of the text around them and need no image file.

/** The icons the shared components use. */
export type IconName = "lock" | "ai" | "source" | "good" | "steady" | "cooling" | "risk" | "overdue" | "error";

// "︎" asks for the plain text form of a character that could also show as a coloured picture.
const GLYPH: Record<IconName, string> = {
  lock: "\u{1F512}︎", // padlock
  ai: "✦", // four-pointed star
  source: "↗", // arrow pointing up and right: "opens somewhere else"
  good: "✓", // tick
  steady: "●", // filled circle
  cooling: "▼", // triangle pointing down
  risk: "▲", // triangle pointing up
  overdue: "⏱︎", // stopwatch
  error: "⚠︎", // warning sign
};

/**
 * One icon, hidden from screen readers. `data-icon` names it, so a test or a stylesheet can find it.
 * @param name which icon to show
 * @param colour a token colour such as "var(--color-status-risk)"; without it the icon takes the text colour
 */
export function Icon({ name, colour }: { name: IconName; colour?: string }) {
  return (
    <span aria-hidden="true" data-icon={name} style={{ marginRight: "calc(var(--space-unit) * 0.5)", color: colour }}>
      {GLYPH[name]}
    </span>
  );
}
