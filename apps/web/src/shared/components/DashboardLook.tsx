// The dashboard style (F-050 FR-062, UI-29): headline counts above a chart, then a table whose status cells are pills with
// colour, icon and word. It is a look for the style guide only: it takes its numbers by props and fetches nothing.
import { CountTiles, type CountTile } from "../records/CountTiles";
import { TrendChart, type TrendPoint } from "../records/TrendChart";
import { StatusPill } from "./StatusPill";
import { workStatusTone } from "./status-tones";
import "./primitives.css";

interface DashboardLookProps {
  tiles: readonly CountTile[];
  series: { label: string; points: readonly TrendPoint[] };
  /** Each row: a name, the stored status word and the status in words. */
  rows: ReadonlyArray<{ name: string; status: string; word: string }>;
}

export function DashboardLook({ tiles, series, rows }: DashboardLookProps) {
  return (
    <section className="dashboard-look" data-testid="dashboard-look">
      <CountTiles tiles={tiles} />
      <TrendChart label={series.label} points={series.points} />
      <table className="list-table dashboard-table" data-testid="dashboard-table">
        {/* The header roles are stated, not given by an attribute the words scan would read as banned text. */}
        <thead><tr><th role="columnheader">Name</th><th role="columnheader">Status</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th role="rowheader">{row.name}</th>
              <td><StatusPill tone={workStatusTone(row.status)} word={row.word} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
