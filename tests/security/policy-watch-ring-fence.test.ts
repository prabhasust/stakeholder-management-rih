// F-045 T021 (T-FENCE-01; FR-005, NFR-RF-01, NFR-SEC-D03, US1-7, US2-7): every door of the watch, as every seeded user, gives a user the
// same view the access rule gives them: Retail-facing, no-role and uncleared users get no watch item, count, title, suggestion or link,
// including by direct link and by id, and a hidden id answers exactly as a missing id.
// The seeded items and the doors arrive with later tasks. Until then the one case that can run is the safe default: with no door built,
// no user of any seeded kind can get anything from any route. Each door's cases are `it.skip` and name the task that makes them runnable,
// and the count of cases run per user must be above zero, so this file can never pass by running nothing.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { hubIdOfPackItem, hubIdOfSeedRecord } from "../helpers/policy-watch-pack-ids";
import { loadRecordsSeed, type SeedRecord } from "../support/records-fixtures";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { BUILT_POLICY_WATCH_DOORS, policyWatchRouteOf, servePolicyWatchDoor } from "../../services/bff/src/policy-watch/routes";
import { startJobBench, type JobBench } from "../helpers/policy-watch-job";

/** The seeded user as the generator's access rule reads it (the helper's own type adds only a `simulated` flag the rule does not use). */
const asEntry = (user: ReturnType<typeof seededUsers>[number]) => user as unknown as Parameters<typeof userSeesRecord>[0];

const ID = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";
const BASE = "/api/v1/policy-watch";
const DOORS: Array<[string, string]> = [
  ["GET", `${BASE}/items`], ["GET", `${BASE}/items/${ID}`], ["POST", `${BASE}/items/${ID}/decisions`], ["POST", `${BASE}/items/${ID}/links`],
  ["DELETE", `${BASE}/items/${ID}/links/${ID}`], ["POST", `${BASE}/items/${ID}/receipts`], ["GET", `${BASE}/linked-to/issues/${ID}`], ["GET", `${BASE}/linked-to/people/${ID}`],
];

describe("T-FENCE-01 no door serves anything before it is built (nfr_rf_01)", () => {
  const casesRunPerUser = new Map<string, number>();
  const users = seededUsers();

  it("nfr_rf_01 there are seeded users to run as", () => {
    expect(users.length).toBeGreaterThan(0);
  });

  // Every door is built now (T077 was the last) and is tested below against the stored items. The safe default still holds for a door that is not in the
  // table: each door is taken out for one call and put back, and no user of any seeded kind gets anything from it.
  for (const user of users) {
    it.each(DOORS)(`nfr_rf_01 ${user.personaKey} (${user.hubUserId}) gets nothing from %s %s when the door is not in the table`, async (method, path) => {
      const route = policyWatchRouteOf(method, path);
      expect(route).toBeDefined();
      const door = BUILT_POLICY_WATCH_DOORS[route!.operation];
      delete BUILT_POLICY_WATCH_DOORS[route!.operation];
      try {
        const claims = { oid: user.hubUserId, groups: user.groupIds } as never;
        const served = await servePolicyWatchDoor({} as never, { claims, requestId: ID, route: route!, query: new URLSearchParams() });
        // "not built" carries no body at all: no item, count, title, suggestion or link can be in it.
        expect(served).toEqual({ kind: "not_built" });
      } finally {
        BUILT_POLICY_WATCH_DOORS[route!.operation] = door;
      }
      casesRunPerUser.set(user.hubUserId, (casesRunPerUser.get(user.hubUserId) ?? 0) + 1);
    });
  }

  it("nfr_rf_01 every seeded user ran at least one case (a run of none fails)", () => {
    expect(users.length).toBeGreaterThan(0);
    for (const user of users) expect(casesRunPerUser.get(user.hubUserId) ?? 0, user.hubUserId).toBeGreaterThan(0);
  });
});

