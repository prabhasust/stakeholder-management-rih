// Home: the "Recent interactions" card (F-051 FR-041, design-system.md 10). The card was drawn empty until F-016 supplied
// the interactions; this fills it. It reads the shared records door as the signed-in user, so the access rules, the
// masking and the removed-interaction rule (a removed interaction leaves every list, F-016 FR-035) all apply as they do in
// any other list. Plain TypeScript, so a unit test can run it; `use-recent-interactions-card.tsx` puts it on Home.
import type { HomeCardItem } from "../../shared/records/home-card-registry";
import type { ListQuery, RecordsClient } from "../../shared/records/records-client";

/** Five, newest first: the door default order for interactions is the same, but the card says it so it never depends on it. */
export const RECENT_INTERACTIONS_QUERY: ListQuery = { fields: ["subject", "occurredAt"], sort: "occurredAt", order: "desc", pageSize: 5 };

/** The interactions the user may open, newest first, as Home items. Each keeps the trust facts the door sent with it. */
export async function loadRecentInteractionItems(client: RecordsClient): Promise<HomeCardItem[]> {
  const { page } = await client.listRecords("interaction", RECENT_INTERACTIONS_QUERY);
  return page.records.flatMap((record) => {
    const subject = typeof record.fields.subject === "string" ? record.fields.subject : "";
    const title = record.displayName ?? subject;
    if (title === "") return [];
    const occurredAt = typeof record.fields.occurredAt === "string" ? record.fields.occurredAt : undefined;
    return [{
      title,
      href: `/interactions/${record.id}`,
      kind: "interaction" as const,
      ...(occurredAt === undefined ? {} : { occurredAt }),
      sensitivity: record.sensitivity,
      trust: record.trust,
    }];
  });
}
