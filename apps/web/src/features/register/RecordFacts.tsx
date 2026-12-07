// The parts both register record pages share (F-014 UI-02, UI-03): the marks beside the name, a Details list, and the
// "Key facts" card of the right column (design-system.md 12.1). A value F-006 masks is shown as "Hidden" with the lock,
// as F-013's pages show it.
import type { ReactNode } from "react";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { TrustStrip } from "../../shared/components/TrustStrip";
import type { TrustFacts } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import type { HeaderFact } from "./RecordPageHeader";
import { StakeholderMarks, StakeholderStatus } from "./RegisterBadges";
import "./register.css";

export interface DetailRow {
  /** The field's name in the contract, to tell whether it is masked. */
  field: string;
  label: string;
  value: ReactNode;
}

/** The status, "Archived" and "Unverified" marks of a record page. Sensitivity is not here: the trust strip shows it (FR-017). */
export function RecordBadges(props: { personStatus?: string; organisationStatus?: { name: string } | null; archived: boolean; unverified: boolean; sensitivity: string }) {
  return (
    <p data-testid="record-badges" className="register-badges">
      <StakeholderStatus personStatus={props.personStatus} organisationStatus={props.organisationStatus} />
      <StakeholderMarks archived={props.archived} unverified={props.unverified} sensitivity={props.sensitivity} showSensitivity={false} />
    </p>
  );
}

/** The Details section: one line per field, with "Hidden" for a masked field and nothing for an empty one. */
export function DetailsSection({ rows, masked }: { rows: readonly DetailRow[]; masked: readonly string[] }) {
  return (
    <section data-testid="details">
      <h3>Details</h3>
      <dl>
        {rows.map((row) => (
          <div key={row.field} className="register-detail-row">
            <dt>{row.label}:</dt>
            <dd>{masked.includes(row.field) ? <MaskedValue /> : row.value ?? ""}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * The "Key facts" card at the top of the right column (coordinator review of phase 1, item 3): the facts the header card
 * does not already show, then the trust strip. Each fact keeps F-050's `record-fact` test id.
 */
export function KeyFactsCard({ facts, sensitivity, trust }: { facts: readonly HeaderFact[]; sensitivity: string; trust: TrustFacts }) {
  return (
    <Card title="Key facts" testId="key-facts">
      <dl className="register-key-facts">
        {facts.map((fact) => (
          <div key={fact.label} data-testid="record-fact" className="register-detail-row">
            <dt>{fact.label}:</dt>
            <dd>{fact.masked === true ? <MaskedValue /> : fact.content}</dd>
          </div>
        ))}
      </dl>
      <TrustStrip sensitivity={sensitivity} trust={trust} />
    </Card>
  );
}
