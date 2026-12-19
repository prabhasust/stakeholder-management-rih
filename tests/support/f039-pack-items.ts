// The items F-039 adds to the pack (pack 2.34.0), as a named list of ids, so a check an earlier feature wrote can set them aside
// by name, as tests/support/f031-pack-items.ts does for F-031. Nothing else is tolerated: an earlier item that changed is still a failure.
// F-039 puts them after F-031's, so no earlier item moves (pr-feedback-2, point 4). tests/unit/f039-seed-items.test.ts checks the
// counts (10 accounts, 40 contacts, 20 calls, 30 submissions), so a count that moves is found there and not hidden here.

/** [block digit, how many items] for accounts, contacts, power app calls and portal submissions. */
const BLOCKS: ReadonlyArray<readonly [number, number]> = [[0, 10], [1, 40], [2, 20], [3, 30]];

/** PACK-ITEM-390001 to PACK-ITEM-393030, in the order the pack holds them. */
export const F039_ITEM_IDS: readonly string[] = BLOCKS.flatMap(([block, count]) =>
  Array.from({ length: count }, (_, index) => `PACK-ITEM-39${block}${String(index + 1).padStart(3, "0")}`));

const NAMED = new Set(F039_ITEM_IDS);

/** True for an id F-039 adds. */
export const isF039Item = (itemId: string): boolean => NAMED.has(itemId);
