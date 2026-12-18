// F-035 T066 (TS-06; FR-006, FR-008, SC-001, Story 5 sc. 1 to 3): `listRecordActivity` through the started system. For each record
// and seeded user the activity answer key names, the items equal the key (ids, order, kind, level, link); a record the user may
// not open gives the one 404 body, the same as a random id; an empty record gives `items: []`; mentions are never listed.
// Expected values are the key's, worked out from the case plan and not from the hub's code.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityContractErrors, activityKey, type KeyItem } from "../support/activity-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The path word of each record table (the contract's `RecordKind`). */
const KIND_OF_TABLE: Record<string, string> = { person: "people", organisation: "organisations", issue: "issues", commitment: "commitments" };
/** Record id to path word, from the case plan's record table (alias -> [table, id]). */
const kindOfRecord = (): Map<string, string> => {
  const plan = JSON.parse(readFileSync("data/synthetic/config/activity-plan.json", "utf8")) as { records: Record<string, [string, string]> };
  return new Map(Object.values(plan.records).map(([table, id]) => [id, KIND_OF_TABLE[table]]));
};

/** An overdue item's id is a hash of its due date, and the records mock moves dates to the day of the run: name it by its link. */
const identityOf = (itemKind: string, id: string, link: string): string => (itemKind === "overdue" ? `overdue ${link}` : id);

interface SeenItem { id: string; itemKind: string; sensitivity: string; record: { path: string } }

async function recordPages(user: string, kind: string, id: string): Promise<Array<{ status: number; text: string; body?: { items?: SeenItem[]; nextCursor?: string | null } }>> {
  const token = await system.tokenFor(user);
  const pages = [];
  let cursor: string | undefined;
  for (let guard = 0; guard < 50; guard += 1) {
    const query = new URLSearchParams({ pageSize: "100", ...(cursor ? { cursor } : {}) });
    const reply = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}?${query}`);
    pages.push(reply);
    cursor = reply.body?.nextCursor ?? undefined;
    if (reply.status !== 200 || !cursor) break;
  }
  return pages;
}

const keyedChecks = (): Array<{ caseId: string; user: string; record: string; items: KeyItem[]; notFound: boolean }> =>
  activityKey().entries.flatMap((entry) => (entry.expected.recordActivity ?? []).map((one) => ({
    caseId: entry.caseId, user: entry.seededUser, record: one.record, items: one.items, notFound: one.notFound === true,
  })));

describe("TS-06 a record's activity equals the answer key", () => {
  it("fr_006 the key holds record checks, some visible and some hidden", () => {
    const checks = keyedChecks();
    expect(checks.length).toBeGreaterThan(5);
    expect(checks.some((check) => check.notFound)).toBe(true);
    expect(checks.some((check) => !check.notFound && check.items.length > 0)).toBe(true);
  });

  it("fr_006 each visible record's items, order, kind, level and link equal the key; each page matches the contract", async () => {
    const kinds = kindOfRecord();
    let compared = 0;
    for (const check of keyedChecks().filter((candidate) => !candidate.notFound)) {
      const kind = kinds.get(check.record);
      expect(kind, `${check.caseId}: the plan names record ${check.record}`).toBeDefined();
      const pages = await recordPages(check.user, kind!, check.record);
      for (const page of pages) {
        expect(page.status, `${check.caseId} ${check.user}: ${page.text.slice(0, 160)}`).toBe(200);
        expect(activityContractErrors("RecordActivityPage", page.body).join("; "), `${check.caseId}`).toBe("");
      }
      const actual = pages.flatMap((page) => page.body?.items ?? []);
      expect(actual.map((item) => identityOf(item.itemKind, item.id, item.record.path)), `${check.caseId} ${check.user} ids in order`)
        .toEqual(check.items.map((item) => identityOf(item.itemKind, item.id, item.link)));
      expect(actual.map((item) => item.sensitivity), `${check.caseId} badges`).toEqual(check.items.map((item) => item.badge));
      expect(actual.every((item) => item.itemKind !== "mention"), `${check.caseId} lists no mention`).toBe(true);
      compared += 1;
    }
    expect(compared, "record checks compared").toBeGreaterThan(5);
  }, 300_000);

  it("fr_008 a record the user may not open gives one 404 body, byte for byte the body of a random id", async () => {
    const kinds = kindOfRecord();
    let compared = 0;
    for (const check of keyedChecks().filter((candidate) => candidate.notFound)) {
      const kind = kinds.get(check.record)!;
      const token = await system.tokenFor(check.user);
      const hidden = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${check.record}`);
      const random = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${randomUUID()}`);
      expect([hidden.status, random.status], `${check.caseId} ${check.user}`).toEqual([404, 404]);
      // Only the request id and the instance (which name the request) may differ; every other byte is the same.
      const bodyOf = (reply: typeof hidden) => ({ ...reply.body, requestId: undefined, instance: undefined });
      expect(bodyOf(hidden), `${check.caseId} one body`).toEqual(bodyOf(random));
      compared += 1;
    }
    expect(compared, "hidden records compared").toBeGreaterThan(0);
  }, 300_000);

  it("fr_006 a bad kind, a bad id and an unknown query value are 400; no token is 401", async () => {
    const user = keyedChecks().find((check) => !check.notFound)!.user;
    const token = await system.tokenFor(user);
    const record = keyedChecks().find((check) => !check.notFound)!.record;
    expect((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/pets/${record}`)).status).toBe(400);
    expect((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/people/not-a-uuid`)).status).toBe(400);
    expect((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/people/${record}?pageSize=0`)).status).toBe(400);
    expect((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/people/${record}?filter=all`)).status).toBe(400);
    expect((await callBackend(system, "", "GET", `${ACTIVITY_BASE}/records/people/${record}`)).status).toBe(401);
  }, 120_000);
});
