// The Summary columns of a person's or organisation's page (F-016 CR-F016-03 part A; F-013 FR-016, FR-043): key details,
// then the timeline, then the assistant. A column no feature fills is not shown, and with none filled the key details
// are shown as they were. Under 768 CSS pixels the columns stack in that order.
import type { ReactNode } from "react";
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
import type { RecordView } from "../../shared/records/records-client";
import { useNarrowScreen } from "../../shared/records/RecordPage";

/** What the two page views share that a column needs. */
interface PageRecord {
  id: string;
  version: string;
  displayName: string | null;
  sensitivity: string;
  archived: boolean;
  maskedFields: string[];
  allowedActions: string[];
}

/** The record as F-013's slots are given it. The register page holds the record's details itself, so `fields` is empty. */
function recordViewOf(table: "person" | "organisation", page: PageRecord): RecordView {
  return {
    id: page.id, table, version: page.version, displayName: page.displayName, state: page.archived ? "archived" : "active",
    sensitivity: page.sensitivity, fields: {}, maskedFields: page.maskedFields, allowedActions: page.allowedActions,
  };
}

interface SummaryColumnsProps {
  table: "person" | "organisation";
  record: PageRecord;
  /** The page's key details: Details, Owners, linked records and the rest. */
  children: ReactNode;
}

export function SummaryColumns({ table, record, children }: SummaryColumnsProps) {
  const narrow = useNarrowScreen();
  const slots = recordPageSlotsOf(table);
  if (!slots.timeline && !slots.assistant) return <>{children}</>;

  const recordView = recordViewOf(table, record);
  const columns: ReactNode[] = [<div key="key-details" data-testid="summary-column-key-details" style={{ minWidth: 0 }}>{children}</div>];
  if (slots.timeline) columns.push(<div key="timeline" data-testid="summary-column-timeline" style={{ minWidth: 0 }}>{slots.timeline(recordView)}</div>);
  if (slots.assistant) columns.push(<div key="assistant" data-testid="summary-column-assistant" style={{ minWidth: 0 }}>{slots.assistant(recordView)}</div>);
  return (
    <div style={{ display: "grid", gap: "var(--space-2)", gridTemplateColumns: narrow ? "1fr" : `repeat(${columns.length}, minmax(0, 1fr))` }}>
      {columns}
    </div>
  );
}
