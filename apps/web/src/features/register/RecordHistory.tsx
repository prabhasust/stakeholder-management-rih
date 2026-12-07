// The "Interaction history" card of a person's or organisation's page (F-016 CR-F016-03 part A; design-system.md 12.1):
// what the interaction feature puts in the record page's timeline slot, in the main column of F-051's two-column frame.
// With the slot empty nothing is shown.
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
import type { RecordView } from "../../shared/records/records-client";
import "./register.css";

/** What the two page views share that the slot needs. */
interface PageRecord {
  id: string;
  version: string;
  displayName: string | null;
  sensitivity: string;
  archived: boolean;
  maskedFields: string[];
  allowedActions: string[];
  trust: RecordView["trust"];
}

/** The record as F-013's slots are given it. The register page holds the record's details itself, so `fields` is empty. */
function recordViewOf(table: "person" | "organisation", page: PageRecord): RecordView {
  return {
    id: page.id, table, version: page.version, displayName: page.displayName, state: page.archived ? "archived" : "active",
    sensitivity: page.sensitivity, fields: {}, maskedFields: page.maskedFields, allowedActions: page.allowedActions, trust: page.trust,
  };
}

export function RecordHistory({ table, record }: { table: "person" | "organisation"; record: PageRecord }) {
  const { timeline } = recordPageSlotsOf(table);
  if (timeline === undefined) return null;
  return (
    <section className="register-history" data-testid="summary-column-timeline" aria-label="Interaction history">
      <h3 className="register-history-title">Interaction history</h3>
      {timeline(recordViewOf(table, record))}
    </section>
  );
}
