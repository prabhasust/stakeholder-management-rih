// The item ids F-022 adds to the records seed (pack 2.31.0), so an earlier feature's "only the new rows are new" check can
// leave out exactly those and nothing else, as F-020 and F-033 did. The list holds only ids F-022 adds. It holds no earlier
// record: the placeholder positions and versions F-022 changes are earlier records, and they are compared, not listed
// (see implementation-notes.md, "Earlier records F-022 changes").
import { readFileSync } from "node:fs";
import { layoutMessageLibrary } from "../../data/synthetic/message-library-layout";
import { messageLibraryItemsOf } from "../../data/synthetic/message-library-items";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";

let ids: ReadonlySet<string> | undefined;

/** The item id of every interaction, issue, position, version and link F-022 adds. */
export function f022AddedItemIds(): ReadonlySet<string> {
  if (ids === undefined) {
    const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
    ids = new Set(messageLibraryItemsOf(layoutMessageLibrary(users)).map((item) => item.itemId));
  }
  return ids;
}

/** Whether a seed record is one F-022 adds. */
export const isF022AddedRow = (itemId: string): boolean => f022AddedItemIds().has(itemId);
