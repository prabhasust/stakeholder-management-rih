// Home: the "Recent interactions" and "Upcoming engagement" cards (F-051 FR-041, design-system.md 10). Both were drawn
// empty until F-016 supplied the interactions; this fills them. One read of the shared records door, as the signed-in
// user, feeds both, so the access rules, the masking and the removed-interaction rule (a removed interaction leaves every
// list, F-016 FR-035) apply as in any other list. Plain TypeScript, so a unit test can run it;
// `use-home-interaction-cards.tsx` puts the two cards on Home.
import type { HomeCardItem } from "../../shared/records/home-card-registry";
import type { ListQuery, RecordView, RecordsClient } from "../../shared/records/records-client";

/**
 * Newest first, one page of 25. The door cannot filter by date, so the page is split here: what is still ahead is at
 * the top of a newest-first page. ASSUMPTION: fewer than 25 interactions a user may open are dated in the future; with
 * more, Recent would be short until they pass. The synthetic pack has three.
 */
export const HOME_INTERACTIONS_QUERY: ListQuery = { fields: ["subject", "occurredAt", "status"], sort: "occurredAt", order: "desc", pageSize: 25 };
const CARD_SIZE = 5;

export interface HomeInteractionRows {
  /** What has happened, newest first. */
  recent: HomeCardItem[];
  /** What is still ahead, soonest first. */
  upcoming: HomeCardItem[];
}

/** One interaction as a Home item, or nothing when it has no title or no date to place it by. */
function itemOf(record: RecordView): HomeCardItem | undefined {
  const subject = typeof record.fields.subject === "string" ? record.fields.subject : "";
  const title = record.displayName ?? subject;
  const occurredAt = typeof record.fields.occurredAt === "string" ? record.fields.occurredAt : "";
  if (title === "" || occurredAt === "") return undefined;
  const item: HomeCardItem = {
    title,
    href: `/interactions/${record.id}`,
    kind: "interaction",
    occurredAt,
    // A planned interaction not yet confirmed says so in a word; a confirmed one needs no word.
    ...(record.fields.status === "draft" ? { statusWord: "Draft" } : {}),
    sensitivity: record.sensitivity,
    trust: record.trust,
  };
  return item;
}

/** Reads once and splits: an interaction at or before `now` has happened; one after it is upcoming. */
export async function loadHomeInteractionRows(client: RecordsClient, now: Date = new Date()): Promise<HomeInteractionRows> {
  const { page } = await client.listRecords("interaction", HOME_INTERACTIONS_QUERY);
  const items = page.records.map(itemOf).filter((item): item is HomeCardItem => item !== undefined);
  const isAhead = (item: HomeCardItem) => new Date(item.occurredAt!).getTime() > now.getTime();
  return {
    recent: items.filter((item) => !isAhead(item)).slice(0, CARD_SIZE),
    upcoming: items.filter(isAhead).reverse().slice(0, CARD_SIZE),
  };
}
