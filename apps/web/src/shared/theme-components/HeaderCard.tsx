// The card that starts a page about one thing: its icon, name and type in words, the marks beside the name, up to four facts,
// and the page's actions at the top right (owner, 23 Dec 2026; design-system.md 12.1). It looks as `WorkRecordHighlights` does
// for a commitment, for the pages that component does not cover (an issue, a position, a policy item, a migration batch).
import type { ReactNode } from "react";
import type { IconName } from "../components/icon-name";
import { Fact } from "./FactList";
import { IconTile } from "./IconTile";
import "../records/records.css";
import "./home-look.css";

interface HeaderCardProps {
  name: string;
  /** The type in words, beside the name: "Issue". */
  typeWord: string;
  icon: IconName;
  /** Marks beside the name, such as the sensitivity badge. */
  marks?: ReactNode;
  /** At most four; a fifth belongs in a card of the page. */
  facts: ReadonlyArray<{ label: string; content: ReactNode }>;
  actions?: ReactNode;
  /** Given on a page whose title row does not already hold the name as a heading: the name is then the heading, with this id. */
  headingId?: string;
  testId?: string;
}

export function HeaderCard({ name, typeWord, icon, marks, facts, actions, headingId, testId }: HeaderCardProps) {
  return (
    <section className="work-highlights" data-testid={testId} aria-label={`About ${name}`}>
      <IconTile icon={icon} />
      <div className="work-who">
        <div className="work-title">
          {headingId === undefined ? <p className="work-name">{name}</p> : <h2 id={headingId} className="work-name">{name}</h2>}
          <span className="kind-chip">{typeWord}</span>
          {marks}
        </div>
        <dl className="work-facts">
          {facts.slice(0, 4).map((fact) => <Fact key={fact.label} label={fact.label}>{fact.content}</Fact>)}
        </dl>
      </div>
      {actions !== undefined && <div className="work-actions">{actions}</div>}
    </section>
  );
}
