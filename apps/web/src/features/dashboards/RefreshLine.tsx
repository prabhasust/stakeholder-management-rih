// F-027 T042 (FR-008): when the figures were last refreshed, in Canberra time, and a warning when the last try failed.
import { formatDateTime } from "../../shared/format/date-time";
import { Callout } from "../../shared/theme-components/Callout";
import { DASHBOARD_WORDS } from "./dashboard-messages";
import type { DashboardView } from "./reports-client";

export function RefreshLine({ refresh }: { refresh: DashboardView["refresh"] }) {
  const { lastRefreshAt, lastRefreshFailed } = refresh;
  return (
    <>
      <p className="dashboard-note" data-testid="refresh-line">
        {lastRefreshAt === null ? DASHBOARD_WORDS.refreshUnknown : `Figures last refreshed ${formatDateTime(lastRefreshAt)}`}
      </p>
      {lastRefreshFailed && <Callout tone="amber">{DASHBOARD_WORDS.refreshFailed}</Callout>}
    </>
  );
}
