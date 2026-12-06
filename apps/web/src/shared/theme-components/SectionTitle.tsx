// A card's plain bold heading, with an optional link or control on the right (design-system.md 8, version 2).
import type { ReactNode } from "react";
import "./theme-components.css";

export function SectionTitle({ title, id, aside }: { title: string; id?: string; aside?: ReactNode }) {
  return (
    <div className="section-title-row">
      <h2 id={id} className="section-title">{title}</h2>
      {aside}
    </div>
  );
}
