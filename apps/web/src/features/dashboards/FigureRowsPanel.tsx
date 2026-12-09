// F-027 T043 (FR-007, FR-025): the rows behind one figure, 25 a page, in a panel over the page. A row links to its record
// where the hub has a page for it (the backend gives no link for a commitment). No person is named.
import { useEffect, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { Skeleton } from "../../shared/components/Skeleton";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { EmptyState } from "../../shared/shell/EmptyState";
import { DetailPanel } from "../../shared/theme-components/DetailPanel";
import { DashboardError } from "./DashboardError";
import { DASHBOARD_WORDS } from "./dashboard-messages";
import type { Figure, FigureRowsPage, ReportsClient, ViewFilters, ViewId } from "./reports-client";
import { RestrictedNote } from "./RestrictedNote";
import { useDashboardRead } from "./useDashboardRead";

interface FigureRowsPanelProps {
  client: ReportsClient;
  view: ViewId;
  filters: ViewFilters;
  figure: Figure;
  /** The control the panel was opened from; it gets the focus back. */
  opener: HTMLElement;
  onClose: () => void;
}

function RowsTable({ rows, label }: { rows: FigureRowsPage["rows"]; label: string }) {
  return (
    <div className="list-table-wrap">
      <table className="list-table" aria-label={label}>
        <thead><tr>{["Label", "Detail", "Open"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid="figure-row">
              <th scope="row">{row.label}</th>
              <td>{row.detail}</td>
              <td>{row.link && <InAppLink path={row.link} accessibleName={`Open ${row.label}`}>Open</InAppLink>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One page of rows with the shared pager. The cursor of each page gone past is kept, so "Previous" can go back. */
function Rows({ client, view, filters, figure }: Pick<FigureRowsPanelProps, "client" | "view" | "filters" | "figure">) {
  const [cursors, setCursors] = useState<string[]>([]);
  const cursor = cursors.at(-1);
  const read = useDashboardRead(`${figure.figureId}:${cursor ?? ""}`, () => client.listFigureRows(view, figure.figureId, filters, cursor));
  if (read.state.status === "loading") return <Skeleton shape="list" rows={6} />;
  if (read.state.status === "failed") return <DashboardError problem={read.state.problem} onTryAgain={read.tryAgain} />;
  const page = read.state.value;
  if (page.rows.length === 0) return <EmptyState text={DASHBOARD_WORDS.nothingToShow} action={null} />;
  return (
    <>
      <RowsTable rows={page.rows} label={figure.label} />
      <ListPager
        words={showingWords(cursors.length + 1, page.pageSize, page.rows.length)}
        hasPrevious={cursors.length > 0}
        hasNext={page.nextCursor !== undefined}
        onPrevious={() => setCursors(cursors.slice(0, -1))}
        onNext={() => setCursors([...cursors, page.nextCursor!])}
      />
    </>
  );
}

export function FigureRowsPanel({ opener, onClose, ...request }: FigureRowsPanelProps) {
  const title = `${request.figure.label} · ${request.figure.count}`;

  // Runs as the panel leaves the page: only then can the control under it take the focus.
  useEffect(() => () => opener.focus(), [opener]);

  return (
    <DetailPanel label={title} overlay onClose={onClose}>
      <h2 className="dashboard-panel-title">{title}</h2>
      <Rows {...request} />
      <RestrictedNote />
    </DetailPanel>
  );
}
