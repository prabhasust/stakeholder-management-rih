// The frame one pattern sits in on the style guide (F-050 FR-045, UI-81): its name, the pattern itself, its empty state and,
// where a later feature fills it, the "Filled by F-0NN" note. A pattern that is only a state (a skeleton, an error) has no
// empty state of its own, so `emptyState` is optional.
import type { ReactNode } from "react";
import "../style-guide.css";

interface PatternFrameProps {
  /** The test id suffix: `pattern-<id>`. */
  id: string;
  title: string;
  children: ReactNode;
  /** What the pattern shows with nothing to show. */
  emptyState?: ReactNode;
  /** The features that fill this pattern, for the note. */
  filledBy?: readonly string[];
}

/** "F-021, F-024 and F-030": a list in words. */
function inWords(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function PatternFrame({ id, title, children, emptyState, filledBy }: PatternFrameProps) {
  return (
    <section className="style-guide-pattern" data-testid={`pattern-${id}`} aria-label={title}>
      <h3>{title}</h3>
      <div className="style-guide-pattern-body">{children}</div>
      {emptyState !== undefined && (
        <div className="style-guide-empty">
          <h4>Empty state</h4>
          <div data-testid="pattern-empty">{emptyState}</div>
        </div>
      )}
      {filledBy !== undefined && <p className="style-guide-note">Filled by {inWords(filledBy)}.</p>}
    </section>
  );
}
