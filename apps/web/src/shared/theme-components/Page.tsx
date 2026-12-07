// The body of a page (F-051 FR-051; design-system.md 4): a muted subtitle under the title, the page's actions,
// optional filter pills, then the content in cards. The title itself is the shell's one `h1` (PageArea). On a wide
// screen the stylesheet draws the actions beside that title; in the page's order they stay first, so Tab reaches them
// before the content.
import type { ReactNode } from "react";
import "./theme-components.css";

interface PageProps {
  description?: ReactNode;
  actions?: ReactNode;
  filters?: ReactNode;
  children: ReactNode;
}

export function Page({ description, actions, filters, children }: PageProps) {
  return (
    <div className="theme-page">
      {Boolean(description) && <p className="page-description">{description}</p>}
      {Boolean(actions) && <div className="page-actions">{actions}</div>}
      {filters}
      {children}
    </div>
  );
}
