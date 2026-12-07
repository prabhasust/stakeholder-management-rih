// A link to another page of the hub (F-013 FR-035): used by Tile, Card's Open link and SourceLink. It is a real link,
// so it can be opened in a new tab and a screen reader calls it a link; a plain click moves the page with F-010's
// `navigate`, so the app is not reloaded. The page that opens asks the backend, which decides whether the user may
// see it (FR-017, FR-020): the link is never the access control.
// A link to a person or an organisation can also open the hover preview card (F-050 FR-016): give it `previewOf`.
import type { CSSProperties, ReactNode } from "react";
import { PlainLink } from "./PlainLink";
import { PreviewLink } from "./PreviewLink";

interface InAppLinkProps {
  /** The hub address to open, for example a record page's path. Never holds view state (FR-015). */
  path: string;
  /** The link's accessible name, when its visible text alone would not say what it opens. */
  accessibleName?: string;
  style?: CSSProperties;
  /** A class from a stylesheet, for a link that is drawn as a tile or button (F-050: no inline styles). */
  className?: string;
  /** A test id, for a screen whose tests must find this link (F-028's `ask-source`). Changes nothing else. */
  testId?: string;
  /** Set on a name that is a person or an organisation: hovering or focusing it opens the preview card. */
  previewOf?: { kind: "person" | "organisation"; id: string };
  children: ReactNode;
}

/** A link inside the hub that moves the page without reloading the app. */
export function InAppLink({ previewOf, ...link }: InAppLinkProps) {
  return previewOf === undefined ? <PlainLink {...link} /> : <PreviewLink {...link} previewOf={previewOf} />;
}
