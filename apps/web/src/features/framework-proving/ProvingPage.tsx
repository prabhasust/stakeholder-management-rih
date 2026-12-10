// The page a proving address shows (F-013 DEC-F013-02): its title for the shell's page heading and its content.
// The shell asks for this only when `provingRouteOf` found a proving route, which it does in simulated mode only.
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { Page } from "../../shared/theme-components/Page";
import type { ProvingListTable, ProvingRoute } from "./proving-routes";

// Every proving page is loaded when someone opens one, so the first load of the app stays inside F-010's budget
// (`tests/performance/bundle-size.test.ts`).
const ProvingListPage = lazy(() => import("./ProvingListPage").then((module) => ({ default: module.ProvingListPage })));
const ProvingRecordPage = lazy(() => import("./ProvingRecordPage").then((module) => ({ default: module.ProvingRecordPage })));
const ProvingTimelinePage = lazy(() => import("./ProvingTimelinePage").then((module) => ({ default: module.ProvingTimelinePage })));

/** The shell needs a page's heading before the page itself has arrived, so the headings are here and not with the list. */
const LIST_TITLES: Record<ProvingListTable, string> = { issue: "Framework proving: issues", commitment: "Framework proving: commitments" };

/** A lazily loaded proving page on the themed page frame. */
const loaded = (page: ReactNode) => <Page><Suspense fallback={<LoadingState />}>{page}</Suspense></Page>;

export function provingPage(route: ProvingRoute): { title: string; content: ReactNode } {
  if (route.kind === "timeline") return { title: "Framework proving: timeline", content: loaded(<ProvingTimelinePage />) };
  if (route.kind === "list") return { title: LIST_TITLES[route.table], content: loaded(<ProvingListPage table={route.table} />) };
  return { title: "Framework proving: record", content: loaded(<ProvingRecordPage table={route.table} id={route.id} />) };
}
