// F-025 T069 (FR-011; contracts/relationship-screens-ui.md UI-02): the three views of the priority screens, "List", "Map" and
// "Heat map", and a link to "Needs attention". The view showing is marked with aria-current; each is a real link.
// Owner, 15 Dec 2026: the look of Home and the capture inbox. `RelationshipControls` puts the views in a panel's header band, as
// one joined switch, with the view's own filters under it, so every priority screen opens the same way.
import type { ReactNode } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { HEAT_MAP_PATH, NEEDS_ATTENTION_PATH, PRIORITY_MAP_ADDRESS, PRIORITY_PATH, type RelationshipPage } from "./relationship-paths";
import "./relationships.css";

const VIEWS: ReadonlyArray<{ page: RelationshipPage; label: string; path: string }> = [
  { page: "list", label: "List", path: PRIORITY_PATH },
  { page: "map", label: "Map", path: PRIORITY_MAP_ADDRESS },
  { page: "heat-map", label: "Heat map", path: HEAT_MAP_PATH },
  { page: "needs-attention", label: "Needs attention", path: NEEDS_ATTENTION_PATH },
];

/** What each view shows, as the band's title. */
const VIEW_TITLES: Record<RelationshipPage, string> = {
  list: "Stakeholders in priority order",
  map: "Power and interest",
  "heat-map": "Relationship status by organisation",
  "needs-attention": "Stakeholders who need a look",
};

export function RelationshipTabs({ current }: { current: RelationshipPage }) {
  return (
    <nav aria-label="Priority views" className="relationship-tabs" data-testid="relationship-tabs">
      {VIEWS.map((view) =>
        view.page === current
          ? <span key={view.page} aria-current="page">{view.label}</span>
          : <InAppLink key={view.page} path={view.path}>{view.label}</InAppLink>)}
    </nav>
  );
}

/** The panel at the top of a priority screen: the band with the views, then the view's filters when it has any. */
export function RelationshipControls({ current, children }: { current: RelationshipPage; children?: ReactNode }) {
  return (
    <div className="theme-card band-card relationship-controls page-home-look">
      <div className="panel-band">
        <span className="panel-band-tile" aria-hidden="true"><Icon name="map" /></span>
        <div className="panel-band-heading">
          <p className="panel-band-area">Priority map</p>
          <h2 className="panel-band-title">{VIEW_TITLES[current]}</h2>
        </div>
        <RelationshipTabs current={current} />
      </div>
      {children}
    </div>
  );
}
