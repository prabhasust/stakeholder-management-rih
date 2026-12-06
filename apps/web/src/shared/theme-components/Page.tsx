// The body of a page (F-051 FR-051; design-system.md 4): a header row with a one-line description and the page's
// actions, then the content in cards. The page title itself is the shell's one `h1` (PageArea), so it is not here.
import type { ReactNode } from "react";
import "./theme-components.css";

export function Page({ description, actions, children }: { description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const hasHeader = Boolean(description) || Boolean(actions);
  return (
    <div className="theme-page">
      {hasHeader && (
        <div className="page-header">
          <div className="page-description">{description}</div>
          <div className="page-actions">{actions}</div>
        </div>
      )}
      {children}
    </div>
  );
}
