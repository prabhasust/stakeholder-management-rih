// T084 (T-EXP-01, T-EXP-02, T-EXP-03; FR-004, FR-018, NFR-SEC-D05; threats S-28, L-07): POST /api/v1/access-log/exports,
// through the backend over the real records mock. Only the compliance reviewer exports; every other role is 403,
// logged and sent as access.denied. The report is paged: 10,000 entries a page, a continuation token while more
// remain, no entry dropped or given twice. Every page writes one `export` entry (its page number and line count) and
// sends one record.export. At most 10 export calls a minute per user. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { answerKey, entriesOfRequest, reviewer } from "../support/access-scripted-run";
import { removeRoleMapping } from "../support/setting-rows";

type User = Pick<SeededHubUserEntry, "hubUserId" | "groupIds">;
const administrator = answerKey.seededHubUsers.find((user) => user.personaKey === "hub-administrator")!;
const notReviewers = answerKey.seededHubUsers.filter((user) => !user.roles.includes("compliance_reviewer"));
const PAGE_LINES = 10_000;

/**
 * The action a refusal is logged with. A user in no hub group is refused by F-004's hub-group check before any route
 * runs, and that refusal is logged as `read` (data-model section 8, the `no_hub_group` example); every other user is
 * refused by the export route itself.
 */
const refusedActionOf = (user: SeededHubUserEntry) => (user.roles.length === 0 ? "read" : "export");
const EXPORT_CALLS_PER_MINUTE = 10;

/** A synthetic entry as the service identity would have written it: a refused read of one made-up record. */
function syntheticEntry(): Record<string, unknown> {
  return {
    srih_accesslogentryid: randomUUID(), srih_requestid: randomUUID(), srih_actinguser: randomUUID(), srih_action: "read",
    srih_outcome: "refused", srih_receipt: "scope", srih_recordtable: "srih_interaction", srih_recordids: randomUUID(), srih_recordcount: 0,
  };
}

/** Puts `count` entries in the log and gives back their ids, in the order they were written. */
function fillLog(world: AccessBackend, count: number): string[] {
  const rows = Array.from({ length: count }, syntheticEntry);
  world.records.mock.appendAccessLogEntries(world.records.run.runId, rows);
  return rows.map((row) => String(row.srih_accesslogentryid));
}

/** Waits until the clock has moved on, so a period boundary falls between two groups of entries. */
async function nextMillisecond(): Promise<string> {
  const before = Date.now();
  while (Date.now() <= before) await new Promise((resolve) => setTimeout(resolve, 1));
  return new Date().toISOString();
}

const exportPage = (world: AccessBackend, body: Record<string, string>, user: User = reviewer, headers: Record<string, string> = {}) =>
  world.backend.request("/api/v1/access-log/exports", {
    method: "POST",
    headers: { authorization: `Bearer ${fakeTokenFor(user)}`, "content-type": "application/json", "idempotency-key": randomUUID(), "x-request-id": randomUUID(), ...headers },
    body: JSON.stringify(body),
  });

/** The id column (the first) of every line of a CSV page. */
const idsOfPage = (text: string) => text.split("\n").filter((line) => line !== "").map((line) => line.split(",")[0]);

/** Every page of one export, following X-Continuation-Token. */
async function exportAll(world: AccessBackend, query: Record<string, string>): Promise<Array<{ ids: string[]; requestId: string; token?: string }>> {
  const pages: Array<{ ids: string[]; requestId: string; token?: string }> = [];
  let token: string | undefined;
  do {
    const reply = await exportPage(world, token === undefined ? query : { ...query, continuationToken: token });
    expect(reply.status, reply.text).toBe(200);
    token = reply.headers["x-continuation-token"] as string | undefined;
    pages.push({ ids: idsOfPage(reply.text), requestId: String(reply.headers["x-request-id"]), token });
  } while (token !== undefined);
  return pages;
}

