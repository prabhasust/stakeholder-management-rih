// Stakeholder cards as cards or as a table (F-014 FR-001, FR-005, FR-014, FR-024; UI-01). Each card and each row shows
// the name (the link that opens the record), title, organisation, status, last contact ("27 Nov 2026", Canberra time)
// and primary owner, or "No primary owner" in words. The list page and the organisation's people section both use it.
import { InAppLink } from "../../shared/components/InAppLink";
import { formatDate } from "../../shared/format/date-time";
import type { StakeholderCard } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { CardMarks } from "./RegisterBadges";
import { recordPathOf } from "./register-paths";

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
  return <InAppLink path={recordPathOf(card.kind, card.id)}>{card.displayName}</InAppLink>;
}

function CardItem({ card }: { card: StakeholderCard }) {
  const words = cardWords(card);
  return (
    <li data-stakeholder-id={card.id} style={{ padding: "var(--space-2)", background: "var(--color-surface-alt)", borderRadius: "var(--radius-card)" }}>
      <p style={{ margin: 0 }}><NameLink card={card} /></p>
      {card.positionTitle && <p style={{ margin: 0 }} data-testid="stakeholder-title">{card.positionTitle}</p>}
      <CardMarks card={card} />
      <dl style={{ margin: 0 }}>
        <div style={{ display: "flex", gap: "var(--space-1)" }}><dt>Organisation:</dt><dd style={{ margin: 0 }} data-testid="stakeholder-organisation">{words.organisation}</dd></div>
        <div style={{ display: "flex", gap: "var(--space-1)" }}><dt>Last contact:</dt><dd style={{ margin: 0 }} data-testid="stakeholder-last-contact">{words.lastContact}</dd></div>
        <div style={{ display: "flex", gap: "var(--space-1)" }}><dt>Primary owner:</dt><dd style={{ margin: 0 }} data-testid="stakeholder-primary-owner">{words.primaryOwner}</dd></div>
      </dl>
    </li>
  );
}

function TableRow({ card }: { card: StakeholderCard }) {
  const words = cardWords(card);
  return (
    <tr data-stakeholder-id={card.id}>
      <th scope="row" style={{ textAlign: "left", fontWeight: "normal" }}><NameLink card={card} /></th>
      <td>{card.positionTitle ?? ""}</td>
      <td data-testid="stakeholder-organisation">{words.organisation}</td>
      <td><CardMarks card={card} /></td>
      <td data-testid="stakeholder-last-contact">{words.lastContact}</td>
      <td data-testid="stakeholder-primary-owner">{words.primaryOwner}</td>
    </tr>
  );
}

export function StakeholderCards({ cards, view }: { cards: readonly StakeholderCard[]; view: "table" | "cards" }) {
  if (view === "cards") {
    return (
      <ul data-testid="list-cards" style={{ listStyle: "none", padding: 0, display: "grid", gap: "var(--space-2)" }}>
        {cards.map((card) => <CardItem key={card.id} card={card} />)}
      </ul>
    );
  }
  return (
    <div style={{ overflowX: "auto" }}>
      <table data-testid="list-table" style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            {["Name", "Title", "Organisation", "Status", "Last contact", "Primary owner"].map((heading) => (
              <th key={heading} scope="col" style={{ textAlign: "left" }}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>{cards.map((card) => <TableRow key={card.id} card={card} />)}</tbody>
      </table>
    </div>
  );
}
