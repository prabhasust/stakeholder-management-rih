// The people grid (F-050 FR-026; UI-40): one card per record with an avatar, the name as a link, the position title, the
// organisation, a status pill, the last contact and the owner. It draws the same page of the list as the table does; the
// words for "None yet" and "No primary owner" come from the caller, so the grid and the table say the same. The test ids
// are the ones F-014's list and badge checks already find, so they keep working on the new card.
import type { HTMLAttributes, ReactNode } from "react";
import { Avatar } from "../../components/Avatar";
import { InAppLink } from "../../components/InAppLink";
import { StatusPill } from "../../components/StatusPill";
import type { StatusTone } from "../../components/status-tones";
import "../../components/primitives.css";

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

interface PeopleGridProps {
  people: readonly GridPerson[];
  /** Extra attributes of one card, when the list lets a card be selected. */
  rowPropsOf?: (id: string) => HTMLAttributes<HTMLElement> & { "data-selected"?: true };
}

/** One card per row (design-system.md 9): avatar, name over position and organisation, then status and facts. */
export function PeopleGrid({ people, rowPropsOf }: PeopleGridProps) {
  return (
    <ul className="people-grid" data-testid="list-cards">
      {people.map((person) => {
        const rowProps = rowPropsOf?.(person.id);
        return (
          <li
            {...rowProps} key={person.id} className="people-grid-card" data-testid="people-grid-card"
            data-stakeholder-id={person.id} aria-current={rowProps?.["data-selected"]}
          >
            <Avatar name={person.name} besideName />
            <div className="people-grid-body">
              <p className="people-grid-name">
                {/* The name is the whole text of the link; the stylesheet shortens it on screen and shows it all on focus, so
                    the link has one tab stop and a screen reader reads the whole name. */}
                <InAppLink path={person.path} previewOf={{ kind: person.kind ?? "person", id: person.id }}>{person.name}</InAppLink>
              </p>
              <p className="people-grid-line">
                {person.positionTitle != null && person.positionTitle !== "" && <span data-testid="stakeholder-title">{person.positionTitle}</span>}
                <span className="visually-hidden">Organisation: </span>
                <span data-testid="stakeholder-organisation">{person.organisationName ?? ""}</span>
              </p>
            </div>
            <div className="people-grid-aside">
              {person.marks ?? <StatusPill tone={person.status.tone} word={person.status.word} />}
              <dl className="people-grid-facts">
                <div><dt>Last contact:</dt><dd data-testid="stakeholder-last-contact">{person.lastContact}</dd></div>
                <div><dt>Primary owner:</dt><dd data-testid="stakeholder-primary-owner">{person.ownerName}</dd></div>
              </dl>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
