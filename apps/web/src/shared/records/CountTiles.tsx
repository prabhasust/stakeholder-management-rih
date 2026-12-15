// The count tiles of a record page (F-050 FR-057, UI-25): at most 4 tiles, each a number and a label on the card surface.
// A tile holds a count or a day count and nothing else. There is no property for a score, grade, rating or probability, so a
// caller cannot pass one: the hub never turns a person into a number (NFR-UX-04). A status tile (overdue, due soon) shows its
// status colour with an icon, and its label is the status word.
import { Icon, type IconName } from "../components/Icon";
import "./records.css";

/** The most tiles a page shows (FR-057). */
export const MOST_TILES = 4;

export interface CountTile {
  /** What is counted, in words. For a status tile it is the status word: "Overdue". */
  label: string;
  number: number;
  /** "days" when the number is a count of days, so the tile reads "12 days". */
  unit?: "days";
  /** Set for a tile that carries a status colour. */
  status?: "overdue" | "due-soon";
  /** Words after the number that say how it was counted: "with the chosen role" (F-015 W-12). */
  note?: string;
}

/** The icon each status takes, so the colour is never the only signal. */
const STATUS_ICON: Record<NonNullable<CountTile["status"]>, IconName> = { overdue: "overdue", "due-soon": "cooling" };

export function CountTiles({ tiles }: { tiles: readonly CountTile[] }) {
  return (
    <div className="count-tiles" data-testid="count-tiles">
      {tiles.slice(0, MOST_TILES).map((tile) => (
        <div key={tile.label} className="count-tile" data-testid="count-tile" data-status={tile.status}>
          <span className="count-tile-number">{tile.unit === "days" ? `${tile.number} days` : tile.number}</span>
          <span className="count-tile-label">
            {tile.status !== undefined && <Icon name={STATUS_ICON[tile.status]} />}
            {tile.label}
          </span>
          {tile.note !== undefined && <span className="count-tile-note" data-testid="count-tile-note">{tile.note}</span>}
        </div>
      ))}
    </div>
  );
}
