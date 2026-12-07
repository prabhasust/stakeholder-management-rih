// The header card of a register record page (design-system.md 12.1, "Before F-016 is merged"; coordinator review of
// phase 1, items 1 and 2). One white card holds:
// - on the left, the large initials circle (a person) or the type icon (an organisation);
// - beside it, the serif name with the status chip, one muted line of who and where, and the relationship owner;
// - at the top right, the page's actions;
// - across the bottom, the roles line (the page passes it as children).
// It composes shared parts only. The person page and the organisation page both use it.
import type { ReactNode } from "react";
import { Avatar } from "../../shared/components/Avatar";
import { Icon } from "../../shared/components/Icon";
import { MaskedValue } from "../../shared/components/MaskedValue";
import "./register.css";

/** One fact on the muted line. A masked one shows "Hidden" with the lock and never carries the value. */
export interface HeaderFact {
  label: string;
  content: ReactNode;
  masked?: boolean;
}

/** An empty fact is left out, so the line never shows a stray "·". A masked one always shows, as "Hidden". */
function isShown(fact: HeaderFact): boolean {
  if (fact.masked === true) return true;
  return fact.content !== "" && fact.content !== null && fact.content !== undefined;
}

interface RecordPageHeaderProps {
  kind: "person" | "organisation";
  name: string;
  /** The status chip and the Archived and Unverified marks (`RecordBadges`). */
  marks: ReactNode;
  /** Who and where, on one muted line: for a person, the position title and the organisation. */
  identity: readonly HeaderFact[];
  /** The relationship owner's name, or "No primary owner". */
  owner: ReactNode;
  /** The page's buttons for the top right. Secondary buttons first; at most one primary. */
  actions?: ReactNode;
  /** What goes across the bottom of the card: the roles line. */
  children?: ReactNode;
}

export function RecordPageHeader({ kind, name, marks, identity, owner, actions, children }: RecordPageHeaderProps) {
  const shownFacts = identity.filter(isShown);
  return (
    // The test id is F-050's name for the record page's header, kept so its browser specs still find it.
    <section className="record-page-header" data-testid="header-band" aria-label={`About ${name}`}>
      {kind === "person" ? <Avatar name={name} besideName /> : <span className="avatar" aria-hidden="true"><Icon name="directory" /></span>}
      <div className="record-page-who">
        <div className="record-page-title">
          <p className="record-page-name">{name}</p>
          {marks}
        </div>
        {shownFacts.length > 0 && (
          <dl className="record-page-line">
            {shownFacts.map((fact) => (
              // The label is for a screen reader: the line reads "Project Officer · Test Office" on screen and
              // "Position title: Project Officer, Organisation: Test Office" aloud.
              <div key={fact.label} data-testid="record-fact">
                <dt className="visually-hidden">{fact.label}:</dt>
                <dd>{fact.masked === true ? <MaskedValue /> : fact.content}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="record-page-owner" data-testid="record-fact">Relationship owner: {owner}</p>
      </div>
      <div className="record-page-actions">{actions}</div>
      {Boolean(children) && <div className="record-page-roles">{children}</div>}
    </section>
  );
}