describe("T-EXP-02 the report is paged and no entry is dropped (FR-018, CHK002)", () => {
  // Each total gets a fresh log, so the export entries of one export are not in the next one's period.
  it.each([
    [10_001, [PAGE_LINES, 1]],
    [20_000, [PAGE_LINES, PAGE_LINES]],
    [25_000, [PAGE_LINES, PAGE_LINES, 5_000]],
  ])("fr_018 %i entries in one period come back in pages of %j, each entry once, a token only while more remain", async (total, pageSizes) => {
    const world = await startAccessBackend();
    try {
      const from = await nextMillisecond();
      const written = fillLog(world, total);
      const to = await nextMillisecond();

      const pages = await exportAll(world, { from, to });

      expect(pages.map((page) => page.ids.length)).toEqual(pageSizes);
      expect(pages.map((page) => page.token === undefined)).toEqual(pageSizes.map((_size, index) => index === pageSizes.length - 1));
      expect(pages.flatMap((page) => page.ids)).toEqual(written);
      // Every page is itself logged: one export entry with its page number and its line count.
      expect(pages.map((page) => entriesOfRequest(world, page.requestId).map((entry) => [entry.srih_action, entry.srih_page, entry.srih_recordcount])))
        .toEqual(pageSizes.map((size, index) => [["export", index + 1, size]]));
    } finally {
      await world.close();
    }
  }, 300_000);
});

describe("T-EXP-01 only the compliance reviewer exports (FR-004, S-28)", () => {
  let world: AccessBackend;
  let from: string;
  let to: string;
  beforeAll(async () => {
    world = await startAccessBackend();
    from = await nextMillisecond();
    fillLog(world, 3);
    to = await nextMillisecond();
  });
  afterAll(async () => { await world.close(); });

  it("fr_004 every other role is 403, logged as a refused export, and sends access.denied", async () => {
    for (const user of notReviewers) {
      const eventsBefore = world.events.length;
      const reply = await exportPage(world, { from, to }, user);
      expect(reply.status, user.personaKey).toBe(403);
      const written = entriesOfRequest(world, String(reply.headers["x-request-id"]));
      expect(written.map((entry) => [entry.srih_action, entry.srih_outcome]), user.personaKey).toEqual([[refusedActionOf(user), "refused"]]);
      const types = world.events.slice(eventsBefore).flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type));
      expect(types, user.personaKey).toEqual(["access.denied"]);
    }
  }, 120_000);

  it("fr_004 the reviewer gets a CSV page, one export entry with page 1 and the page's count, and one record.export", async () => {
    const eventsBefore = world.events.length;
    const reply = await exportPage(world, { from, to });

    expect(reply.status, reply.text).toBe(200);
    expect(reply.headers["content-type"]).toContain("text/csv");
    expect(reply.headers["cache-control"]).toBe("no-store");
    expect(reply.headers["x-continuation-token"]).toBeUndefined();
    expect(idsOfPage(reply.text)).toHaveLength(3);
    const written = entriesOfRequest(world, String(reply.headers["x-request-id"]));
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ srih_action: "export", srih_outcome: "allowed", srih_page: 1, srih_recordcount: 3, srih_actinguser: reviewer.hubUserId });
    const types = world.events.slice(eventsBefore).flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type));
    expect(types).toEqual(["record.export"]);
  });

  it("api_08 a repeat with the same Idempotency-Key gets the first reply and writes no second entry", async () => {
    const key = randomUUID();
    const first = await exportPage(world, { from, to }, reviewer, { "idempotency-key": key });
    const repeat = await exportPage(world, { from, to }, reviewer, { "idempotency-key": key });
    expect(repeat.status).toBe(200);
    expect(repeat.text).toBe(first.text);
    expect(entriesOfRequest(world, String(repeat.headers["x-request-id"]))).toEqual([]);
  });
});

