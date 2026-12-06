// The page a proving address shows (F-013 DEC-F013-02): its title for the shell's page heading and its content.
// The shell asks for this only when `provingRouteOf` found a proving route, which it does in simulated mode only.
import type { ReactNode } from "react";
import { ProvingListPage, PROVING_LISTS } from "./ProvingListPage";
import { ProvingRecordPage } from "./ProvingRecordPage";
import { ProvingTimelinePage } from "./ProvingTimelinePage";
import type { ProvingRoute } from "./proving-routes";

export function provingPage(route: ProvingRoute): { title: string; content: ReactNode } {
  if (route.kind === "timeline") return { title: "Framework proving: timeline", content: <ProvingTimelinePage /> };
  if (route.kind === "list") return { title: PROVING_LISTS[route.table].title, content: <ProvingListPage table={route.table} /> };
  return { title: "Framework proving: record", content: <ProvingRecordPage table={route.table} id={route.id} /> };
}
