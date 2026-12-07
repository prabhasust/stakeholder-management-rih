// The header card of a risk page (F-023 FR-008, FR-022; design-system.md 12.1): the risk's icon and name, its type in
// words, the sensitivity mark, and the four facts a reader wants first - rating, status, owner and escalation.
import type { ReactNode } from "react";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { IconTile } from "../../shared/theme-components/IconTile";
import type { RiskRecordView } from "./risk-client";
import { EscalationPill, RatingChip, RiskStatusPills } from "./RiskChips";
import "../register/register.css";
import "./risks.css";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function RiskHighlights({ risk, actions }: { risk: RiskRecordView; actions: ReactNode }) {
  return (
    <section className="record-page-header" data-testid="risk-highlights" aria-label={`About ${risk.title}`}>
      <IconTile icon="risks" />
      <div className="record-page-who">
        <div className="record-page-title">
          <p className="record-page-name">{risk.title}</p>
          <span className="kind-chip">Risk</span>
          {risk.sensitivity !== "general" && <SensitivityBadge level={risk.sensitivity} />}
        </div>
        <dl className="risk-facts">
          <Fact label="Rating"><RatingChip rating={risk.rating} band={risk.band} /></Fact>
          <Fact label="Status"><RiskStatusPills status={risk.status} archived={risk.archived} /></Fact>
          <Fact label="Owner">{risk.owner.displayName}</Fact>
          <Fact label="Escalation"><EscalationPill level={risk.escalation?.level} /></Fact>
        </dl>
      </div>
      <div className="record-page-actions">{actions}</div>
    </section>
  );
}
