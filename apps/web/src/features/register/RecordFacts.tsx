// The parts both register record pages share (F-014 UI-02, UI-03): the marks under the name, and a Details list.
// A value F-006 masks is shown as "Hidden" with the lock, as F-013's pages show it.
import type { ReactNode } from "react";
import { MaskedValue } from "../../shared/components/MaskedValue";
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
