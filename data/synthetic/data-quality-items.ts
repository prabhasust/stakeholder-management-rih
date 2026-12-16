// F-031 T028 to T032 (FR-025, FR-027): the data quality step's rows for the records seed (SYS-006). Two parts, both made from the
// layout (data-quality-layout.ts) and neither by hand:
//   1. the NEW rows: four positions, the interactions and links of the stale and digest cases, owner assignments, the digest
//      settings and the digest choices (item ids `PACK-DQ-nnnn`, written at build time under waiver WVR-002);
//   2. the PATCHES: the steward, review date and marks written on EARLIER rows. The layout reads the rows of the unpatched items, so
//      every earlier answer key made from earlier rows stays as it was, and only the items the step names change.
// Every value is invented, and every date is an offset from T (2026-12-01).
import { makeHubRecordItem, recordOwnerFor, referenceRowPlacement, type Placement, type RecordPerson } from "./hub-records";
import type { DataQualityLayout, Form, NewRow } from "./data-quality-layout";
import type { PackItem } from "./types";

/** Where a new row sits: its own scope and level, and the accountable owner of that scope as its responsible person. */
const placementOf = (people: readonly RecordPerson[], row: NewRow): Placement => {
  if (row.kind === "setting") return referenceRowPlacement(people, row.number);
  const responsiblePersonId = row.kind === "digest-choice" ? String(row.form._srih_user_value) : recordOwnerFor(row.scope, people).hubUserId;
  return { scope: row.scope, sensitivity: row.sensitivity, responsiblePersonId, dateOffset: -row.daysBeforeT };
};

/** Every new row as a pack item, in the order the layout made them. */
export function dataQualityItemsOf(layout: DataQualityLayout, people: readonly RecordPerson[]): PackItem[] {
  return layout.newRows.map((row) => ({ ...makeHubRecordItem(row.kind, row.number, row.form, placementOf(people, row), row.dataClass), itemId: row.itemId }));
}

/**
 * The earlier items with the step's columns written on their rows. An item the step leaves alone is returned as it is, so every
 * other earlier item stays byte-identical. A hub record holds its row in both forms; the access plant issue holds its own form,
 * from which the seed builds the row, so the one column the step writes there (the steward) goes on that form.
 */
export function withDataQualityPatches(items: readonly PackItem[], layout: DataQualityLayout): PackItem[] {
  return items.map((item) => {
    const patch: Form | undefined = layout.patches.get(item.itemId);
    if (patch === undefined) return item;
    if (item.hubRecord) return { ...item, realInterfaceForm: { ...item.realInterfaceForm, ...patch }, mockSeedForm: { ...item.mockSeedForm, ...patch } };
    return { ...item, realInterfaceForm: { ...item.realInterfaceForm, ...patch } };
  });
}
