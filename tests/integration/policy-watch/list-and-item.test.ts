// F-045 T041 (T-LIST-01, T-LIST-02, T-LIST-03, T-LIST-05, T-LIST-07; FR-003, FR-004, FR-002, US1-1, US1-2, US1-6): `listWatchItems` and
// `getWatchItem` as each seeded user, over the records mock after the watch read has stored the pack's feed items.
//   - Each user's list holds exactly the items the answer key says they see (0 missing, 0 extra), and the case count is above zero.
//   - A row shows kind, title, organisation, publication date and, for a consultation, opening date, closing date and Open or Closed.
//   - B4 is Open with the closing date at T plus 21 days; its item shows questions and the paper link, and no request is made for the paper.
//   - Filters by kind, organisation and Open or Closed, and the closing-date sort, return the stored subset in order; the page limit is 50.
//   - A consultation already closed when first read is stored as a policy item and listed as one (T-LIST-07).
//   - A hidden item answers exactly as a missing one.
// Suggestions, links, receipts and read health arrive with US2 to US4: here they are empty. The subset a filter must return is worked
// out from the records mock's own rows, not from the door under test. Synthetic data only.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { daysFromT } from "../../helpers/public-sources-harness";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

// These tests make many real door calls on a started mock; the 5 s default is too tight when files run in parallel.
vi.setConfig({ testTimeout: 30_000 });

const DAY = 86_400_000;
const B4 = "PACK-ITEM-730001";
const CLOSED_AT_FIRST_READ = "PACK-ITEM-730002";
const CLOSES_IN_A_WEEK = "PACK-ITEM-730004";
const UNKNOWN_ID = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";

let bench: JobBench;
let hubIdOf: Map<string, string>;
let sourceIdOf: Map<string, string>;
let stored: Array<Record<string, unknown>>;

beforeAll(async () => {
  bench = await startJobBench();
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const mock = bench.harness.records.running;
  stored = mock.mock.readRows(mock.run.runId, "srih_watchitems");
  hubIdOf = new Map(stored.map((row) => [String(row.srih_sourceitemid), String(row.srih_watchitemid)]));
  sourceIdOf = new Map(stored.map((row) => [String(row.srih_watchitemid), String(row.srih_sourceitemid)]));
});
afterAll(async () => { await bench.close(); });

type Row = { id: string; kind: string; title: string; organisationName: string; publishedAt: string; opensAt?: string; closesAt?: string; consultationStatus?: string; suggestionCount: number };
type Page = { items: Row[]; nextCursor?: string; sourceHealth: { latestReadFailed: boolean }; organisations?: string[] };

const call = (user: string, path: string, query?: Record<string, string>) => bench.harness.callDoor(user, "GET", path, { query });

/**
 * Every page of a list, following the cursor; each reply is checked against the contract. A user with no hub role at all is refused
 * with 403 (F-013's convention for a list, record-door-problems.ts): they see nothing, which is an empty list here.
 */
async function listAll(user: string, query: Record<string, string> = {}): Promise<Row[]> {
  const rows: Row[] = [];
  let cursor: string | undefined;
  for (let pages = 0; pages < 20; pages += 1) {
    const reply = await call(user, "/items", cursor === undefined ? query : { ...query, cursor });
    if (reply.status === 403) {
      expect(reply.body).toEqual({ kind: "not_allowed" });
      return [];
    }
    expect(reply.status).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const page = reply.body as Page;
    rows.push(...page.items);
    cursor = page.nextCursor;
    if (cursor === undefined) return rows;
  }
  throw new Error("The list did not end.");
}

const sourceItemsOf = (rows: Row[]) => rows.map((row) => sourceIdOf.get(row.id));

interface KeyUser { hubUserId: string; seesItem: boolean; mayAct?: boolean }
/** The first feed item of each key entry that the watch stores, with the users the key says do or do not see it. */
function keyCases(): Array<{ caseId: string; sourceItemId: string; users: KeyUser[] }> {
  return bench.harness.answerKey().entries.flatMap((entry) => {
    const itemId = (entry.itemIds as string[]).find((id) => hubIdOf.has(id));
    return itemId === undefined || (entry.users as KeyUser[]).length === 0 ? [] : [{ caseId: entry.caseId, sourceItemId: itemId, users: entry.users as KeyUser[] }];
  });
}

describe("T-LIST-01 each user's list is what the answer key says (fr_003, fr_005)", () => {
  it("fr_003 every key user sees the item or not as the key says, in the list, with 0 missing and 0 extra", async () => {
    const cases = keyCases();
    expect(cases.length).toBeGreaterThan(5);
    let ran = 0;
    const lists = new Map<string, Set<string | undefined>>();
    for (const { caseId, sourceItemId, users } of cases) {
      for (const user of users) {
        if (!lists.has(user.hubUserId)) lists.set(user.hubUserId, new Set(sourceItemsOf(await listAll(user.hubUserId))));
        expect(lists.get(user.hubUserId)!.has(sourceItemId), `${caseId} ${sourceItemId} for ${user.hubUserId}`).toBe(user.seesItem);
        ran += 1;
      }
    }
    expect(ran).toBeGreaterThan(20);
  });

  it("fr_005 a user the key says sees nothing gets an empty list, and the Network users see the same items", async () => {
    const noAccess = bench.harness.answerKey().entries.find((entry) => entry.caseId === "no-access-users")!.users as KeyUser[];
    const blind = noAccess.filter((user) => !user.seesItem);
    expect(blind.length).toBe(2);
    for (const user of blind) expect(await listAll(user.hubUserId)).toEqual([]);
    const seeing = noAccess.find((user) => user.seesItem)!;
    expect((await listAll(seeing.hubUserId)).length).toBe(stored.length);
  });
});

