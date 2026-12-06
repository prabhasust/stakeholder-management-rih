// The people grid (F-050 FR-026; UI-40): one card per record with an avatar, the name as a link, the position title, the
// organisation, a status pill, the last contact and the owner. It draws the same page of the list as the table does; the
// words for "None yet" and "No primary owner" come from the caller, so the grid and the table say the same. The test ids
// are the ones F-014's list and badge checks already find, so they keep working on the new card.
import type { ReactNode } from "react";
import { Avatar } from "../../components/Avatar";
import { InAppLink } from "../../components/InAppLink";
import { StatusPill } from "../../components/StatusPill";
import type { StatusTone } from "../../components/status-tones";
import { TruncatedText } from "../../components/TruncatedText";
import "../../components/primitives.css";

/** How much of a name fits a card before it is shortened. */
const NAME_PLACE = 30;

export interface GridPerson {
  id: string;
  /** What the name link previews. A person unless said otherwise. */
  kind?: "person" | "organisation";
  name: string;
  positionTitle?: string | null;
  organisationName?: string | null;
  status: { tone: StatusTone; word: string };
  /** The marks of the record (status, sensitivity, archived, unverified), when the caller draws them itself in place of the status pill. */
  marks?: ReactNode;
  /** The last contact in words, or "None yet". */
  lastContact: string;
  /** The primary owner's name, or "No primary owner". */
  ownerName: string;
  path: string;
}

export function PeopleGrid({ people }: { people: readonly GridPerson[] }) {
  return (
    <ul className="people-grid" data-testid="list-cards">
      {people.map((person) => (
        <li key={person.id} className="people-grid-card" data-testid="people-grid-card" data-stakeholder-id={person.id}>
          <Avatar name={person.name} besideName />
          <div className="people-grid-body">
            <p className="people-grid-name">
              <InAppLink path={person.path} accessibleName={person.name} previewOf={{ kind: person.kind ?? "person", id: person.id }}>
                <TruncatedText text={person.name} maxCharacters={NAME_PLACE} />
              </InAppLink>
            </p>
            {person.positionTitle != null && person.positionTitle !== "" && <p className="people-grid-line" data-testid="stakeholder-title">{person.positionTitle}</p>}
            {person.marks ?? <p className="people-grid-line"><StatusPill tone={person.status.tone} word={person.status.word} /></p>}
            <dl className="people-grid-facts">
              <div><dt>Organisation:</dt><dd data-testid="stakeholder-organisation">{person.organisationName ?? ""}</dd></div>
              <div><dt>Last contact:</dt><dd data-testid="stakeholder-last-contact">{person.lastContact}</dd></div>
              <div><dt>Primary owner:</dt><dd data-testid="stakeholder-primary-owner">{person.ownerName}</dd></div>
            </dl>
          </div>
        </li>
      ))}
    </ul>
  );
}
