// The tile of FS §9.5 (F-013 FR-035): an icon, a short title and one line, where the whole tile is one link, so the
// target is large and a screen reader hears the title and the line together.
import type { CSSProperties, ReactNode } from "react";
import { InAppLink } from "./InAppLink";

const TILE_STYLE: CSSProperties = {
  display: "block",
  padding: "var(--space-2)",
  color: "var(--color-text)",
  background: "var(--color-surface-alt)",
  borderRadius: "var(--radius-card)",
  textDecoration: "none",
};

// Block lines, so the title and the line sit one under the other and a screen reader hears them as two phrases.
const LINE_STYLE: CSSProperties = { display: "block" };

interface TileProps {
  /** A short type icon or initials. Decorative: the title names the tile. */
  icon: ReactNode;
  /** A short title, for example "Commitments". Shown as text. */
  title: string;
  /** One line under the title, for example "Three due this week". Shown as text. */
  line: string;
  /** The hub address the tile opens. */
  path: string;
}

/** A large link made of an icon, a title and one line. */
export function Tile({ icon, title, line, path }: TileProps) {
  return (
    <InAppLink path={path} style={TILE_STYLE}>
      <span aria-hidden="true" style={LINE_STYLE}>
        {icon}
      </span>
      <strong style={LINE_STYLE}>{title}</strong>
      <span style={LINE_STYLE}>{line}</span>
    </InAppLink>
  );
}
