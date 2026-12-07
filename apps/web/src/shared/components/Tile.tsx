// The tile of FS §9.5 (F-013 FR-035): an icon, a short title and one line, where the whole tile is one link, so the
// target is large and a screen reader hears the title and the line together. Its look is the `tile` class (primitives.css).
import type { ReactNode } from "react";
import { InAppLink } from "./InAppLink";
import "./primitives.css";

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
    <InAppLink path={path} className="tile">
      <span aria-hidden="true" className="tile-line">{icon}</span>
      <strong className="tile-line">{title}</strong>
      {/* A space between the two, so a screen reader hears two phrases even where the stylesheet has not loaded. */}
      {" "}
      <span className="tile-line">{line}</span>
    </InAppLink>
  );
}
