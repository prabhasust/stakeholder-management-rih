// The parts both register record pages share (F-014 UI-02, UI-03): the marks under the name, and a Details list.
// A value F-006 masks is shown as "Hidden" with the lock, as F-013's pages show it.
import type { ReactNode } from "react";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { StakeholderMarks, StakeholderStatus } from "./RegisterBadges";

export interface DetailRow {
  /** The field's name in the contract, to tell whether it is masked. */
  field: string;
  label: string;
  value: ReactNode;
}

/** The status, sensitivity, "Archived" and "Unverified" marks of a record page. */
export function RecordBadges(props: { personStatus?: string; organisationStatus?: { name: string } | null; archived: boolean; unverified: boolean; sensitivity: string }) {
  return (
    <p data-testid="record-badges" style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
      <StakeholderStatus personStatus={props.personStatus} organisationStatus={props.organisationStatus} />
      <StakeholderMarks archived={props.archived} unverified={props.unverified} sensitivity={props.sensitivity} />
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
          <div key={row.field} style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
            <dt>{row.label}:</dt>
            <dd style={{ margin: 0 }}>{masked.includes(row.field) ? <MaskedValue /> : row.value ?? ""}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
