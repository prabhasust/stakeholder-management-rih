// Content later features give the record page (F-013 FR-016, FR-043; contracts/building-blocks-ui.md "Registries"):
// "Why can I see this?" (F-020), the timeline column (F-016) and the assistant column (F-022), per table. A slot no
// feature fills is not shown at all.
import type { ReactNode } from "react";
import type { RecordView } from "./records-client";

/** A tab a feature adds to a record page (F-050 FR-059). It shows only while the feature has registered it. */
export interface RecordPageTab {
  id: string;
  label: string;
  /** Given the record's id only: a tab a feature adds works for every kind of record page (person, organisation, commitment). */
  content: (record: Pick<RecordView, "id">) => ReactNode;
}

export interface RecordPageSlots {
  whyCanISeeThis?: (record: RecordView) => ReactNode;
  timeline?: (record: RecordView) => ReactNode;
  assistant?: (record: RecordView) => ReactNode;
  /** F-018: the documents card of an interaction's page, which F-016 draws without a `RecordView`. */
  documents?: (record: Pick<RecordView, "id">) => ReactNode;
  /**
   * F-024 (CR-F024-04): a record's Documents tab. The person and organisation pages draw it as their "Documents" tab;
   * the interaction page draws it after F-018's card, and the commitment and risk pages below their related lists.
   */
  documentsTab?: (record: Pick<RecordView, "id">) => ReactNode;
  /** F-025 (CR-F025-03 part B): a mark at the far right of a person's roles line, and in an organisation's header. */
  headerMark?: (record: Pick<RecordView, "id">) => ReactNode;
  /** F-025 (CR-F025-03 part B): sections after the linked records in the Summary tab of a person or organisation. */
  summarySections?: (record: Pick<RecordView, "id">) => ReactNode;
  /**
   * F-045 (CR-F045-14): sections of linked items, drawn right after `summarySections` on a person's Summary tab and on the issue page.
   * Its own slot, so a feature that fills it cannot replace the relationship sections another feature put in `summarySections`.
   */
  linkedSections?: (record: Pick<RecordView, "id">) => ReactNode;
  tabs?: readonly RecordPageTab[];
}

/** The order a record page's tabs take, whoever adds them (UI-27). A tab with another id keeps its place after these. */
export const RECORD_TAB_ORDER = ["summary", "details", "roles-seen", "timeline", "activity", "commitments", "documents"] as const;

/** The tabs in the order of `RECORD_TAB_ORDER`; tabs it does not name keep the order given, after the named ones. */
export function orderRecordTabs<T extends { id: string }>(tabs: readonly T[]): T[] {
  const place = (tab: T) => {
    const index = (RECORD_TAB_ORDER as readonly string[]).indexOf(tab.id);
    return index === -1 ? RECORD_TAB_ORDER.length : index;
  };
  // Array.prototype.sort is stable, so tabs with the same place stay in the order given.
  return [...tabs].sort((first, second) => place(first) - place(second));
}

const slotsByTable = new Map<string, RecordPageSlots>();

/** Fills one or more slots of a table's record page. Returns the way to empty them again. */
export function registerRecordPageSlots(table: string, slots: RecordPageSlots): () => void {
  slotsByTable.set(table, { ...slotsByTable.get(table), ...slots });
  return () => {
    const kept = { ...slotsByTable.get(table) };
    for (const name of Object.keys(slots) as Array<keyof RecordPageSlots>) delete kept[name];
    slotsByTable.set(table, kept);
  };
}

/** The tabs features added to a table's record page, drawn for this record, in the order they were registered. */
export function registeredTabsOf(table: string, record: Pick<RecordView, "id">): Array<{ id: string; label: string; content: ReactNode }> {
  return (slotsByTable.get(table)?.tabs ?? []).map((tab) => ({ id: tab.id, label: tab.label, content: tab.content(record) }));
}

/** The filled slots of a table's record page (none when no feature fills any). */
export function recordPageSlotsOf(table: string): RecordPageSlots {
  return { ...slotsByTable.get(table) };
}
