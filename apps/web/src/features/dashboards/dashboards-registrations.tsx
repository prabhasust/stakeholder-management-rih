// F-027 T041 (CR-F027-04; FR-001): what Dashboards puts in the shell: the page of the Dashboards item, which owns the
// addresses of its views (`/dashboards/<view>`). Returns the call that takes it away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";

// Loaded when someone opens it, so the first load of the app stays inside F-010's budget.
const DashboardsPage = lazy(() => import("./DashboardsPage"));

const ADDRESS = /^\/dashboards(?:\/(executive|board|engager))?\/?$/;

function dashboardsPage(path: string): FeaturePageView {
  const match = ADDRESS.exec(path);
  if (!match) return null;
  const asked = match[1] as "executive" | "board" | "engager" | undefined;
  return { title: "Dashboards", content: <Suspense fallback={<LoadingState />}><DashboardsPage asked={asked} /></Suspense> };
}

export function registerDashboardsPage(): () => void {
  return registerFeaturePage("dashboards", { ownsSubPaths: true, render: dashboardsPage });
}
