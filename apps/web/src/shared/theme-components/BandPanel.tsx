// A panel whose title sits in a tinted band with a solid icon tile, as Home's blocks do (owner, 23 Dec 2026; design-system.md
// 12.7). A list page starts with one: "Find issues", with the thin filter bar under the band. The caller gives what sits
// under the band; `aside` is a control or link at the end of the band.
import { useId, type ReactNode } from "react";
import { Icon } from "../components/Icon";
import type { IconName } from "../components/icon-name";
import "./theme-components.css";
import "./home-look.css";

interface BandPanelProps {
  /** The small line over the title: the area of the hub the panel belongs to. */
  area: string;
  title: string;
  icon: IconName;
  aside?: ReactNode;
  testId?: string;
  children: ReactNode;
}

export function BandPanel({ area, title, icon, aside, testId, children }: BandPanelProps) {
  const titleId = useId();
  return (
    // `page-home-look` sets the page's panels close together and its buttons to the compact size (theme-components.css).
    <section className="theme-card band-card page-home-look" data-testid={testId} aria-labelledby={titleId}>
      <div className="panel-band">
        <span className="panel-band-tile" aria-hidden="true"><Icon name={icon} /></span>
        <div className="panel-band-heading">
          <p className="panel-band-area">{area}</p>
          <h2 id={titleId} className="panel-band-title">{title}</h2>
        </div>
        {aside !== undefined && <div className="band-panel-aside">{aside}</div>}
      </div>
      {children}
    </section>
  );
}
