// The white card every screen is composed of (F-051 FR-049, FR-050; design-system.md 8). A titled card has an icon
// badge; a card of a kind has a coloured top strip together with the kind's icon and word, so colour is never alone.
import { useId, type ReactNode } from "react";
import { Icon } from "../components/Icon";
import type { IconName } from "../components/icon-name";
import { SectionTitle } from "./SectionTitle";
import "./theme-components.css";

export type RecordKind = "interaction" | "commitment" | "issue" | "risk";

const KINDS: Record<RecordKind, { word: string; icon: IconName }> = {
  interaction: { word: "Interaction", icon: "interactions" },
  commitment: { word: "Commitment", icon: "commitments" },
  issue: { word: "Issue", icon: "issues" },
  risk: { word: "Risk", icon: "risks" },
};

// A title always comes with its icon: the type check refuses one without the other.
type CardHeading = { title: string; icon: IconName } | { title?: undefined; icon?: undefined };

type CardProps = CardHeading & {
  kind?: RecordKind;
  testId?: string;
  children: ReactNode;
};

export function Card({ title, icon, kind, testId, children }: CardProps) {
  const headingId = useId();
  const className = kind === undefined ? "theme-card" : `theme-card theme-card-kind kind-${kind}`;
  return (
    <section className={className} data-testid={testId} aria-labelledby={title === undefined ? undefined : headingId}>
      {kind !== undefined && (
        <p className="kind-label">
          <Icon name={KINDS[kind].icon} />
          {KINDS[kind].word}
        </p>
      )}
      {title !== undefined && <SectionTitle id={headingId} icon={icon} title={title} />}
      {children}
    </section>
  );
}
