// Stakeholder cards as cards or as a table (F-014 FR-001, FR-005, FR-014, FR-024; UI-01). Each card and each row shows
// the name (the link that opens the record), title, organisation, status, last contact ("27 Nov 2026", Canberra time)
// and primary owner, or "No primary owner" in words. The list page and the organisation's people section both use it.
import { InAppLink } from "../../shared/components/InAppLink";
import { PERSON_STATUS_TONES } from "../../shared/components/status-tones";
import { formatDate } from "../../shared/format/date-time";
import { PeopleGrid, type GridPerson } from "../../shared/families/people-directory/PeopleGrid";
import type { StakeholderCard } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { CardMarks } from "./RegisterBadges";
import { recordPathOf } from "./register-paths";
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

function TableRow({ card }: { card: StakeholderCard }) {
  const words = cardWords(card);
  return (
    <tr data-stakeholder-id={card.id}>
      <th scope="row"><NameLink card={card} /></th>
      <td>{card.positionTitle ?? ""}</td>
      <td data-testid="stakeholder-organisation">{words.organisation}</td>
      <td><CardMarks card={card} /></td>
      <td data-testid="stakeholder-last-contact">{words.lastContact}</td>
      <td data-testid="stakeholder-primary-owner">{words.primaryOwner}</td>
    </tr>
  );
}

export function StakeholderCards({ cards, view }: { cards: readonly StakeholderCard[]; view: "table" | "cards" }) {
  if (view === "cards") return <PeopleGrid people={cards.map(gridPersonOf)} />;
  return (
    // The card surface, row dividers and header row come from records.css; `register-table` only keeps short values on one line.
    <div className="list-table-wrap">
      <table data-testid="list-table" className="list-table register-table">
        <thead>
          <tr>
            {["Name", "Title", "Organisation", "Status", "Last contact", "Primary owner"].map((heading) => (
              <th key={heading} scope="col">{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>{cards.map((card) => <TableRow key={card.id} card={card} />)}</tbody>
      </table>
    </div>
  );
}
