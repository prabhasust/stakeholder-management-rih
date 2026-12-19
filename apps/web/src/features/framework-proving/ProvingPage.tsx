// The page a proving address shows (F-013 DEC-F013-02): its title for the shell's page heading and its content.
// The shell asks for this only when `provingRouteOf` found a proving route, which it does in simulated mode only.
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import type { ProvingListTable, ProvingRoute } from "./proving-routes";

// The content is loaded when someone opens a proving page, so the first load of the app stays inside F-010's budget
// (`tests/performance/bundle-size.test.ts`). F-032 moved the three page imports into ProvingContent.tsx so this file is small.
const ProvingContent = lazy(() => import("./ProvingContent"));

/** The shell needs a page's heading before the page itself has arrived, so the headings are here and not with the list. */
const LIST_TITLES: Record<ProvingListTable, string> = { issue: "Framework proving: issues", commitment: "Framework proving: commitments" };

function titleOf(route: ProvingRoute): string {
  if (route.kind === "timeline") return "Framework proving: timeline";
  return route.kind === "list" ? LIST_TITLES[route.table] : "Framework proving: record";
}

export function provingPage(route: ProvingRoute): { title: string; content: ReactNode } {
  return { title: titleOf(route), content: <Suspense fallback={<LoadingState />}><ProvingContent route={route} /></Suspense> };
}
