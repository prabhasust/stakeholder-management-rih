// F-027 T042 (FR-001, FR-003 to FR-008, FR-025, FR-048, FR-049; contracts/dashboards-ui.md section 2): the Dashboards
// page. Which views the viewer opens, and every figure, come from the backend; the screen only totals and draws them.
// The "Simulated data" label is the shell's own marker.
import { useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Icon } from "../../shared/components/Icon";
import { Skeleton } from "../../shared/components/Skeleton";
import { Callout } from "../../shared/theme-components/Callout";
import { GhostButton } from "../../shared/theme-components/GhostButton";
import { Page } from "../../shared/theme-components/Page";
import { BoardPackButton } from "./BoardPackButton";
import { DashboardAreas } from "./DashboardAreas";
import { DashboardError, wordsOf } from "./DashboardError";
import { DashboardFilterBar } from "./DashboardFilterBar";
import { DASHBOARD_WORDS, VIEW_NAMES, VIEW_PURPOSES } from "./dashboard-messages";
import { ExportMenu } from "./ExportMenu";
import { FigureRowsPanel } from "./FigureRowsPanel";
import { defaultPeriodWords, filtersOf, isFiltered, todayInCanberra, type FilterChoice } from "./filter-choice";
import { RefreshLine } from "./RefreshLine";
import type { DashboardsAccess, Figure, FilterChoices, ReportsClient, ViewId } from "./reports-client";
import { RestrictedNote } from "./RestrictedNote";
import { useDashboardRead } from "./useDashboardRead";
import { useReportDownload } from "./useReportDownload";
import { useReportsClient } from "./useReportsClient";
import { ViewTabs } from "./ViewTabs";
import "../../shared/records/records.css";
import "./dashboards.css";

/** The figure whose rows are open, and the control to give focus back to when they close. */
interface OpenedRows {
  figure: Figure;
  opener: HTMLElement;
}

function Views({ client, access, firstView }: { client: ReportsClient; access: DashboardsAccess; firstView: ViewId }) {
  const [view, setView] = useState(firstView);
  const [choice, setChoice] = useState<FilterChoice>({});
  const [opened, setOpened] = useState<OpenedRows>();
  const [hasChanged, setHasChanged] = useState(false);
  // Kept from the last reply, so the filters stay usable while the next one is on its way.
  const [choices, setChoices] = useState<FilterChoices>();
  // The hub's default period is a setting; a reply asked for with no period says how long it is.
  const [defaultPeriod, setDefaultPeriod] = useState("Last 12 months");

  const filters = filtersOf(choice, todayInCanberra());
  const filtered = isFiltered(filters);
  const read = useDashboardRead(JSON.stringify([view, filters]), async () => {
    const value = await client.getDashboardView(view, filters);
    setChoices(value.filterChoices);
    if (choice.period === undefined) setDefaultPeriod(defaultPeriodWords(value.filters));
    return value;
  });
  const downloads = useReportDownload();

  // A failed download belonged to the view and filters it was asked for, so a change takes its message away.
  const change = (next: FilterChoice) => { setChoice(next); setHasChanged(true); downloads.clearProblem(); };
  const clearFilters = () => change({});
  // Whose records a view starts with differs between views, so the owner choice does not travel.
  const openView = (next: ViewId) => { setView(next); change({ ...choice, owner: undefined }); };
  const openRows = (figure: Figure) => setOpened({ figure, opener: document.activeElement as HTMLElement });

  const offersBoardPack = view === "board" && access.mayProduceBoardPack;
  const actions = (access.mayExport || offersBoardPack) && (
    <>
      {access.mayExport && (
        <ExportMenu isBusy={downloads.busy === "export"}
          onChoose={(format) => void downloads.download("export", () => client.exportDashboardView(view, format, filters))} />
      )}
      {offersBoardPack && (
        <BoardPackButton isBusy={downloads.busy === "board-pack"}
          onPress={() => void downloads.download("board-pack", () => client.produceBoardPack(filters))} />
      )}
    </>
  );

  return (
    // Owner, 15 Dec 2026: the look of Home and the capture inbox. The filters sit in one panel under a header band, with
    // what they show stated at its foot; every area card has its title in a band (`band-cards`).
    <div className="dashboards-page band-cards">
      <Page description={VIEW_PURPOSES[view]} actions={actions}>
        <ViewTabs views={access.views} view={view} onSelect={openView}>
          <div className="dashboard-view">
            {downloads.problem && <Callout tone="amber">{wordsOf(downloads.problem).words}</Callout>}
            <div className="theme-card band-card dashboard-controls">
              <div className="panel-band">
                <span className="panel-band-tile" aria-hidden="true"><Icon name="dashboards" /></span>
                <div className="panel-band-heading">
                  <p className="panel-band-area">{VIEW_NAMES[view]} view</p>
                  <h2 className="panel-band-title">Filter the figures</h2>
                </div>
              </div>
              <DashboardFilterBar view={view} choice={choice} choices={choices} defaultPeriod={defaultPeriod} onChange={change} />
              {read.state.status === "ready" && (
                <div className="dashboard-controls-foot">
                  <div className="dashboard-statement">
                    <p data-testid="filter-statement">{read.state.value.filters.statement}</p>
                    {filtered && <GhostButton label="Clear filters" onClick={clearFilters} />}
                  </div>
                  <div className="dashboard-notes">
                    <RefreshLine refresh={read.state.value.refresh} />
                    <RestrictedNote />
                  </div>
                </div>
              )}
            </div>
            {read.state.status === "ready" && (
              <DashboardAreas value={read.state.value} filtered={filtered} onClearFilters={clearFilters} onOpen={openRows} />
            )}
            {read.state.status === "loading" && <Skeleton shape="list" rows={8} />}
            {read.state.status === "failed" && <DashboardError problem={read.state.problem} onTryAgain={read.tryAgain} />}
            <p role="status" className="visually-hidden">{hasChanged && read.state.status === "ready" ? "Dashboard updated" : ""}</p>
          </div>
        </ViewTabs>
        {opened && (
          <FigureRowsPanel client={client} view={view} filters={filters} figure={opened.figure} opener={opened.opener}
            onClose={() => setOpened(undefined)} />
        )}
      </Page>
    </div>
  );
}

/** `asked` is the view the address names; without one the viewer lands on their own. */
export default function DashboardsPage({ asked }: { asked?: ViewId }) {
  const client = useReportsClient();
  const access = useDashboardRead("dashboards-access", client.getDashboardsAccess);
  if (access.state.status === "loading") return <Skeleton shape="card" rows={3} />;
  if (access.state.status === "failed") return <DashboardError problem={access.state.problem} onTryAgain={access.tryAgain} />;
  const view = asked ?? access.state.value.landingView;
  // A view the viewer does not open shows no frame; the backend refuses a direct call in any case (FR-001).
  if (!access.state.value.views.includes(view)) return <ErrorState message={DASHBOARD_WORDS.notAllowed} />;
  return <Views client={client} access={access.state.value} firstView={view} />;
}
