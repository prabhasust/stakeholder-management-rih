// The page area (F-010 FR-001, FR-003, FR-020): the one `h1` first, then the place F-015 fills with the role filter, then
// the page. The `h1` takes focus on a page change, so a screen reader announces the new page.
import { useEffect, useRef, type ReactNode } from "react";

export function PageArea({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);

  // `title` changes when the page changes; focus follows it (FR-020). Not when the page first opens: the skip link comes
  // first. Comparing with the title already shown (not a "first render" flag) also holds when React runs effects twice.
  const shownTitle = useRef(title);
  useEffect(() => {
    if (shownTitle.current === title) return;
    shownTitle.current = title;
    heading.current?.focus();
  }, [title]);

  return (
    <main id="main-content" tabIndex={-1} className="shell-page-area" data-testid="page-area">
      <h1 ref={heading} tabIndex={-1} data-testid="page-title">{title}</h1>
      <div className="role-filter-place" data-testid="role-filter-place" aria-hidden="true" />
      {children}
    </main>
  );
}
