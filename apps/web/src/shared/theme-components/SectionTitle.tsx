// A section heading with a round brand-colour icon badge (F-051 FR-049; design-system.md 8).
import { Icon } from "../components/Icon";
import type { IconName } from "../components/icon-name";
import "./theme-components.css";

export function SectionTitle({ icon, title, id }: { icon: IconName; title: string; id?: string }) {
  return (
    <h2 id={id} className="section-title">
      <span className="icon-badge" aria-hidden="true">
        <Icon name={icon} />
      </span>
      {title}
    </h2>
  );
}
