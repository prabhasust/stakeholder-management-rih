// What the data quality feature puts in the shell (F-031 T068, CR-F031-08): the page of the "Data quality" navigation item. Returns the call
// that takes it away. The page loads when someone opens it, so the first load stays inside F-010's budget.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage } from "../../shared/shell/feature-pages";

const DataQualityPage = lazy(() => import("./DataQualityPage"));

export function registerDataQualityPages(): () => void {
  return registerFeaturePage("data-quality", {
    ownsSubPaths: false,
    render: () => ({ title: "Data quality", content: <Suspense fallback={<LoadingState />}><DataQualityPage /></Suspense> }),
  });
}
