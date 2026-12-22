// What the Briefings feature puts in the shell (F-030 FR-001; CR-F030-05): the page of the Briefings item and the pack pages under it
// (`/briefings/for/<kind>/<id>`). Returns the call that takes it away again.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage } from "../../shared/shell/feature-pages";

// Loaded when someone opens it, so the first load of the app stays inside F-010's budget.
const BriefingScreens = lazy(() => import("./BriefingScreens"));

export function registerBriefingPages(): () => void {
  return registerFeaturePage("briefings", {
    ownsSubPaths: true,
    render: (path) => ({ title: "Briefings", content: <Suspense fallback={<LoadingState />}><BriefingScreens path={path} /></Suspense> }),
  });
}