describe("T-LIST-02 a row and the item page (fr_003, fr_004)", () => {
  const LEAD = () => (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;

  it("fr_003 B4 is Open, closes at T plus 21 days, and its row carries what the list shows and nothing more", async () => {
    const row = (await listAll(LEAD())).find((candidate) => sourceIdOf.get(candidate.id) === B4)!;
    expect(row).toMatchObject({ kind: "consultation", consultationStatus: "open" });
    // US2 (T060): the row counts the people and issues suggested to this user; the exact counts are checked in suggestions.test.ts.
    expect(row.suggestionCount).toBeGreaterThan(0);
    expect(Date.parse(row.closesAt!)).toBe(daysFromT(21).getTime());
    expect(Date.parse(row.opensAt!)).toBeLessThan(daysFromT(0).getTime());
    for (const field of ["title", "organisationName", "publishedAt"] as const) expect(row[field]).toBeTruthy();
    expect(Object.keys(row).sort()).toEqual(["closesAt", "consultationStatus", "id", "kind", "opensAt", "organisationName", "publishedAt", "suggestionCount", "title"]);
  });

  it("fr_004 the item page shows the questions and the paper link, and makes no request for the paper", async () => {
    const feedsBefore = bench.harness.sources.feedsMock.requestLog(bench.harness.feedsRun.runId).length;
    const portalBefore = bench.harness.sources.portalMock.requestLog(bench.harness.portalRun.runId).length;
    const reply = await call(LEAD(), `/items/${hubIdOf.get(B4)}`);
    expect(reply.status).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const item = reply.body as { questions: string[]; paper: { link: string; title: string }; link: string; sensitivity: string; suggestions: unknown; links: unknown[]; receipts: unknown[] };
    expect(item.questions.length).toBeGreaterThan(0);
    expect(item.paper.link).toMatch(/^https?:\/\//);
    expect(item.link).toMatch(/^https?:\/\//);
    expect(item.sensitivity).toBe("general");
    // US2 (T060): B4's organisation has people and an Open issue, so there are suggestions; suggestions.test.ts checks them against the key.
    expect(item.suggestions).toMatchObject({ moreNotShown: false });
    expect((item.suggestions as { people: unknown[] }).people.length).toBeGreaterThan(0);
    expect(item.links).toEqual([]);
    expect(item.receipts).toEqual([]);
    expect(bench.harness.sources.feedsMock.requestLog(bench.harness.feedsRun.runId)).toHaveLength(feedsBefore);
    expect(bench.harness.sources.portalMock.requestLog(bench.harness.portalRun.runId)).toHaveLength(portalBefore);
  });

  it("fr_004 actions are all true for a user with the Q4 right and all false for one without", async () => {
    const users = bench.harness.answerKey().entries[0].users as KeyUser[];
    for (const user of users) {
      const reply = await call(user.hubUserId, `/items/${hubIdOf.get("PACK-ITEM-720001")}`);
      const actions = (reply.body as { actions: Record<string, boolean> }).actions;
      expect(Object.values(actions), user.hubUserId).toEqual(Array(4).fill(user.mayAct === true));
    }
  });

  it("fr_005 a hidden item answers exactly as a missing one, byte for byte", async () => {
    const blind = (bench.harness.answerKey().entries.find((entry) => entry.caseId === "no-access-users")!.users as KeyUser[]).filter((user) => !user.seesItem);
    for (const user of blind) {
      const hidden = await call(user.hubUserId, `/items/${hubIdOf.get("PACK-ITEM-720001")}`);
      const missing = await call(user.hubUserId, `/items/${UNKNOWN_ID}`);
      // A user with no hub role at all is refused (403) for any id, as F-013's one-record doors do; every other user gets 404.
      expect([403, 404]).toContain(hidden.status);
      expect(hidden.status).toBe(missing.status);
      expect(JSON.stringify(hidden.body)).toBe(JSON.stringify(missing.body));
    }
  });

  it("fr_004 an id that is not an id is a 400 naming the field, before any read", async () => {
    const reply = await call(LEAD(), "/items/not-an-id");
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ kind: "bad_request", field: "id" });
  });
});

describe("T-LIST-03 a consultation closes (fr_003)", () => {
  it("fr_003 PACK-ITEM-730004 is Open at T and Closed after T plus 7 days, and the filter follows", async () => {
    const lead = (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;
    const statusOf = async () => (await listAll(lead)).find((row) => sourceIdOf.get(row.id) === CLOSES_IN_A_WEEK)!.consultationStatus;
    expect(await statusOf()).toBe("open");
    expect(sourceItemsOf(await listAll(lead, { consultationStatus: "closed" }))).not.toContain(CLOSES_IN_A_WEEK);
    bench.advance(7 * DAY + 60_000);
    expect(await statusOf()).toBe("closed");
    expect(sourceItemsOf(await listAll(lead, { consultationStatus: "closed" }))).toContain(CLOSES_IN_A_WEEK);
    expect(sourceItemsOf(await listAll(lead, { consultationStatus: "open" }))).not.toContain(CLOSES_IN_A_WEEK);
  });
});

describe("T-LIST-05 filters, sort and page size (fr_003, fr_006)", () => {
  const lead = () => (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;
  const stamp = (row: Record<string, unknown>, field: string) => Date.parse(String(row[field]));

  it("fr_003 the kind filter returns exactly the stored items of that kind", async () => {
    for (const kind of ["policy_item", "consultation"]) {
      const expected = stored.filter((row) => row.srih_kind === kind || row.srih_kind === (kind === "consultation" ? 100000001 : 100000000)).length;
      const rows = await listAll(lead(), { kind });
      expect(rows.every((row) => row.kind === kind)).toBe(true);
      expect(rows.length).toBe(expected);
    }
  });

  it("fr_003 the organisation filter returns the items of that organisation only, and the page lists only openable organisations", async () => {
    const page = (await call(lead(), "/items", { pageSize: "50" })).body as Page;
    expect(page.organisations!.length).toBeGreaterThan(1);
    const organisation = page.items.find((row) => sourceIdOf.get(row.id) === B4)!.organisationName;
    const rows = await listAll(lead(), { organisation });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.organisationName === organisation)).toBe(true);
    expect(rows.length).toBe(stored.filter((row) => row.srih_organisationname === organisation).length);
  });

  it("fr_003 closing-soonest and closing-latest order the consultations by closing time, and published-newest the rest", async () => {
    const soonest = (await listAll(lead(), { kind: "consultation", sort: "closing-soonest" })).map((row) => Date.parse(row.closesAt!));
    expect(soonest).toEqual([...soonest].sort((a, b) => a - b));
    const latest = (await listAll(lead(), { kind: "consultation", sort: "closing-latest" })).map((row) => Date.parse(row.closesAt!));
    expect(latest).toEqual([...latest].sort((a, b) => b - a));
    const newest = (await listAll(lead())).map((row) => Date.parse(row.publishedAt));
    expect(newest).toEqual([...newest].sort((a, b) => b - a));
    expect(stored.every((row) => Number.isFinite(stamp(row, "srih_publishedat")))).toBe(true);
  });

  it("fr_006 the page limit is 50: 51 and 0 are refused naming pageSize, 50 is allowed, and paging by cursor repeats and skips nothing", async () => {
    expect((await call(lead(), "/items", { pageSize: "51" })).body).toMatchObject({ kind: "bad_request", field: "pageSize" });
    expect((await call(lead(), "/items", { pageSize: "0" })).body).toMatchObject({ kind: "bad_request", field: "pageSize" });
    expect((((await call(lead(), "/items", { pageSize: "50" })).body) as Page).items.length).toBeLessThanOrEqual(50);
    const first = (await call(lead(), "/items", { pageSize: "3" })).body as Page;
    expect(first.items).toHaveLength(3);
    expect(first.nextCursor).toBeDefined();
    const paged = await listAll(lead(), { pageSize: "3" });
    expect(new Set(paged.map((row) => row.id)).size).toBe(paged.length);
    expect(paged.length).toBe(stored.length);
    expect((await call(lead(), "/items", { pageSize: "3", cursor: "x".repeat(40) })).body).toMatchObject({ kind: "bad_request", field: "cursor" });
  });

  it("fr_003 an unknown query parameter or filter value is a 400 naming it", async () => {
    expect((await call(lead(), "/items", { colour: "red" })).body).toMatchObject({ kind: "bad_request", field: "colour" });
    expect((await call(lead(), "/items", { kind: "memo" })).body).toMatchObject({ kind: "bad_request", field: "kind" });
    expect((await call(lead(), "/items", { sort: "alphabetical" })).body).toMatchObject({ kind: "bad_request", field: "sort" });
    expect((await call(lead(), "/items", { consultationStatus: "pending" })).body).toMatchObject({ kind: "bad_request", field: "consultationStatus" });
  });
});

describe("T-LIST-07 a consultation already closed when first read (fr_002)", () => {
  it("fr_002 PACK-ITEM-730002 is stored as a policy item and listed as one, with no closing date or status", async () => {
    const lead = (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;
    const row = (await listAll(lead)).find((candidate) => sourceIdOf.get(candidate.id) === CLOSED_AT_FIRST_READ)!;
    expect(row.kind).toBe("policy_item");
    expect(row.closesAt).toBeUndefined();
    expect(row.consultationStatus).toBeUndefined();
  });
});
