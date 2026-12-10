// The register's table and the panel of the chosen row (F-023 FR-020, FR-022; DEC-F023-15; design-system.md 9). Each
// row and the panel carry the risk's icon and the word "Risk". The panel shows what the row already holds: it makes no
// further read, so it can show nothing the list was not allowed to.
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { formatDate } from "../../shared/format/date-time";
import { navigate } from "../../shared/shell/routing";
import { DetailPanel } from "../../shared/theme-components/DetailPanel";
import { IconTile } from "../../shared/theme-components/IconTile";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import { useRowSelection, type RowProps } from "../register/useRowSelection";
import type { RiskRow } from "./risk-client";
import { riskPathOf } from "./risk-paths";
import { scaleWords } from "./risk-scale";
import { EscalationPill, RatingChip, RiskStatusPills } from "./RiskChips";
import "../../shared/records/records.css";
import "../register/register.css";
import "./risks.css";

// Below this width the detail panel has no room beside the list; register.css uses the same breakpoint.
const PANEL_BESIDE_FROM = 1280;
const PANEL_OVERLAY_QUERY = `(max-width: ${PANEL_BESIDE_FROM - 1}px)`;

function TypeMarker() {
  return (
    <>
      <IconTile icon="risks" />
      <span className="kind-chip">Risk</span>
    </>
  );
}

function Row({ risk, rowProps }: { risk: RiskRow; rowProps: RowProps }) {
  return (
    <tr {...rowProps} data-risk-id={risk.id} aria-selected={rowProps["data-selected"]}>
      <th scope="row">
        <span className="risk-name">
          <TypeMarker />
          {/* Grouped, so a badge with no room beside the title drops under the title and not under the icon. */}
          <span className="risk-title">
            <InAppLink path={riskPathOf(risk.id)}>{risk.title}</InAppLink>
            {risk.sensitivity !== "general" && <span className="risk-level"><SensitivityBadge level={risk.sensitivity} /></span>}
          </span>
        </span>
      </th>
      <td><RatingChip rating={risk.rating} band={risk.band} /></td>
      <td><RiskStatusPills status={risk.status} archived={risk.archived} /></td>
      <td>{risk.owner.displayName}</td>
      <td className="risk-escalation"><EscalationPill level={risk.escalation?.level} /></td>
    </tr>
  );
}

function RiskPanel({ risk, overlay, takeFocus, onClose }: { risk: RiskRow; overlay: boolean; takeFocus: boolean; onClose: () => void }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (takeFocus) body.current?.focus();
  }, [risk.id, takeFocus]);
  const facts = [
    ["Rating", <RatingChip rating={risk.rating} band={risk.band} />],
    ["Likelihood", scaleWords(risk.likelihood)],
    ["Consequence", scaleWords(risk.consequence)],
    ["Owner", risk.owner.displayName],
    ["Escalation", <EscalationPill level={risk.escalation?.level} />],
    ...(risk.escalation === null ? [] : [["Escalated by", risk.escalation.by.displayName], ["Escalated on", formatDate(risk.escalation.on)]]),
  ] as const;
  return (
    <DetailPanel label={`Details of ${risk.title}`} overlay={overlay} onClose={onClose}>
      <div className="panel-body" ref={body} tabIndex={-1} data-testid="risk-panel">
        <div className="panel-header">
          <TypeMarker />
          <h2 className="panel-name">{risk.title}</h2>
        </div>
        <p className="panel-marks">
          <RiskStatusPills status={risk.status} archived={risk.archived} />
          {risk.sensitivity !== "general" && <SensitivityBadge level={risk.sensitivity} />}
        </p>
        <dl className="panel-facts">
          {facts.map(([label, value]) => (
            <div key={String(label)}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="panel-actions">
          <SecondaryButton label="Open full record" onClick={() => navigate(riskPathOf(risk.id))} />
        </div>
      </div>
    </DetailPanel>
  );
}

export function RiskTable({ rows }: { rows: readonly RiskRow[] }) {
  const [selected, setSelected] = useState<{ id: string; byKeyboard: boolean }>();
  const list = useRef<HTMLDivElement>(null);
  const overlay = useMediaQuery(PANEL_OVERLAY_QUERY);
  // A risk that is no longer on the page (another filter, another page) has no panel.
  const risk = rows.find((candidate) => candidate.id === selected?.id);

  function close() {
    const row = list.current?.querySelector<HTMLElement>(`[data-risk-id="${selected?.id}"]`);
    // The panel must be gone first: while it is a modal dialog the list behind it cannot take focus.
    flushSync(() => setSelected(undefined));
    row?.focus();
  }

  const rowPropsOf = useRowSelection(rows.map((each) => each.id), {
    selectedId: risk?.id, onSelect: (id, byKeyboard) => setSelected({ id, byKeyboard }), onClose: close,
  });

  return (
    <div className={risk === undefined || overlay ? "register-results" : "register-results register-results-split"}>
      <div className="register-results-list" ref={list}>
        <div className="list-table-wrap">
          <table data-testid="risk-table" className="list-table register-table">
            <thead>
              <tr>{["Title", "Rating", "Status", "Owner", "Escalation"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
            </thead>
            <tbody>{rows.map((each) => <Row key={each.id} risk={each} rowProps={rowPropsOf(each.id)} />)}</tbody>
          </table>
        </div>
      </div>
      {risk !== undefined && <RiskPanel key={risk.id} risk={risk} overlay={overlay} takeFocus={selected?.byKeyboard === true} onClose={close} />}
    </div>
  );
}
