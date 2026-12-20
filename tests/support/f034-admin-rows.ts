// What F-034 (pack 2.29.0) adds to the records seed, so an earlier feature's pinned checks can leave out exactly those rows
// and nothing else (pr review pass 2, blocking 3). F-034 adds rows only and changes no earlier row, so every earlier row is
// still compared in full. Its rows are the administration items of data-model.md section 11 (FR-033; plan CR-12): reference
// values, settings, assessments, one issue under a retired category, one interaction, links, one commitment with no due
// date, usage marks, capture items, AI suggestions and manual results. Each has an item id `PACK-ADM-nnnn`
// (data/synthetic/admin-items.ts), a prefix no other feature uses.
import { isF031Item } from "./f031-pack-items";
import { recordsOf, type Row } from "./register-pack";

/** The item id of every F-034 administration item. */
const F034_ITEM_ID = /^PACK-ADM-\d{4}$/;

/** Whether a seed record is one of the administration items F-034 adds. */
export function isF034Row(itemId: string): boolean {
  return F034_ITEM_ID.test(itemId);
}

/** The rows of one entity set in the records seed, with F-034's administration rows left out. */
export function rowsWithoutF034(entitySet: string, withoutF031Too = false): Row[] {
  return recordsOf(entitySet).filter((record) => !isF034Row(record.itemId) && !(withoutF031Too && isF031Item(record.itemId))).map((record) => record.mockSeedForm);
}

/**
 * The row ids of F-034's administration rows in one entity set, read from the column that holds each row's own id (for
 * example `srih_commitmentid`). A system test sees rows by these ids, not by item id.
 */
export function f034RowIdsOf(entitySet: string, idColumn: string): Set<string> {
  return new Set(recordsOf(entitySet).filter((record) => isF034Row(record.itemId)).map((record) => String(record.mockSeedForm[idColumn])));
}