// Each of these needs the doors and the seeded items. They compare every user's reply with the answer key (T031) and name the task.
// The two doors built by T047, as every seeded user, over the stored feed items. The oracle is the access rule itself as the generator
// reads it (`userSeesRecord`, F-006's rule on a Network, general item), not the door under test.
describe("T-FENCE-01 listWatchItems and getWatchItem as every seeded user (fr_005, nfr_rf_01, us1_7)", () => {
  let bench: JobBench;
  let items: Array<Record<string, unknown>>;
  beforeAll(async () => {
    bench = await startJobBench();
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    items = bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems");
  });
  afterAll(async () => { await bench.close(); });

  const users = seededUsers();
  const cases = new Map<string, number>();
  const ran = (userId: string) => cases.set(userId, (cases.get(userId) ?? 0) + 1);
  const MISSING = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";

  for (const user of users) {
    const mayOpen = userSeesRecord(asEntry(user), "srih_issues", "network", "general");

    it(`fr_005 ${user.personaKey} lists exactly the stored items when the rule lets them open them, and nothing when it does not`, async () => {
      const reply = await bench.harness.callDoor(user.hubUserId, "GET", "/items", { query: { pageSize: "50" } });
      if (mayOpen) {
        expect(reply.status).toBe(200);
        expect(reply.contractProblems).toEqual([]);
        expect((reply.body as { items: unknown[] }).items.length).toBe(Math.min(50, items.length));
      } else {
        // Refused for a user with no hub role (403), an empty page for anyone else: never a title, a count or an organisation.
        expect([200, 403]).toContain(reply.status);
        if (reply.status === 200) expect(reply.body).toMatchObject({ items: [], organisations: [] });
        expect(JSON.stringify(reply.body)).not.toContain("SIMULATED DATA");
      }
      ran(user.hubUserId);
    });

    it(`fr_005 ${user.personaKey} opening a stored item by its id gets it only when the rule lets them, and a hidden one answers as a missing one`, async () => {
      const id = String(items[0].srih_watchitemid);
      const reply = await bench.harness.callDoor(user.hubUserId, "GET", `/items/${id}`);
      if (mayOpen) {
        expect(reply.status).toBe(200);
        expect(reply.contractProblems).toEqual([]);
      } else {
        const missing = await bench.harness.callDoor(user.hubUserId, "GET", `/items/${MISSING}`);
        expect(reply.status).toBe(missing.status);
        expect(JSON.stringify(reply.body)).toBe(JSON.stringify(missing.body));
        expect(JSON.stringify(reply.body)).not.toContain("SIMULATED DATA");
      }
      ran(user.hubUserId);
    });
  }

  it("nfr_rf_01 every seeded user ran at least one case here, and at least one user is refused and one allowed", () => {
    for (const user of users) expect(cases.get(user.hubUserId) ?? 0, user.hubUserId).toBeGreaterThan(0);
    const opened = users.filter((user) => userSeesRecord(asEntry(user), "srih_issues", "network", "general"));
    expect(opened.length).toBeGreaterThan(0);
    expect(opened.length).toBeLessThan(users.length);
  });
});

