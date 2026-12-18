// The escalated risks (F-023 FR-012; UI-02, design-system.md 9): those the user may open, newest escalation first,
// with the level, who escalated and when.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { formatDate } from "../../shared/format/date-time";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { EmptyState } from "../../shared/shell/EmptyState";
import { IconTile } from "../../shared/theme-components/IconTile";
import { Page } from "../../shared/theme-components/Page";
import { ListExport } from "../migration/ListExport";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { RiskRow } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { riskPathOf, RISKS_PATH } from "./risk-paths";
import { useRiskClient } from "./risk-session";
import { EscalationPill, RatingChip } from "./RiskChips";
import "../../shared/records/records.css";
import "../register/register.css";
import "./risks.css";

function Row({ risk }: { risk: RiskRow }) {
  return (
    <tr>
      <th scope="row">
        <span className="risk-name">
          <IconTile icon="risks" />
          <span className="kind-chip">Risk</span>
          <span className="risk-title">
            <InAppLink path={riskPathOf(risk.id)}>{risk.title}</InAppLink>
            {risk.sensitivity !== "general" && <span className="risk-level"><SensitivityBadge level={risk.sensitivity} /></span>}
          </span>
        </span>
      </th>
      <td className="risk-escalation"><EscalationPill level={risk.escalation?.level} /></td>
      <td>{risk.escalation?.by.displayName}</td>
      <td>{risk.escalation === null ? "" : formatDate(risk.escalation.on)}</td>
      <td><RatingChip rating={risk.rating} band={risk.band} /></td>
    </tr>
  );
}

export function EscalatedRisks() {
  const client = useRiskClient();
  // The cursor of each page gone past, so "Previous" can go back to it.
  const [cursors, setCursors] = useState<string[]>([]);
  const cursor = cursors.at(-1);
  const read = useRegisterRead(`escalated-risks:${cursor ?? ""}`, () => client.listEscalatedRisks({ cursor }));
  return (
    <section data-testid="escalated-risks" className="register-list-page risk-register-page compact-tiles" aria-label="Escalated risks">
      <Page description="Risks escalated to ELT or Board, newest first." actions={<ListExport listId="escalated-risks" />}>
        <ReadStateView state={read.state} tryAgain={read.tryAgain}>
          {(page) => (
            <>
              {!page.complete && <p role="status">{RISK_WORDS.mayNotBeComplete}</p>}
              {/* One panel: the list's name and the way back in its band, the rows under it. */}
              <div className="theme-card band-card risk-escalated-panel flush-table">
                <div className="panel-band">
                  <span className="panel-band-tile risk-escalated-tile" aria-hidden="true"><Icon name="risk" /></span>
                  <div className="panel-band-heading">
                    <p className="panel-band-area">Risks</p>
                    <h2 className="panel-band-title">Escalated risks ({page.total})</h2>
                  </div>
                  <InAppLink path={RISKS_PATH} className="risk-escalated-link">Back to all risks</InAppLink>
                </div>
                {page.rows.length === 0 ? <EmptyState text="No escalated risks" action={null} /> : (
                  <div className="list-table-wrap">
                    <table className="list-table register-table">
                      <thead>
                        <tr>{["Title", "Level", "Escalated by", "Escalated on", "Rating"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
                      </thead>
                      <tbody>{page.rows.map((risk) => <Row key={risk.id} risk={risk} />)}</tbody>
                    </table>
                  </div>
                )}
              </div>
              {page.rows.length > 0 && (
                <ListPager
                  words={showingWords(cursors.length + 1, page.pageSize, page.rows.length)}
                  hasPrevious={cursors.length > 0}
                  hasNext={page.nextCursor !== undefined}
                  onPrevious={() => setCursors(cursors.slice(0, -1))}
                  onNext={() => setCursors([...cursors, page.nextCursor!])}
                />
              )}
            </>
          )}
        </ReadStateView>
      </Page>
    </section>
  );
}
