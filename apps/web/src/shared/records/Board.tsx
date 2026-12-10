// A board of columns of cards (F-021 FR-019, FR-021; built from F-050's primitives). The caller gives the columns in the order
// to show and each card's words; the board draws the heading with its total, the cards, "None" for a column with none, and
// "Show all <n> in the table" for a column that holds more than it shows. It knows nothing of what a card is, so the next work
// record that wants a board draws the same one. At 768 px and under the columns stack, each with its heading (records.css).
import type { KeyboardEvent, ReactNode } from "react";
import { SecondaryButton } from "../components/SecondaryButton";
import "./records.css";

export interface BoardColumnData<Card> {
  id: string;
  title: string;
  /** Everything the column holds, which may be more than the cards shown. */
  total: number;
  cards: readonly Card[];
}

interface BoardProps<Card> {
  columns: readonly BoardColumnData<Card>[];
  cardId: (card: Card) => string;
  renderCard: (card: Card) => ReactNode;
  /** The card's own controls, drawn beside it (for example its "Move to…" menu). Leave out for a card with none. */
  cardControls?: (card: Card, columnId: string) => ReactNode;
  /** Called with the column's id when "Show all <n> in the table" is chosen. The button is drawn only when this is given. */
  onShowAll?: (columnId: string) => void;
  /** Whether this card may be dragged to another column. A card that may not has no drag handle and cannot be picked up. */
  canDrag?: (card: Card) => boolean;
  /** Called when a card is dropped on a column other than the one it is in. Whether the move is allowed is the caller's to say. */
  onDropCard?: (cardId: string, fromColumnId: string, toColumnId: string) => void;
  /** The column heading. Leave out for the name and the number, "Open (6)"; F-026 says the number in words. */
  headingOf?: (column: BoardColumnData<Card>) => string;
  /** What an empty column shows. Leave out for "None"; F-026 says why its Closed column is empty. */
  emptyOf?: (column: BoardColumnData<Card>) => ReactNode;
}

/** What a dragged card carries: its id and the column it came from, so a drop knows both. */
const DRAG_TYPE = "application/x-board-card";

const CARD = '[data-testid="board-card"]';
const COLUMN = '[data-testid="board-column"]';

/** Arrow keys move focus between the cards: up and down in a column, left and right to the next column that holds a card. */
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const card = event.target as HTMLElement;
  if (!card.matches(CARD) || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  const column = card.closest(COLUMN)!;
  const index = [...column.querySelectorAll<HTMLElement>(CARD)].indexOf(card);
  let next: HTMLElement | undefined;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    next = [...column.querySelectorAll<HTMLElement>(CARD)][index + (event.key === "ArrowUp" ? -1 : 1)];
  } else {
    const columns = [...event.currentTarget.querySelectorAll<HTMLElement>(COLUMN)];
    const step = event.key === "ArrowLeft" ? -1 : 1;
    for (let at = columns.indexOf(column as HTMLElement) + step; at >= 0 && at < columns.length && next === undefined; at += step) {
      const cards = [...columns[at].querySelectorAll<HTMLElement>(CARD)];
      next = cards[Math.min(index, cards.length - 1)];
    }
  }
  if (next !== undefined) {
    event.preventDefault();
    next.focus();
  }
}

export function Board<Card>({ columns, cardId, renderCard, cardControls, onShowAll, canDrag, onDropCard, headingOf, emptyOf }: BoardProps<Card>) {
  return (
    <div className="board" data-testid="board" onKeyDown={moveFocus}>
      {columns.map((column) => (
        <section key={column.id} className="board-column" data-testid="board-column" data-column={column.id} aria-label={column.title}
          onDragOver={onDropCard === undefined ? undefined : (event) => event.preventDefault()}
          onDrop={onDropCard === undefined ? undefined : (event) => {
            event.preventDefault();
            const carried = event.dataTransfer.getData(DRAG_TYPE);
            const [id, from] = carried.split("|");
            if (id && from && from !== column.id) onDropCard(id, from, column.id);
          }}>
          <h3 className="board-heading">{headingOf ? headingOf(column) : `${column.title} (${column.total})`}</h3>
          {column.cards.length === 0
            ? (emptyOf?.(column) ?? <p className="board-empty">None</p>)
            : (
              <ul className="board-cards">
                {column.cards.map((card) => (
                  <li key={cardId(card)} className="board-card" data-testid="board-card" data-card-id={cardId(card)} tabIndex={0}
                    draggable={canDrag?.(card) === true}
                    onDragStart={canDrag?.(card) === true ? (event) => event.dataTransfer.setData(DRAG_TYPE, `${cardId(card)}|${column.id}`) : undefined}>
                    {renderCard(card)}
                    {cardControls?.(card, column.id)}
                  </li>
                ))}
              </ul>
            )}
          {onShowAll !== undefined && column.total > column.cards.length && (
            <SecondaryButton label={`Show all ${column.total} in the table`} onClick={() => onShowAll(column.id)} />
          )}
        </section>
      ))}
    </div>
  );
}
