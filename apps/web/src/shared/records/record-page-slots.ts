// Content later features give the record page (F-013 FR-016, FR-043; contracts/building-blocks-ui.md "Registries"):
// "Why can I see this?" (F-020), the timeline column (F-016) and the assistant column (F-022), per table. A slot no
// feature fills is not shown at all.
import type { ReactNode } from "react";
import type { RecordView } from "./records-client";

export interface RecordPageSlots {
  whyCanISeeThis?: (record: RecordView) => ReactNode;
  timeline?: (record: RecordView) => ReactNode;
  assistant?: (record: RecordView) => ReactNode;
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

/** The filled slots of a table's record page (none when no feature fills any). */
export function recordPageSlotsOf(table: string): RecordPageSlots {
  return { ...slotsByTable.get(table) };
}
