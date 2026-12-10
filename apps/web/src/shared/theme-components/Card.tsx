// The white bordered card every screen is composed of (F-051 FR-049, FR-050; design-system.md 8, version 2). Its title
// is plain bold text. A card of a kind starts with that kind's icon tile and its word, so colour is never the signal.
import { useId, type ReactNode } from "react";
import type { IconName } from "../components/icon-name";
import { IconTile } from "./IconTile";
import { SectionTitle } from "./SectionTitle";
import "./theme-components.css";

export type RecordKind = "interaction" | "commitment" | "issue" | "risk";

/** The word and icon of each kind, also used by a list row that names its kind. */
export const KINDS: Record<RecordKind, { word: string; icon: IconName }> = {
  interaction: { word: "Interaction", icon: "interactions" },
  commitment: { word: "Commitment", icon: "commitments" },
  issue: { word: "Issue", icon: "issues" },
  risk: { word: "Risk", icon: "risks" },
};

/** A kind's icon tile and word: the strip a card of a kind starts with. A board card draws it inside the board's own frame. */
export function KindLabel({ kind }: { kind: RecordKind }) {
  return (
    <p className="kind-label">
      <IconTile icon={KINDS[kind].icon} />
      <span className="kind-chip">{KINDS[kind].word}</span>
    </p>
  );
}

interface CardProps {
  title?: string;
  /** A link or control on the right of the title, for example "View all interactions". */
  aside?: ReactNode;
  kind?: RecordKind;
  testId?: string;
  children: ReactNode;
}

export function Card({ title, aside, kind, testId, children }: CardProps) {
  const headingId = useId();
  return (
    <section className="theme-card" data-testid={testId} aria-labelledby={title === undefined ? undefined : headingId}>
      {kind !== undefined && <KindLabel kind={kind} />}
      {title !== undefined && <SectionTitle id={headingId} title={title} aside={aside} />}
      {children}
    </section>
  );
}
