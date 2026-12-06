// Stakeholder cards as cards or as a table (F-014 FR-001, FR-005, FR-014, FR-024; UI-01). Each card and each row shows
// the name (the link that opens the record), title, organisation, status, last contact ("27 Nov 2026", Canberra time)
// and primary owner, or "No primary owner" in words. The list page and the organisation's people section both use it;
// the list page also passes a selection, which opens its detail panel (design-system.md 9).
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

function TableRow({ card, rowProps }: { card: StakeholderCard; rowProps: RowProps }) {
  const words = cardWords(card);
  return (
    <tr {...rowProps} data-stakeholder-id={card.id} aria-selected={rowProps["data-selected"]}>
      <th scope="row">
        <span className="register-name">
          <Avatar name={card.displayName} besideName />
          <NameLink card={card} />
        </span>
      </th>
      <td>{card.positionTitle ?? ""}</td>
      <td data-testid="stakeholder-organisation">{words.organisation}</td>
      <td><CardMarks card={card} /></td>
      <td data-testid="stakeholder-last-contact">{words.lastContact}</td>
      <td data-testid="stakeholder-primary-owner">{words.primaryOwner}</td>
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
  return (
    // The card surface, row dividers and header row come from records.css; `register-table` adds the selected row.
    <div className="list-table-wrap">
      <table data-testid="list-table" className="list-table register-table">
        <thead>
          <tr>
            {["Name", "Position", "Organisation", "Status", "Last contact", "Primary owner"].map((heading) => (
              <th key={heading} scope="col">{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>{cards.map((card) => <TableRow key={card.id} card={card} rowProps={rowPropsOf(card.id)} />)}</tbody>
      </table>
    </div>
  );
}
