// Stakeholder cards as cards or as a table (F-014 FR-001, FR-005, FR-014, FR-024; UI-01). Each card and each row shows
// the name (the link that opens the record), title, organisation, status, last contact ("27 Nov 2026", Canberra time)
// and primary owner, or "No primary owner" in words. The list page and the organisation's people section both use it;
// the list page also passes a selection, which opens its detail panel (design-system.md 9).
// Owner, 15 Dec 2026: a value that says there is none ("None yet", "No primary owner") is drawn quieter than a real one.
import { Avatar } from "../../shared/components/Avatar";
import { InAppLink } from "../../shared/components/InAppLink";
import { PERSON_STATUS_TONES } from "../../shared/components/status-tones";
import { formatDate } from "../../shared/format/date-time";
import { PeopleGrid, type GridPerson } from "../../shared/families/people-directory/PeopleGrid";
import type { StakeholderCard } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { CardMarks } from "./RegisterBadges";
import { recordPathOf } from "./register-paths";
import { useRowSelection, type RowProps, type RowSelection } from "./useRowSelection";
import "../../shared/records/records.css";
import "./register.css";

/** The card's values as words; the same words on a card and in a row. */
function cardWords(card: StakeholderCard) {
  return {
    organisation: card.organisation?.name ?? "",
    lastContact: card.lastContact === null ? "None yet" : formatDate(card.lastContact),
    // An internal person has no owners (FR-014): its card shows nothing in place of an owner.
    primaryOwner: card.primaryOwner?.displayName ?? (card.personType === "internal" ? "" : REGISTER_WORDS.noPrimaryOwner),
  };
}

/** The columns a personal view's chart can count (F-027 FR-022). */
export type ChartField = "organisation" | "status" | "primaryOwner";

/** A card's value in one of them, in the words the list shows. */
export function chartValueOf(card: StakeholderCard, field: ChartField): string {
  if (field === "status") return gridPersonOf(card).status.word;
  return cardWords(card)[field];
}

function NameLink({ card }: { card: StakeholderCard }) {
  return <InAppLink path={recordPathOf(card.kind, card.id)} previewOf={{ kind: card.kind, id: card.id }}>{card.displayName}</InAppLink>;
}

/** The card as the people grid takes it: the same words as a table row, the marks drawn by the register's own badges. */
function gridPersonOf(card: StakeholderCard): GridPerson {
  const words = cardWords(card);
  const status = card.personStatus !== undefined
    ? PERSON_STATUS_TONES[card.personStatus] ?? { tone: "steady" as const, word: card.personStatus }
    : { tone: "steady" as const, word: card.organisationStatus?.name ?? "No status" };
  return {
    id: card.id,
    kind: card.kind,
    name: card.displayName,
    positionTitle: card.positionTitle,
    organisationName: words.organisation,
    status,
    marks: <CardMarks card={card} />,
    lastContact: words.lastContact,
    ownerName: words.primaryOwner,
    path: recordPathOf(card.kind, card.id),
  };
}

function TableRow({ card, showTitle, rowProps }: { card: StakeholderCard; showTitle: boolean; rowProps: RowProps }) {
  const words = cardWords(card);
  return (
    <tr {...rowProps} data-stakeholder-id={card.id} aria-selected={rowProps["data-selected"]}>
      <th scope="row">
        <span className="register-name">
          <Avatar name={card.displayName} besideName />
          <NameLink card={card} />
        </span>
      </th>
      {showTitle && <td data-column="title">{card.positionTitle ?? ""}</td>}
      <td data-column="organisation" data-testid="stakeholder-organisation">{words.organisation}</td>
      <td><CardMarks card={card} /></td>
      <td data-column="last-contact" data-testid="stakeholder-last-contact" data-none={card.lastContact === null ? "true" : undefined}>{words.lastContact}</td>
      <td data-column="primary-owner" data-testid="stakeholder-primary-owner" data-none={card.primaryOwner === undefined || card.primaryOwner === null ? "true" : undefined}>{words.primaryOwner}</td>
    </tr>
  );
}

interface StakeholderCardsProps {
  cards: readonly StakeholderCard[];
  view: "table" | "cards";
  selection?: RowSelection;
}

export function StakeholderCards({ cards, view, selection }: StakeholderCardsProps) {
  const rowPropsOf = useRowSelection(cards.map((card) => card.id), selection);
  if (view === "cards") return <PeopleGrid people={cards.map(gridPersonOf)} rowPropsOf={rowPropsOf} />;
  // An organisation has no title, so a list of organisations only has no title column (it would always be empty).
  const showTitle = cards.some((card) => card.kind === "person");
  const columns = [
    ["name", "Name"], ["title", "Title"], ["organisation", "Organisation"], ["status", "Status"],
    ["last-contact", "Last contact"], ["primary-owner", "Primary owner"],
  ].filter(([column]) => showTitle || column !== "title");
  return (
    // The card surface, row dividers and header row come from records.css; `register-table` adds the selected row.
    <div className="list-table-wrap">
      <table data-testid="list-table" className="list-table register-table">
        <thead>
          <tr>
            {columns.map(([column, heading]) => <th key={column} scope="col" data-column={column}>{heading}</th>)}
          </tr>
        </thead>
        <tbody>{cards.map((card) => <TableRow key={card.id} card={card} showTitle={showTitle} rowProps={rowPropsOf(card.id)} />)}</tbody>
      </table>
    </div>
  );
}