// pr feedback 2 item 1 and pr feedback 3 item 1 (FR-008, FR-015, P7): a kept reply is never given to a caller the
// current settings refuse. The repeat is decided first, before its body is checked: a refusal is refused and logged as
// usual whatever the body, an allowed repeat with a body that fails its check gets that 400, and only an allowed repeat
// with a valid body gets the kept page.
describe("T-EXP-01 a repeated Idempotency-Key is decided before its body is checked (FR-008, FR-015)", () => {
  let world: AccessBackend;
  let from: string;
  let to: string;
  /** One key per refused case, each first answered 200 while the reviewer still held the role. */
  const keys = { sameBody: randomUUID(), undeclaredProperty: randomUUID() };
  beforeAll(async () => {
    world = await startAccessBackend();
    from = await nextMillisecond();
    fillLog(world, 3);
    to = await nextMillisecond();
    for (const key of Object.values(keys)) {
      const first = await exportPage(world, { from, to }, reviewer, { "idempotency-key": key });
      expect(first.status, first.text).toBe(200);
    }
  });
  afterAll(async () => { await world.close(); });

  it("fr_008 an allowed repeat with an undeclared property is 400, never the kept page, and writes no entry", async () => {
    const key = randomUUID();
    const first = await exportPage(world, { from, to }, reviewer, { "idempotency-key": key });
    expect(first.status, first.text).toBe(200);

    const repeat = await exportPage(world, { from, to, undeclared: "x" }, reviewer, { "idempotency-key": key });

    expect(repeat.status).toBe(400);
    expect(repeat.headers["content-type"]).not.toContain("text/csv");
    expect(entriesOfRequest(world, String(repeat.headers["x-request-id"]))).toEqual([]);
  });

  it.each([
    // A body that fails its check cannot say what was asked, so its refusal logs the query as "unreadable".
    ["the same body", "sameBody", {}, "the period"],
    ["an undeclared property", "undeclaredProperty", { undeclared: "x" }, "unreadable"],
  ] as const)("fr_008 export, remove the role mapping, replay the same key with %s: 403 and one refused entry, no CSV", async (_case, keyName, extra, query) => {
    await removeRoleMapping(world, administrator, "compliance_reviewer");
    const eventsBefore = world.events.length;
    const repeat = await exportPage(world, { from, to, ...extra }, reviewer, { "idempotency-key": keys[keyName] });

    expect(repeat.status).toBe(403);
    expect(repeat.headers["content-type"]).not.toContain("text/csv");
    const written = entriesOfRequest(world, String(repeat.headers["x-request-id"]));
    expect(written.map((entry) => [entry.srih_action, entry.srih_outcome, entry.srih_actinguser]))
      .toEqual([["export", "refused", reviewer.hubUserId]]);
    expect(written[0]).toMatchObject(query === "unreadable" ? { srih_queryrecord: "unreadable" } : { srih_queryfrom: from, srih_queryto: to });
    const types = world.events.slice(eventsBefore).flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type));
    expect(types).toEqual(["access.denied"]);
  });
});

describe("T-EXP-02 the continuation token is a position bound to its query, never an authorisation (CHK044)", () => {
  let world: AccessBackend;
  let from: string;
  let to: string;
  beforeAll(async () => {
    world = await startAccessBackend();
    from = await nextMillisecond();
    fillLog(world, PAGE_LINES + 1);
    to = await nextMillisecond();
  }, 60_000);
  afterAll(async () => { await world.close(); });

  it("fr_018 a token sent with another query is 400 naming continuationToken", async () => {
    const first = await exportPage(world, { from, to });
    const token = String(first.headers["x-continuation-token"]);
    const other = await exportPage(world, { record: `srih_interaction:${randomUUID()}`, continuationToken: token });
    expect(other.status).toBe(400);
    expect(other.json()).toMatchObject({ field: "continuationToken" });
  }, 60_000);

  it("fr_018 a role change between pages applies to the next page", async () => {
    const first = await exportPage(world, { from, to });
    const token = String(first.headers["x-continuation-token"]);
    const reviewerGroups = new Set(answerKey.seededHubUsers.filter((user) => !user.roles.includes("compliance_reviewer")).flatMap((user) => user.groupIds));
    // The reviewer keeps only the groups other users also hold: the group that gives compliance_reviewer is gone.
    const afterRoleChange: User = { hubUserId: reviewer.hubUserId, groupIds: reviewer.groupIds.filter((groupId) => reviewerGroups.has(groupId)) };
    const second = await exportPage(world, { from, to, continuationToken: token }, afterRoleChange);
    expect(second.status).toBe(403);
  }, 60_000);
});

describe("T-EXP-03 at most 10 export calls a minute per user (S-28)", () => {
  let world: AccessBackend;
  let from: string;
  let to: string;
  beforeAll(async () => {
    world = await startAccessBackend();
    from = await nextMillisecond();
    fillLog(world, 2);
    to = await nextMillisecond();
  });
  afterAll(async () => { await world.close(); });

  it("nfr_sec_d05 the 11th call in a minute is 429 with Retry-After, and every answered page has its export entry", async () => {
    const replies = [];
    for (let call = 0; call <= EXPORT_CALLS_PER_MINUTE; call += 1) replies.push(await exportPage(world, { from, to }));

    expect(replies.map((reply) => reply.status)).toEqual([...Array<number>(EXPORT_CALLS_PER_MINUTE).fill(200), 429]);
    expect(Number(replies[EXPORT_CALLS_PER_MINUTE].headers["retry-after"])).toBeGreaterThanOrEqual(1);
    const answered = replies.filter((reply) => reply.status === 200);
    expect(answered.map((reply) => entriesOfRequest(world, String(reply.headers["x-request-id"])).filter((entry) => entry.srih_action === "export").length))
      .toEqual(answered.map(() => 1));
  }, 60_000);
});
