// F-027 T042 (FR-024, FR-025, NFR-UX-04): the card of an area drawn as a chart, with the same figures as a table one
// press away. An area with no figures shows its empty state instead.
import { useState, type ReactNode } from "react";
import type { IconName } from "../../shared/components/icon-name";
import { Card } from "../../shared/theme-components/Card";
import { GhostButton } from "../../shared/theme-components/GhostButton";
import { AreaEmpty, type AreaEmptyProps } from "./AreaEmpty";
import { FigureButton } from "./FigureButton";
import type { Noun, OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

interface ChartCardProps extends AreaEmptyProps {
  title: string;
  /** The icon beside the title in the card's band. */
  icon: IconName;
  /** The two column headings of the table, for example "State" and "Commitments". */
  columns: readonly [string, string];
  figures: readonly Figure[];
  noun: Noun;
  onOpen: OpenFigure;
  /** The chart of the figures. */
  children: ReactNode;
}

export function ChartCard({ title, icon, columns, figures, noun, onOpen, filtered, onClearFilters, children }: ChartCardProps) {
  const [asTable, setAsTable] = useState(false);
  const toggle = figures.length > 0 && <GhostButton label={asTable ? "Show as chart" : "Show as table"} onClick={() => setAsTable(!asTable)} />;
  const table = (
    <div className="list-table-wrap">
      <table className="list-table" aria-label={title}>
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>
          {figures.map((figure) => (
            <tr key={figure.figureId}>
              <th scope="row">{figure.label}</th>
              <td><FigureButton figure={figure} noun={noun} onOpen={onOpen} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <Card title={title} icon={icon} aside={toggle}>
      {figures.length === 0 && <AreaEmpty filtered={filtered} onClearFilters={onClearFilters} />}
      {figures.length > 0 && (asTable ? table : children)}
    </Card>
  );
}
