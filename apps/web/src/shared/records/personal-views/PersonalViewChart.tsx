// F-027 FR-022 (contracts/dashboards-ui.md section 5): what is said about the chosen view, and its chart: one bar per
// value with its label and number, and the same figures as a table.
import { useEffect, useRef, useState } from "react";
import { SecondaryButton } from "../../components/SecondaryButton";
import { Skeleton } from "../../components/Skeleton";
import { Callout } from "../../theme-components/Callout";
import { Card } from "../../theme-components/Card";
import { StatusBar } from "../../theme-components/StatusBar";
import { problemMessage } from "../problem-messages";
import type { ProblemKind } from "../records-client";
import { countRows, type ChartCounts, type ChartRowPage } from "./chart-counts";
import { problemKindOf, type PersonalViews } from "./usePersonalViews";
import "../records.css";

const TOO_MANY_WORDS = "Too many rows to chart. Narrow the filters.";
const REMOVED_LIST_WORDS = "This list is no longer available";
const REMOVED_VALUES_WORDS = "Some saved filter values are no longer available";

/** Reads one page of the list as it is filtered now, as the values of one column. */
export type ReadChartRows = (column: string, cursor?: string) => Promise<ChartRowPage>;

type Loaded = { forRows: string; counts: ChartCounts } | { forRows: string; problem: ProblemKind };

function ChartTable({ counts }: { counts: Extract<ChartCounts, { tooMany: false }> }) {
  return (
    <div className="list-table-wrap">
      <table className="list-table">
        <thead><tr><th scope="col">Value</th><th scope="col">Rows</th></tr></thead>
        <tbody>{counts.bars.map((bar) => <tr key={bar.value}><th scope="row">{bar.value}</th><td>{bar.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

interface ChartProps {
  column: string;
  label: string;
  /** Changes when the list's rows may have changed: the filters, and the archived choice. */
  rowsKey: string;
  readRows: ReadChartRows;
}

function Chart({ column, label, rowsKey, readRows }: ChartProps) {
  const [loaded, setLoaded] = useState<Loaded>();
  const [asTable, setAsTable] = useState(false);
  const forRows = JSON.stringify([column, rowsKey]);
  // The reader is made anew on every draw of the list; the effect below runs only when the rows or the column change.
  const reader = useRef(readRows);
  reader.current = readRows;

  useEffect(() => {
    let isCurrent = true;
    countRows((cursor) => reader.current(column, cursor)).then(
      (counts) => { if (isCurrent) setLoaded({ forRows, counts }); },
      (problem: unknown) => { if (isCurrent) setLoaded({ forRows, problem: problemKindOf(problem) }); },
    );
    return () => { isCurrent = false; };
  }, [column, forRows]);

  // Figures read for other filters are never shown under these.
  const current = loaded?.forRows === forRows ? loaded : undefined;
  if (current === undefined) return <Card title={label} testId="view-chart"><Skeleton shape="card" rows={3} /></Card>;
  if ("problem" in current) return <Card title={label} testId="view-chart"><p>{problemMessage(current.problem, "read").lines.join(" ")}</p></Card>;
  const { counts } = current;
  if (counts.tooMany) return <Card title={label} testId="view-chart"><p>{TOO_MANY_WORDS}</p></Card>;
  return (
    <Card title={`${label} — ${counts.total} rows`} testId="view-chart"
      aside={<SecondaryButton label={asTable ? "Show as bars" : "Show as table"} onClick={() => setAsTable(!asTable)} />}>
      {asTable
        ? <ChartTable counts={counts} />
        : counts.bars.map((bar) => <StatusBar key={bar.value} label={bar.value} count={bar.count} total={counts.total} tone="neutral" />)}
    </Card>
  );
}

export function PersonalViewChart({ views, rowsKey, readRows }: { views: PersonalViews; rowsKey: string; readRows: ReadChartRows }) {
  const { chosen, listAvailable, openProblem } = views;
  const column = views.chartColumns.find((candidate) => candidate.field === chosen?.chartColumn);
  return (
    <>
      {openProblem !== undefined && <p role="alert">{problemMessage(openProblem, "read").lines.join(" ")}</p>}
      {chosen !== undefined && !listAvailable && <Callout tone="info">{REMOVED_LIST_WORDS}</Callout>}
      {views.someValuesUnavailable && <Callout tone="info">{REMOVED_VALUES_WORDS}</Callout>}
      {listAvailable && column !== undefined && (
        <Chart key={column.field} column={column.field} label={column.label} rowsKey={rowsKey} readRows={readRows} />
      )}
    </>
  );
}
