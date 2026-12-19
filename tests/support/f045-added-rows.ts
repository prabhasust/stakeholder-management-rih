// The item ids F-045 adds to the records seed SYS-006 (pack 2.32.0): one Retail-facing person, four issues and four links
// (data/synthetic/policy-watch-plan.ts, numbered from 80001). An earlier feature's "only the new rows are new" check leaves out
// exactly these and nothing else, as it does for F-022 (tests/support/f022-added-rows.ts). The list holds only ids F-045 adds.
// F-045's feed and portal items (PACK-ITEM-720003, 720004, 730004, 740004) are in SYS-013 and SYS-023, not in SYS-006.

const F045_ADDED_ITEM_IDS: ReadonlySet<string> = new Set([
  "PACK-PER-80001",
  "PACK-ISS-80001", "PACK-ISS-80002", "PACK-ISS-80003", "PACK-ISS-80004",
  "PACK-LNK-80001", "PACK-LNK-80002", "PACK-LNK-80003", "PACK-LNK-80004",
  // The five policyWatch.* settings rows (planSettingRows), seeded at each definition's default so a started system can read.
  "PACK-SET-80001", "PACK-SET-80002", "PACK-SET-80003", "PACK-SET-80004", "PACK-SET-80005",
]);

/**
 * The row ids (not item ids) of those rows: the number 80001 to 80004 in the last group, as F022_ROW_ID names F-022's 600nn.
 * An earlier answer key lists such an id where one of F-045's issues links to a person it already described.
 */
export const F045_ROW_ID = /^5eed00\d\d-0000-4000-8000-00000008000[1-4]$/;

/** The four feed and portal items F-045 adds (SYS-013 and SYS-023): two policy items, one consultation and one submission. */
const F045_FEED_ITEM_IDS: readonly string[] = ["PACK-ITEM-720003", "PACK-ITEM-720004", "PACK-ITEM-730004", "PACK-ITEM-740004"];

/**
 * Whether a pack item is any item F-045 adds, the feed and portal items included. F-045's items are the last of the pack, after
 * F-015's role lens items, so a check of the pack's order sets them aside first.
 */
export const isF045Item = (itemId: string): boolean => F045_ADDED_ITEM_IDS.has(itemId) || F045_FEED_ITEM_IDS.includes(itemId);

/** The item id of every person, issue and link F-045 adds to the records seed. */
export const f045AddedItemIds = (): ReadonlySet<string> => F045_ADDED_ITEM_IDS;

/** Whether a seed record is one F-045 adds. */
export const isF045AddedRow = (itemId: string): boolean => F045_ADDED_ITEM_IDS.has(itemId);
