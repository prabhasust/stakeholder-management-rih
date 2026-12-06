// A link to another page of the hub (F-013 FR-035): used by Tile, Card's Open link and SourceLink. It is a real link,
// so it can be opened in a new tab and a screen reader calls it a link; a plain click moves the page with F-010's
// `navigate`, so the app is not reloaded. The page that opens asks the backend, which decides whether the user may
// see it (FR-017, FR-020): the link is never the access control.
// A link to a person or an organisation can also open the hover preview card (F-050 FR-016): give it `previewOf`.
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { navigate } from "../shell/routing";
import { PreviewLink } from "./PreviewLink";

interface InAppLinkProps {
  /** The hub address to open, for example a record page's path. Never holds view state (FR-015). */
  path: string;
  /** The link's accessible name, when its visible text alone would not say what it opens. */
  accessibleName?: string;
  style?: CSSProperties;
  /** A class from a stylesheet, for a link that is drawn as a tile or button (F-050: no inline styles). */
  className?: string;
  /** Set on a name that is a person or an organisation: hovering or focusing it opens the preview card. */
  previewOf?: { kind: "person" | "organisation"; id: string };
  children: ReactNode;
}

/** Whether the click asks the browser for a new tab or window, which the browser should handle itself. */
function isNewTabClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;
}

/** A link inside the hub that moves the page without reloading the app. */
export function InAppLink({ path, accessibleName, style, className, previewOf, children }: InAppLinkProps) {
  if (previewOf !== undefined) {
    return <PreviewLink path={path} previewOf={previewOf} accessibleName={accessibleName} style={style} className={className}>{children}</PreviewLink>;
  }

  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (isNewTabClick(event)) return;
    event.preventDefault();
    navigate(path);
  }

  return (
    <a href={path} aria-label={accessibleName} style={style} className={className} onClick={open}>
      {children}
    </a>
  );
}
