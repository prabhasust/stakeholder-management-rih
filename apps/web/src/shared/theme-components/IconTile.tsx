// The pale rounded square holding an outline icon that starts a list row (design-system.md 8). Decorative: the row's
// words say what the row is.
import { Icon } from "../components/Icon";
import type { IconName } from "../components/icon-name";
import "./theme-components.css";

export function IconTile({ icon }: { icon: IconName }) {
  return (
    <span className="icon-tile" aria-hidden="true">
      <Icon name={icon} />
    </span>
  );
}
