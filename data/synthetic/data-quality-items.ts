// F-031 T028 to T032 (FR-025, FR-027): the data quality step's rows for the records seed (SYS-006), made from the layout
// (data-quality-layout.ts) and not by hand: the people, organisations, issues and positions of each case, the interactions and links of the
// stale and digest cases, owner assignments, the digest settings and the digest choices (item ids `PACK-DQ-nnnn`, written at build time
// under waiver WVR-002). They are all NEW rows: no earlier item is changed (pr feedback 4, ruling 1), so every earlier answer key made from
// earlier rows stays as it was. Every value is invented, and every date is an offset from T (2026-12-01).
import { makeHubRecordItem, recordOwnerFor, referenceRowPlacement, type Placement, type RecordPerson } from "./hub-records";
import type { DataQualityLayout, NewRow } from "./data-quality-layout";
import type { PackItem } from "./types";

/** Where a new row sits: its own scope and level, and the accountable owner of that scope as its responsible person. */
const placementOf = (people: readonly RecordPerson[], row: NewRow): Placement => {
  // A setting keeps the reference owner (a hub administrator); its date is the layout's own, as the pack schema allows no offset below -730 days.
  if (row.kind === "setting") return { ...referenceRowPlacement(people, row.number), dateOffset: -row.daysBeforeT };
  const responsiblePersonId = row.kind === "digest-choice" ? String(row.form._srih_user_value) : recordOwnerFor(row.scope, people).hubUserId;
  return { scope: row.scope, sensitivity: row.sensitivity, responsiblePersonId, dateOffset: -row.daysBeforeT };
};

/** Every new row as a pack item, in the order the layout made them. */
export function dataQualityItemsOf(layout: DataQualityLayout, people: readonly RecordPerson[]): PackItem[] {
  return layout.newRows.map((row) => ({ ...makeHubRecordItem(row.kind, row.number, row.form, placementOf(people, row), row.dataClass), itemId: row.itemId }));
}

