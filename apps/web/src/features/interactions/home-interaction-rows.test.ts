// Home: the "Recent interactions" and "Upcoming engagement" cards (F-051 FR-041, design-system.md 10; F-016 supplies the
// interactions). One read of the records door, newest first, feeds both: what has happened goes to Recent, what is still
// ahead goes to Upcoming, soonest first.
import { describe, expect, it, vi } from "vitest";
import type { ListQuery, RecordView, RecordsClient, TrustFacts } from "../../shared/records/records-client";
import { HOME_INTERACTIONS_QUERY, loadHomeInteractionRows } from "./home-interaction-rows";

const NOW = new Date("2026-12-10T00:00:00Z");
const TRUST: TrustFacts = { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const record = (n: number, subject: string, occurredAt: string, status = "confirmed"): RecordView => ({
  id: id(n), table: "interaction", version: "1", displayName: subject, state: "active", sensitivity: "general",
  fields: { subject, occurredAt, status }, maskedFields: [], allowedActions: [], trust: TRUST,
});
const clientWith = (records: RecordView[]) => {
  const listRecords = vi.fn(async (_table: string, _query: ListQuery) => ({ page: { records, pageSize: 25 }, startedAgain: false }));
  return { client: { listRecords } as unknown as RecordsClient, listRecords };
};

describe("loadHomeInteractionRows", () => {
  it("reads the interaction table once, newest first, a page of 25, with the subject, date and status only", async () => {
    const { client, listRecords } = clientWith([]);
    await loadHomeInteractionRows(client, NOW);
    expect(listRecords).toHaveBeenCalledTimes(1);
    expect(listRecords).toHaveBeenCalledWith("interaction", HOME_INTERACTIONS_QUERY);
    expect(HOME_INTERACTIONS_QUERY).toEqual({ fields: ["subject", "occurredAt", "status"], sort: "occurredAt", order: "desc", pageSize: 25 });
  });

  it("puts what is ahead in Upcoming, soonest first, and what has happened in Recent, newest first", async () => {
    const { client } = clientWith([
      record(1, "Planning meeting in ten days", "2026-12-20T01:00:00Z"),
      record(2, "Call in five days", "2026-12-15T01:00:00Z"),
      record(3, "Briefing yesterday", "2026-12-09T01:00:00Z"),
      record(4, "Site visit last week", "2026-12-03T01:00:00Z"),
    ]);
    const rows = await loadHomeInteractionRows(client, NOW);
    expect(rows.upcoming.map((item) => item.title)).toEqual(["Call in five days", "Planning meeting in ten days"]);
    expect(rows.recent.map((item) => item.title)).toEqual(["Briefing yesterday", "Site visit last week"]);
    expect(rows.upcoming[0]).toMatchObject({ href: `/interactions/${id(2)}`, kind: "interaction", occurredAt: "2026-12-15T01:00:00Z", sensitivity: "general", trust: TRUST });
  });

  it("counts an interaction at this very moment as happened", async () => {
    const { client } = clientWith([record(5, "Now", "2026-12-10T00:00:00Z")]);
    const rows = await loadHomeInteractionRows(client, NOW);
    expect(rows.recent.map((item) => item.title)).toEqual(["Now"]);
    expect(rows.upcoming).toEqual([]);
  });

  it("says Draft on an upcoming draft, and nothing on a confirmed one", async () => {
    const { client } = clientWith([record(6, "Draft agenda meeting", "2026-12-14T01:00:00Z", "draft"), record(7, "Confirmed call", "2026-12-12T01:00:00Z")]);
    const rows = await loadHomeInteractionRows(client, NOW);
    expect(rows.upcoming.map((item) => item.statusWord)).toEqual([undefined, "Draft"]);
  });

  it("keeps at most five in each card", async () => {
    const future = Array.from({ length: 7 }, (_, n) => record(10 + n, `Ahead ${n}`, `2026-12-${String(25 - n).padStart(2, "0")}T01:00:00Z`));
    const past = Array.from({ length: 7 }, (_, n) => record(20 + n, `Past ${n}`, `2026-11-${String(25 - n).padStart(2, "0")}T01:00:00Z`));
    const rows = await loadHomeInteractionRows(clientWith([...future, ...past]).client, NOW);
    expect(rows.upcoming.map((item) => item.title)).toEqual(["Ahead 6", "Ahead 5", "Ahead 4", "Ahead 3", "Ahead 2"]);
    expect(rows.recent.map((item) => item.title)).toEqual(["Past 0", "Past 1", "Past 2", "Past 3", "Past 4"]);
  });

  it("uses the subject when the record has no display name, and leaves out a record with neither or with no date", async () => {
    const named = { ...record(8, "Phone call", "2026-12-01T00:00:00Z"), displayName: null };
    const blank = { ...record(9, "", "2026-12-01T00:00:00Z"), displayName: null };
    const undated = { ...record(30, "No date", ""), fields: { subject: "No date", status: "confirmed" } };
    const rows = await loadHomeInteractionRows(clientWith([named, blank, undated]).client, NOW);
    expect(rows.recent.map((item) => item.title)).toEqual(["Phone call"]);
    expect(rows.upcoming).toEqual([]);
  });
});
