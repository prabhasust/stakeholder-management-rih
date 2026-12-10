// Home: the "Recent interactions" card (F-051 FR-041, design-system.md 10; F-016 supplies the interactions). The card reads the
// records door for the interactions the user may open, newest first, and draws what comes back as Home items.
import { describe, expect, it, vi } from "vitest";
import type { ListQuery, RecordView, RecordsClient, TrustFacts } from "../../shared/records/records-client";
import { loadRecentInteractionItems, RECENT_INTERACTIONS_QUERY } from "./recent-interactions-row";

const TRUST: TrustFacts = { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const record = (id: string, subject: string, occurredAt: string): RecordView => ({
  id, table: "interaction", version: "1", displayName: subject, state: "active", sensitivity: "general",
  fields: { subject, occurredAt }, maskedFields: [], allowedActions: [], trust: TRUST,
});
const clientWith = (records: RecordView[]) => {
  const listRecords = vi.fn(async (_table: string, _query: ListQuery) => ({ page: { records, pageSize: 5 }, startedAgain: false }));
  return { client: { listRecords } as unknown as RecordsClient, listRecords };
};

describe("loadRecentInteractionItems", () => {
  it("asks the interaction table for five, newest first, with the subject and the date only", async () => {
    const { client, listRecords } = clientWith([]);
    await loadRecentInteractionItems(client);
    expect(listRecords).toHaveBeenCalledWith("interaction", RECENT_INTERACTIONS_QUERY);
    expect(RECENT_INTERACTIONS_QUERY).toEqual({ fields: ["subject", "occurredAt"], sort: "occurredAt", order: "desc", pageSize: 5 });
  });

  it("makes one Home item for each interaction, in the reply order, linked to its page and carrying its trust facts", async () => {
    const { client } = clientWith([
      record("00000000-0000-4000-8000-0000000000a1", "Briefing on the network plan", "2026-12-09T03:00:00Z"),
      record("00000000-0000-4000-8000-0000000000a2", "Site visit follow-up", "2026-12-02T01:00:00Z"),
    ]);
    const items = await loadRecentInteractionItems(client);
    expect(items.map((item) => item.title)).toEqual(["Briefing on the network plan", "Site visit follow-up"]);
    expect(items[0]).toMatchObject({
      href: "/interactions/00000000-0000-4000-8000-0000000000a1", kind: "interaction",
      occurredAt: "2026-12-09T03:00:00Z", sensitivity: "general", trust: TRUST,
    });
  });

  it("uses the subject when the record has no display name, and leaves out a record with neither", async () => {
    const named = { ...record("00000000-0000-4000-8000-0000000000a3", "Phone call", "2026-12-01T00:00:00Z"), displayName: null };
    const blank = { ...record("00000000-0000-4000-8000-0000000000a4", "", "2026-12-01T00:00:00Z"), displayName: null };
    const { client } = clientWith([named, blank]);
    expect((await loadRecentInteractionItems(client)).map((item) => item.title)).toEqual(["Phone call"]);
  });
});
