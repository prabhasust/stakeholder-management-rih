// A link to another page of the hub that never opens a preview card. It is what InAppLink draws when it has no `previewOf`, and
// what the pieces inside the preview card itself use (the trust strip's source link), so the card does not depend on the link
// that opens it. A plain click moves the page with F-010's `navigate`; a click for a new tab is left to the browser.
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { navigate } from "../shell/routing";

interface PlainLinkProps {
  path: string;
  accessibleName?: string;
  style?: CSSProperties;
  className?: string;
  /** A test id, for a screen whose tests must find this link (F-028's `ask-source`). Changes nothing else. */
  testId?: string;
  children: ReactNode;
}

/** Whether the click asks the browser for a new tab or window, which the browser should handle itself. */
function isNewTabClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;
}

export function PlainLink({ path, accessibleName, style, className, testId, children }: PlainLinkProps) {
  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (isNewTabClick(event)) return;
    event.preventDefault();
    navigate(path);
  }

  return (
    <a href={path} aria-label={accessibleName} style={style} className={className} data-testid={testId} onClick={open}>
      {children}
    </a>
  );
}
