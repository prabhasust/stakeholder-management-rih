// The parts of one list row (design-system.md 8): an icon tile, a title over a muted second line, then whatever the
// list shows on the right (chips, owner, status). The caller owns the row element, so it can be a list item or a link.
import type { ReactNode } from "react";
import type { IconName } from "../components/icon-name";
import { IconTile } from "./IconTile";
import "./theme-components.css";

interface ListRowProps {
  icon: IconName;
  title: ReactNode;
  secondary?: ReactNode;
  children?: ReactNode;
}

export function ListRow({ icon, title, secondary, children }: ListRowProps) {
  return (
    <>
      <IconTile icon={icon} />
      <div className="list-row-text">
        <div className="list-row-title">{title}</div>
        {secondary !== undefined && <div className="list-row-secondary">{secondary}</div>}
      </div>
      {children !== undefined && <div className="list-row-aside">{children}</div>}
    </>
  );
}
