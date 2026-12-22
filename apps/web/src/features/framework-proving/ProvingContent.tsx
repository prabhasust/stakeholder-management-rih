// The content of a proving page on the themed page frame (F-013 DEC-F013-02). Its own chunk: the shell holds only the headings
// (ProvingPage.tsx), so the proving pages, which exist in simulated mode only, take nothing from the first load of the app.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { Page } from "../../shared/theme-components/Page";
import type { ProvingRoute } from "./proving-routes";

// Every proving page is loaded when someone opens one, so the first load of the app stays inside F-010's budget
// (`tests/performance/bundle-size.test.ts`).
const ProvingListPage = lazy(() => import("./ProvingListPage").then((module) => ({ default: module.ProvingListPage })));
const ProvingRecordPage = lazy(() => import("./ProvingRecordPage").then((module) => ({ default: module.ProvingRecordPage })));
const ProvingTimelinePage = lazy(() => import("./ProvingTimelinePage").then((module) => ({ default: module.ProvingTimelinePage })));

function ProvingPageBody({ route }: { route: ProvingRoute }) {
  if (route.kind === "timeline") return <ProvingTimelinePage />;
  if (route.kind === "list") return <ProvingListPage table={route.table} />;
  return <ProvingRecordPage table={route.table} id={route.id} />;
}

export default function ProvingContent({ route }: { route: ProvingRoute }) {
  return <Page><Suspense fallback={<LoadingState />}><ProvingPageBody route={route} /></Suspense></Page>;
}
