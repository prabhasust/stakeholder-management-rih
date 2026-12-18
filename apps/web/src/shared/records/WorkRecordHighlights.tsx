// The header card of a work record (F-021 FR-030, NFR-UX-01; design-system.md 12.1): the record's icon, name and kind in words,
// the sensitivity mark above General, at most one primary action and "More actions" (given by the caller), and exactly four
// facts. A fact the viewer may not see shows "Hidden" with a lock; it takes no value, so none can reach the page. Four is the
// type's length, so a fifth fact is refused when the code is written.
import type { ReactNode } from "react";
import { Icon } from "../components/Icon";
import { MASKED_FIELD_WORD } from "../components/MaskedValue";
import { SensitivityBadge, type SensitivityLevel } from "../components/SensitivityBadge";
import { IconTile } from "../theme-components/IconTile";
import { KINDS, type RecordKind } from "../theme-components/Card";
import "./records.css";

export type HighlightFact = { label: string; content: ReactNode; hidden?: false } | { label: string; hidden: true; content?: undefined };

interface WorkRecordHighlightsProps {
  title: string;
  kind: RecordKind;
  /** Drawn for Sensitive and Ministerial – restricted only. */
  sensitivity?: SensitivityLevel;
  facts: readonly [HighlightFact, HighlightFact, HighlightFact, HighlightFact];
  actions: ReactNode;
}

export function WorkRecordHighlights({ title, kind, sensitivity, facts, actions }: WorkRecordHighlightsProps) {
  const { word, icon } = KINDS[kind];
  return (
    <section className="work-highlights" data-testid="work-highlights" aria-label={`About ${title}`}>
      <IconTile icon={icon} />
      <div className="work-who">
        <div className="work-title">
          <p className="work-name">{title}</p>
          <span className="kind-chip">{word}</span>
          {sensitivity !== undefined && sensitivity !== "general" && <SensitivityBadge level={sensitivity} />}
        </div>
        <dl className="work-facts">
          {facts.map((fact) => (
            <div key={fact.label} data-testid="highlight-fact">
              <dt>{fact.label}</dt>
              <dd>{fact.hidden === true ? <span><Icon name="lock" /> {MASKED_FIELD_WORD}</span> : fact.content}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="work-actions">{actions}</div>
    </section>
  );
}
