// F-027 T042 (FR-001): the views the viewer opens, as tabs. The arrows move along them and Enter opens one.
import type { ReactNode } from "react";
import { Tabs } from "../../shared/components/Tabs";
import { VIEW_NAMES } from "./dashboard-messages";
import type { ViewId } from "./reports-client";

interface ViewTabsProps {
  views: readonly ViewId[];
  view: ViewId;
  onSelect: (view: ViewId) => void;
  children: ReactNode;
}

// Every view is built into this feature, so no tab waits for another feature.
const NO_FEATURES: ReadonlySet<string> = new Set();

export function ViewTabs({ views, view, onSelect, children }: ViewTabsProps) {
  const tabs = views.map((id) => ({ id, label: VIEW_NAMES[id], panel: children }));
  return <Tabs label="Views" tabs={tabs} registered={NO_FEATURES} selectedId={view} onSelect={(id) => onSelect(id as ViewId)} />;
}