// The doors of US2 (T059 to T063), as every seeded user. The oracle for what a user may open is the generator's access rule
// (`userSeesRecord`) applied to the seed's own scope and level of each record, not the doors under test.
describe("T-FENCE-01 suggestions, links, writes and the linked-to lists as every seeded user (fr_005, nfr_rf_01, us2_7)", () => {
  let bench: JobBench;
  let item: string;
  let issueOf: Map<string, string>;
  const seedByHubId = new Map<string, SeedRecord>(loadRecordsSeed().records.map((record) => [hubIdOfSeedRecord(record).toLowerCase(), record]));
  const users = seededUsers();
  const cases = new Map<string, number>();
  const ran = (userId: string) => cases.set(userId, (cases.get(userId) ?? 0) + 1);
  const MISSING = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";

  beforeAll(async () => {
    bench = await startJobBench();
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const stored = bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems");
    item = String(stored.find((row) => row.srih_sourceitemid === "PACK-ITEM-720001")!.srih_watchitemid);
    issueOf = new Map([["issue", hubIdOfPackItem("PACK-ISS-80001")], ["person", hubIdOfPackItem("PACK-PER-3001")]]);
    // One issue is linked to the item, so the item page and the issue page have a link to show.
    const lead = (bench.harness.answerKey().entries[0].users as Array<{ hubUserId: string; mayAct?: boolean }>).find((user) => user.mayAct)!.hubUserId;
    const linked = await bench.harness.callDoor(lead, "POST", `/items/${item}/links`, { body: { issue: issueOf.get("issue") }, headers: { idempotencyKey: randomUUID() } });
    expect(linked.status, JSON.stringify(linked.body)).toBe(200);
  }, 120_000);
  afterAll(async () => { await bench?.close(); });

  const accessLogOf = (requestId: string) => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_accesslogentries").filter((row) => row.srih_requestid === requestId);

  for (const user of users) {
    const mayOpenItem = userSeesRecord(asEntry(user), "srih_issues", "network", "general");

    it(`fr_005 ${user.personaKey} is shown only the suggestions and links of people and issues the rule lets them open`, async () => {
      const reply = await bench.harness.callDoor(user.hubUserId, "GET", `/items/${item}`);
      if (!mayOpenItem) {
        expect([403, 404]).toContain(reply.status);
        expect(JSON.stringify(reply.body)).not.toMatch(/SIMULATED DATA|PACK-/);
        ran(user.hubUserId);
        return;
      }
      expect(reply.status).toBe(200);
      const view = reply.body as { suggestions: { people: Array<{ personId: string }>; issues: Array<{ issueId: string }> }; links: Array<{ issue?: { issueId: string }; person?: { personId: string } }> };
      const shownIds = [...view.suggestions.people.map((entry) => entry.personId), ...view.suggestions.issues.map((entry) => entry.issueId),
        ...view.links.flatMap((link) => [link.issue?.issueId, link.person?.personId].filter((id): id is string => id !== undefined))];
      for (const id of shownIds) {
        const record = seedByHubId.get(id.toLowerCase());
        // A record a test made is not in the seed; the pack's people and issues all are.
        if (record === undefined) continue;
        expect(userSeesRecord(asEntry(user), String(record.mockSeedForm["@srih.entitySet"]), record.scope, record.sensitivity), `${user.personaKey} was shown ${record.itemId}`).toBe(true);
      }
      ran(user.hubUserId);
    });

    it(`us2_7 ${user.personaKey}: a user with no sight of the item gets what a missing id gets from decide, link and unlink, and none of it is logged as a change`, async () => {
      const body = { targetKind: "person", targetId: issueOf.get("person"), outcome: "reject" };
      const calls: Array<[string, string, unknown]> = [
        ["POST", `/items/%/decisions`, body], ["POST", `/items/%/links`, { issue: issueOf.get("issue") }], ["DELETE", `/items/%/links/${MISSING}`, undefined],
      ];
      for (const [method, template, sent] of calls) {
        const real = await bench.harness.callDoor(user.hubUserId, method, template.replace("%", item), { body: sent, headers: { idempotencyKey: randomUUID(), ifMatch: "1" } });
        const missing = await bench.harness.callDoor(user.hubUserId, method, template.replace("%", MISSING), { body: sent, headers: { idempotencyKey: randomUUID(), ifMatch: "1" } });
        if (!mayOpenItem) {
          expect(real.status, `${method} ${template}`).toBe(missing.status);
          expect([403, 404]).toContain(real.status);
          expect(JSON.stringify(real.body)).toBe(JSON.stringify(missing.body));
          expect(accessLogOf(real.requestId).filter((row) => row.srih_outcome === "allowed")).toHaveLength(0);
        }
      }
      ran(user.hubUserId);
    });

    it(`us2_7 ${user.personaKey}: recordReceipt gives a user with no sight of the item what a missing id gets, asks the portal nothing and logs no change`, async () => {
      const portalReads = () => bench.harness.sources.portalMock.requestLog(bench.harness.portalRun.runId).filter((entry) => entry.method === "GET").length;
      const before = portalReads();
      const send = (id: string) => bench.harness.callDoor(user.hubUserId, "POST", `/items/${id}/receipts`, { body: { receiptId: "RCPT-740001XX" }, headers: { idempotencyKey: randomUUID() } });
      const real = await send(item);
      const missing = await send(MISSING);
      if (!mayOpenItem) {
        expect(real.status).toBe(missing.status);
        expect([403, 404]).toContain(real.status);
        expect(JSON.stringify(real.body)).toBe(JSON.stringify(missing.body));
        expect(accessLogOf(real.requestId).filter((row) => row.srih_outcome === "allowed")).toHaveLength(0);
        expect(portalReads()).toBe(before);
      }
      ran(user.hubUserId);
    });

    it(`fr_005 ${user.personaKey} gets the linked watch items of an issue and a person only when the rule lets them open both ends`, async () => {
      for (const [kind, id, pack] of [["issues", issueOf.get("issue")!, "PACK-ISS-80001"], ["people", issueOf.get("person")!, "PACK-PER-3001"]] as const) {
        const reply = await bench.harness.callDoor(user.hubUserId, "GET", `/linked-to/${kind}/${id}`);
        const record = seedByHubId.get(id.toLowerCase())!;
        const mayOpenEnd = userSeesRecord(asEntry(user), String(record.mockSeedForm["@srih.entitySet"]), record.scope, record.sensitivity);
        if (!(mayOpenEnd && mayOpenItem)) {
          expect(JSON.stringify(reply.body), `${user.personaKey} ${pack}`).not.toContain(item);
          if (!mayOpenEnd) {
            const missing = await bench.harness.callDoor(user.hubUserId, "GET", `/linked-to/${kind}/${MISSING}`);
            expect(reply.status).toBe(missing.status);
            expect(JSON.stringify(reply.body)).toBe(JSON.stringify(missing.body));
          }
        } else {
          expect(reply.status).toBe(200);
          expect(reply.contractProblems).toEqual([]);
        }
      }
      ran(user.hubUserId);
    });
  }

  it("nfr_rf_01 every seeded user ran at least one case here (a run of none fails)", () => {
    for (const user of users) expect(cases.get(user.hubUserId) ?? 0, user.hubUserId).toBeGreaterThan(0);
  });
});
