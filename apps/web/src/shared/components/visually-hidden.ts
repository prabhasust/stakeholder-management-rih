// Text a screen reader reads but the screen does not show (F-013 FR-037, FR-038). The usual clip pattern: the text
// stays in the page's reading order, takes no space, and is not removed the way `display: none` would remove it.
import type { CSSProperties } from "react";

export const VISUALLY_HIDDEN: CSSProperties = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};
