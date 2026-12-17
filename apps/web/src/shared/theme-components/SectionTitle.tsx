// A card's plain bold heading, with an optional link or control on the right (design-system.md 8, version 2). An optional
// icon sits before the title, in a small tinted tile (owner, 15 Dec 2026: the look of Home's blocks).
import type { ReactNode } from "react";
import { Icon } from "../components/Icon";
import type { IconName } from "../components/icon-name";
import "./theme-components.css";

export function SectionTitle({ title, id, aside, icon }: { title: string; id?: string; aside?: ReactNode; icon?: IconName }) {
  return (
    <div className="section-title-row">
      {icon === undefined ? <h2 id={id} className="section-title">{title}</h2> : (
        // An icon goes with its title on the left, so the row's spread keeps the control on the right.
        <span className="section-title-lead">
          <span className="section-title-icon" aria-hidden="true"><Icon name={icon} /></span>
          <h2 id={id} className="section-title">{title}</h2>
        </span>
      )}
      {aside}
    </div>
  );
}
