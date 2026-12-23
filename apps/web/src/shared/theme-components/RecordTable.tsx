// The table a list of records is drawn in: flush in its card, one record a row, each row starting with an icon tile and the
// record's name (owner, 23 Dec 2026; design-system.md 12.7). On a phone the rows stack, so the page never scrolls sideways.
// The caller gives the rows: a `<tr>` that starts with a `NameCell`, then one `<td>` for each other heading. A cell that means
// little without its heading (a date) carries the heading in `data-label`, which a phone shows as a word before the value.
import type { ReactNode } from "react";
import type { IconName } from "../components/icon-name";
import { IconTile } from "./IconTile";
import "../records/records.css";
import "./theme-components.css";
import "./home-look.css";

interface RecordTableProps {
  /** What the table lists, for a screen reader. */
  label: string;
  /** The column headings. The first is the name's. */
  headings: readonly string[];
  testId?: string;
  children: ReactNode;
}

export function RecordTable({ label, headings, testId, children }: RecordTableProps) {
  return (
    <div className="theme-card record-table-card">
      <div className="list-table-wrap">
        <table className="list-table record-table" aria-label={label} data-testid={testId}>
          <thead>
            <tr>
              {headings.map((heading, column) => (
                <th key={heading} scope="col" className={column === 0 ? "record-table-name-heading" : undefined}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

/** The first cell of a row: the record's icon, then its name (a link or a button) with any mark that belongs beside it. */
export function NameCell({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <th scope="row">
      <span className="record-name">
        <IconTile icon={icon} />
        <span className="record-name-words">{children}</span>
      </span>
    </th>
  );
}
