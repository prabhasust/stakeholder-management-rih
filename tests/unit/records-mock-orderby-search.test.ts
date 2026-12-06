// T005 (TS-35 mock part; FR-010, FR-012, FR-031; CR-F013-01): the records mock sorts a list by one column with the
// id as the tie-breaker, and searches one table returning the columns asked for. It accepts exactly the new forms:
// any other `$orderby` is refused 400, and so is a sort on a column hidden from the caller (else the order would tell
// the value, RS-10). Called directly over HTTP, never through CON-08, so a connector bug cannot hide a mock bug.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { API, SEARCH, startRecordsMock, type MockReply, type RunningRecordsMock } from "../support/records-mock-client";

const INTERACTIONS = "srih_interactions";
const ID = "srih_interactionid";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const holder = key.seededHubUsers.find((user) => user.holdsColumnProfile && user.scopes.join() === "network")!;
const nonHolder = key.seededHubUsers.find((user) => !user.holdsColumnProfile && user.roles.length > 0 && user.scopes.join() === "network")!;

type Row = Record<string, unknown>;

/** Every page of one list request, following `@odata.nextLink`. */
async function allPages(running: RunningRecordsMock, userId: string, firstPath: string, pageSize: number): Promise<Row[]> {
  const rows: Row[] = [];
  let path: string | undefined = firstPath;
  while (path) {
    const reply: MockReply = await running.call(userId, "GET", path, { headers: { Prefer: `odata.maxpagesize=${pageSize}` } });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    rows.push(...(reply.body.value as Row[]));
    const next = reply.body["@odata.nextLink"] as string | undefined;
    path = next === undefined ? undefined : next.slice(next.indexOf(API));
  }
  return rows;
}

/** The store's sort rule as the CR states it: null lowest, text without regard to case, then the id ascending. */
function sortedLikeTheStore(rows: Row[], column: string, direction: "asc" | "desc"): string[] {
  const valueOf = (row: Row): string | null => (row[column] === null || row[column] === undefined ? null : String(row[column]).toLowerCase());
  const byValue = (a: Row, b: Row): number => {
    const left = valueOf(a);
    const right = valueOf(b);
    if (left === right) return 0;
    if (left === null) return -1;
    if (right === null) return 1;
    return left < right ? -1 : 1;
  };
  const sign = direction === "asc" ? 1 : -1;
  return [...rows]
    .sort((a, b) => sign * byValue(a, b) || (String(a[ID]) < String(b[ID]) ? -1 : 1))
    .map((row) => String(row[ID]));
}

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock(); });
afterAll(async () => { await running.close(); });

describe("TS-35 $orderby: one column, then the id ascending", () => {
  it.each(["asc", "desc"] as const)("fr_010 sorted pages (%s) equal a sort of the rows the user may see, none twice", async (direction) => {
    const select = `$select=${ID},srih_subject`;
    const unsorted = await allPages(running, holder.hubUserId, `${API}/${INTERACTIONS}?${select}`, 100);
    const sorted = await allPages(running, holder.hubUserId, `${API}/${INTERACTIONS}?${select}&$orderby=${encodeURIComponent(`srih_subject ${direction},${ID} asc`)}`, 7);
    const ids = sorted.map((row) => String(row[ID]));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(sortedLikeTheStore(unsorted, "srih_subject", direction));
    expect(ids.length).toBeGreaterThan(7);
  });

  it.each([
    ["no tie-breaker", "srih_subject asc"],
    // F-016 CR-F016-01 C widened the sort from one column to two; three is still refused.
    ["three sort columns", `srih_subject asc,srih_occurredat asc,srih_summary asc,${ID} asc`],
    ["a tie-breaker that is not the id", "srih_subject asc,srih_occurredat asc"],
    ["the id descending", `srih_subject asc,${ID} desc`],
    ["a word that is not a direction", `srih_subject up,${ID} asc`],
    ["a column the table does not declare", `srih_nosuchcolumn asc,${ID} asc`],
  ])("fr_031 refuses %s with 400", async (_case, orderBy) => {
    const reply = await running.call(holder.hubUserId, "GET", `${API}/${INTERACTIONS}?$select=${ID}&$orderby=${encodeURIComponent(orderBy)}`);
    expect(reply.status).toBe(400);
  });

  it("fr_010 refuses a sort on a column hidden from the caller with 400 naming the rule and column", async () => {
    const path = `${API}/${INTERACTIONS}?$select=${ID}&$orderby=${encodeURIComponent(`srih_sentiment asc,${ID} asc`)}`;
    const refused = await running.call(nonHolder.hubUserId, "GET", path);
    expect(refused.status).toBe(400);
    expect(refused.body.error.message).toMatch(/^SRIH:RS-10:srih_sentiment /);
    const allowed = await running.call(holder.hubUserId, "GET", path);
    expect(allowed.status).toBe(200);
  });
});

describe("TS-35 search: one table, chosen columns", () => {
  async function search(userId: string, entities: unknown[], text: string): Promise<MockReply> {
    return running.call(userId, "POST", SEARCH, { body: { search: text, entities: JSON.stringify(entities), top: 100, count: true } });
  }

  it("fr_012 entities with one table returns only that table", async () => {
    const reply = await search(holder.hubUserId, [{ name: "srih_interaction" }], "a");
    expect(reply.status).toBe(200);
    expect(reply.body.Value.length).toBeGreaterThan(0);
    expect(new Set(reply.body.Value.map((hit: { EntityName: string }) => hit.EntityName))).toEqual(new Set(["srih_interaction"]));
  });

  it("fr_012 selectColumns returns exactly those columns", async () => {
    const reply = await search(holder.hubUserId, [{ name: "srih_interaction", selectColumns: ["srih_subject", "srih_occurredat"] }], "a");
    expect(reply.status).toBe(200);
    for (const hit of reply.body.Value as Array<{ Attributes: Row }>) expect(Object.keys(hit.Attributes).sort()).toEqual(["srih_occurredat", "srih_subject"]);
  });

  it("fr_012 a hidden column asked for reads null for a user without the column profile", async () => {
    const reply = await search(nonHolder.hubUserId, [{ name: "srih_interaction", selectColumns: ["srih_subject", "srih_sentiment"] }], "a");
    expect(reply.status).toBe(200);
    expect(reply.body.Value.length).toBeGreaterThan(0);
    for (const hit of reply.body.Value as Array<{ Attributes: Row }>) expect(hit.Attributes.srih_sentiment).toBeNull();
  });

  it("fr_012 a selectColumns name the table does not declare is refused 400", async () => {
    const reply = await search(holder.hubUserId, [{ name: "srih_interaction", selectColumns: ["srih_nosuchcolumn"] }], "a");
    expect(reply.status).toBe(400);
  });

  it("fr_031 the earlier form, a list of table names, still works unchanged", async () => {
    const reply = await search(holder.hubUserId, ["srih_interaction", "account"], "a");
    expect(reply.status).toBe(200);
    for (const hit of reply.body.Value as Array<{ Attributes: Row }>) expect(Object.keys(hit.Attributes).length).toBeLessThanOrEqual(1);
  });
});
