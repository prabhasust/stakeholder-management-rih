// The items F-031 appends to the pack, as a named list of ids (pack 2.31.0), so a check an earlier feature wrote can set them aside
// by name, as F-020 and F-033 did. Nothing else is tolerated: an earlier row that changed is still a failure of that check.
// The list is 256 items long today (DEC-F031-PACK-01 made F-031's own records meet the FR-025 counts alone); tests/integration/data-quality-pack.test.ts
// compares it with the pack, so a count that moves is found there and not hidden here.

export const F031_ITEM_COUNT = 256;

/** PACK-DQ-0001 to PACK-DQ-0256, in the order the pack holds them. */
export const F031_ITEM_IDS: readonly string[] = Array.from({ length: F031_ITEM_COUNT }, (_, index) => `PACK-DQ-${String(index + 1).padStart(4, "0")}`);

const NAMED = new Set(F031_ITEM_IDS);

/** True for an id F-031 adds. */
export const isF031Item = (itemId: string): boolean => NAMED.has(itemId);

/** A list of seed records with F-031's own rows left out, by item id; every other record is still compared in full. */
export function withoutF031<T extends { itemId: string }>(records: readonly T[]): T[] {
  return records.filter((record) => !isF031Item(record.itemId));
}
