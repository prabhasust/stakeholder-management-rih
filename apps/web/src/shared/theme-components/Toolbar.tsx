// The row of search, filters and view controls above a list (design-system.md 8). It only lays its children out.
import type { ReactNode } from "react";
import "./theme-components.css";

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="toolbar">{children}</div>;
}
