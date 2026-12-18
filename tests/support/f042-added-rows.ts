// What F-042 (pack 2.32.0) adds to the records seed, so an earlier feature's pinned counts can leave out exactly that row and
// nothing else (DEC-F031-PACK-01: earlier tests and keys may gain F-042's ids and the counts that follow). F-042 adds one
// hub-only commitment, the own-G test item of data-model section 8; it changes no earlier row.

/** The item id of the one record F-042 adds to the records seed. */
export const F042_OWN_G_ITEM_ID = "TESTITEM-OWN-G-COMMITMENT";

/** The row id of that commitment; the interaction answer key lists it in `commitmentOrder`. */
export const F042_OWN_G_ROW_ID = "5eed0005-0000-4000-8000-00000f042001";

/** The pack items F-042 adds, last of all: 300 reference rows (60 projects, 240 sites) and the test items. */
const F042_PACK_ITEM_ID = /^(REF-(PRJ|SITE)-\d+|TESTITEM-[A-Z0-9-]+)$/;

/** `items` without the pack items F-042 adds, which sit at the very end of the pack (generate-pack.ts). */
export function withoutF042PackItems<T extends { itemId: string }>(items: readonly T[]): T[] {
  return items.filter((item) => !F042_PACK_ITEM_ID.test(item.itemId));
}

/** Whether a seed record is the one F-042 adds. */
export function isF042Row(itemId: string): boolean {
  return itemId === F042_OWN_G_ITEM_ID;
}
