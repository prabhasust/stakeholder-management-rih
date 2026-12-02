// Exactly-once writes (FR-005, FR-043, NFR-INT-03; connector specification §6, R-06).
// A save is repeated inside one call only when the store did not apply it: it was throttled or unavailable.
// A save whose attempt timed out is never repeated here, because the store may have applied it; the caller
// decides, and a repeat of `createRecord` is a new call with a new id. The connector keeps no queue and no copy.
import type { SharedErrorCategory } from "../shared/types";

/** The failures a save may be repeated after, inside the same call. A timeout is not one of them. */
export function isRepeatableForWrite(category: SharedErrorCategory): boolean {
  return category === "unavailable" || category === "throttled";
}

/**
 * Returns whether a stored row already holds every value a save sent. Used only after a repeated save was
 * refused as out of date or as already existing: if the row holds what was sent, the earlier attempt was
 * applied and the call succeeded. Lookup addresses (`@odata.bind`) are not compared; the row shows them as ids.
 */
export function rowHoldsValues(row: Record<string, unknown>, sent: Record<string, unknown>): boolean {
  const plain = Object.entries(sent).filter(([column]) => !column.includes("@"));
  return plain.length > 0 && plain.every(([column, value]) => JSON.stringify(row[column]) === JSON.stringify(value));
}
