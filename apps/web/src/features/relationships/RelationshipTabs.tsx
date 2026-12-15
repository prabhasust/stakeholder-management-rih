// F-025 T069 (FR-011; contracts/relationship-screens-ui.md UI-02): the three views of the priority screens, "List", "Map" and
// "Heat map", and a link to "Needs attention". The view showing is marked with aria-current; each is a real link.
import { InAppLink } from "../../shared/components/InAppLink";
import { HEAT_MAP_PATH, NEEDS_ATTENTION_PATH, PRIORITY_MAP_ADDRESS, PRIORITY_PATH, type RelationshipPage } from "./relationship-paths";
import "./relationships.css";

const VIEWS: ReadonlyArray<{ page: RelationshipPage; label: string; path: string }> = [
  { page: "list", label: "List", path: PRIORITY_PATH },
  { page: "map", label: "Map", path: PRIORITY_MAP_ADDRESS },
  { page: "heat-map", label: "Heat map", path: HEAT_MAP_PATH },
  { page: "needs-attention", label: "Needs attention", path: NEEDS_ATTENTION_PATH },
];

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
