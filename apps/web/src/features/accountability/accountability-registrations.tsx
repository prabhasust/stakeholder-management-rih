// What the accountability view puts in the shell (F-026 FR-011): the page of the Accountability item. The view has no
// sub-pages; its view and filters are in the address query (accountability-paths.ts). Returns the call that takes it away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage } from "../../shared/shell/feature-pages";

// Loaded when someone opens it, so the first load of the app stays inside F-010's budget.
const AccountabilityScreens = lazy(() => import("./AccountabilityScreens"));

const TITLE = "Accountability";

export function registerAccountabilityPages(): () => void {
  return registerFeaturePage("accountability", {
    ownsSubPaths: false,
    render: () => ({ title: TITLE, content: <Suspense fallback={<LoadingState />}><AccountabilityScreens title={TITLE} /></Suspense> }),
  });
}
