// The page a proving address shows (F-013 DEC-F013-02): its title for the shell's page heading and its content.
// The shell asks for this only when `provingRouteOf` found a proving route, which it does in simulated mode only.
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { Page } from "../../shared/theme-components/Page";
import { ProvingListPage, PROVING_LISTS } from "./ProvingListPage";
import type { ProvingRoute } from "./proving-routes";

// The record page is loaded when someone opens one, so the first load of the app stays inside F-010's budget
// (`tests/performance/bundle-size.test.ts`).
const ProvingRecordPage = lazy(() => import("./ProvingRecordPage").then((module) => ({ default: module.ProvingRecordPage })));

export function provingPage(route: ProvingRoute): { title: string; content: ReactNode } {
  if (route.kind === "list") return { title: PROVING_LISTS[route.table].title, content: <Page><ProvingListPage table={route.table} /></Page> };
  const record = <Suspense fallback={<LoadingState />}><ProvingRecordPage table={route.table} id={route.id} /></Suspense>;
  return { title: "Framework proving: record", content: <Page>{record}</Page> };
}
