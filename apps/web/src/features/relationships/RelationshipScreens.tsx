// Which relationship screen an address shows. This is the one on-demand entry to the priority screens: one entry costs the
// app's first load less than one for each screen (F-010's budget).
import { HeatMapPage } from "./HeatMapPage";
import { NeedsAttentionPage } from "./NeedsAttentionPage";
import { PriorityPage } from "./PriorityPage";
import type { RelationshipPage } from "./relationship-paths";

export default function RelationshipScreens({ page }: { page: RelationshipPage }) {
  if (page === "heat-map") return <HeatMapPage />;
  if (page === "needs-attention") return <NeedsAttentionPage />;
  // The list and the map are one page: it reads the tab from the address itself, so a tab change keeps the filters.
  return <PriorityPage />;
}
