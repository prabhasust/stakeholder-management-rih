// The labelled facts of a record inside a card: each label in small muted type over its value, in as many columns as fit
// (owner, 23 Dec 2026; design-system.md 12.7). It is a `dl`, so a screen reader reads each label with its value.
import type { ReactNode } from "react";
import "./home-look.css";

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function FactList({ children }: { children: ReactNode }) {
  return <dl className="fact-list">{children}</dl>;
}
