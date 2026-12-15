// The "Interactions" tab of a person's or organisation's page (F-016 CR-F016-03 part A; design-system.md 12.1): what the
// interaction feature puts in the record page's timeline slot. With the slot empty there is no tab.
// The tab is kept drawn while another is chosen, so the page reads the history once, when it opens, and can state a fact
// from it (a person's "Last contact").
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
import type { RecordTab } from "../../shared/records/RecordPage";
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

/**
 * F-024 (CR-F024-04 A): the Documents tab, as a list so a page can spread it among its own; empty when F-024 has not
 * filled the slot.
 */
export function documentsTabsOf(table: "person" | "organisation", recordId: string): RecordTab[] {
  const { documentsTab } = recordPageSlotsOf(table);
  return documentsTab === undefined ? [] : [{ id: "documents", label: "Documents", content: documentsTab({ id: recordId }) }];
}

/** The tab, as a list so a page can spread it among its own: empty when no feature fills the slot. */
export function interactionTabsOf(table: "person" | "organisation", record: PageRecord): RecordTab[] {
  const { timeline } = recordPageSlotsOf(table);
  if (timeline === undefined) return [];
  const content = <div className="register-history" data-testid="summary-column-timeline">{timeline(recordViewOf(table, record))}</div>;
  return [{ id: "interactions", label: "Interactions", content, keepMounted: true }];
}
