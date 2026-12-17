// F-030 (PR feedback 3, ruling 1): which seed rows are the briefing's, so a records mock run can leave them out. An earlier feature's test
// counts and lists the records of the pack it was written against, and its list, feed, total and answer key do not move for a later
// feature's rows. A run keeps the rows only when told to (`briefingRows` on the records mock).
import type { MockSeed } from "../shared/seed-loader";

/** F-030's records seed rows are numbered from 30001 (`PACK-RSK-30001`); no earlier feature numbers a row that high. */
export const BRIEFING_ROW_ITEM_ID = /^PACK-[A-Z]+-3\d{4}$/;

/** The records seed without the briefing rows. */
export function withoutBriefingRows(seed: MockSeed): MockSeed {
  return { ...seed, records: (seed.records ?? []).filter((record) => !BRIEFING_ROW_ITEM_ID.test(String((record as { itemId?: string }).itemId ?? ""))) };
}
