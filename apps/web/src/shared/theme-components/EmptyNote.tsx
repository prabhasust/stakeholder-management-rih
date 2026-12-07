// The designed empty state inside a card (F-051 FR-055; design target panel 1): an icon tile and one sentence on what
// will appear, in a dashed box. It holds no number, record or link.
import type { IconName } from "../components/icon-name";
import { IconTile } from "./IconTile";
import "./theme-components.css";

export function EmptyNote({ icon, text }: { icon: IconName; text: string }) {
  return (
    <div className="empty-note">
      <IconTile icon={icon} />
      <p>{text}</p>
    </div>
  );
}
