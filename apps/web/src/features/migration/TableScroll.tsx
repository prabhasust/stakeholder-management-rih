// F-033 (NFR-005): a box for a wide table. It scrolls sideways when the window is narrow, and a keyboard user can focus it and
// scroll with the arrow keys, so the page itself never scrolls sideways.
import type { ReactNode } from "react";
import "./migration.css";

export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return <div className="migration-table-scroll" role="region" aria-label={label} tabIndex={0}>{children}</div>;
}
