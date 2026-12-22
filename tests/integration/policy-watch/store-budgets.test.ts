// F-045 T058 (T-SPEED-02, T-SPEED-05; FR-006, NFR-PERF-10; nfr-verification-plan.md "Store-call budgets per door"): the store requests each
// door makes, counted in the records mock's request log by the door's request id.
//   - T-SPEED-02  the ceilings in BUDGET below (list, item page for a read-only and a Q4 viewer, decide, link, unlink, linked-to).
//   - T-SPEED-05  a list of 50 rows, each with 50 people and 50 issues to suggest, and an item page with 50 and 50, for a user who may open them
//                 all: the store requests stay within the ceiling, the gap to a one-row list cannot widen, and the page is back within 3 seconds.
// The ceilings are the counts measured for each case alone (product owner's ruling, 19 Dec 2026). A rise fails the test.
// The counting can fail: a ceiling one lower than a measured door makes is shown to be over.
// Every case below has a 30 s timeout: each takes 3 to 5 s alone and timed out at the default 5 s beside other files. No ceiling changed.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../../connectors/shared/result";
import { createFailureResult } from "../../../connectors/shared/result";
import { hubIdOfPackItem, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";
import { newPersonFieldsLike, seededExternalPerson } from "../../support/register-store-harness";
import { READY_SETTINGS } from "../../helpers/policy-watch-job";

let bench: JobBench;
let hubIdOfSourceItem: Map<string, string>;
const rival: { user?: string; person?: string } = {};

interface KeyUser { hubUserId: string; mayAct?: boolean }

/**
 * Store-request ceilings per door (NFR-PERF-10, FR-006; OI-F045-BUDGETS). Each is the count measured for that door on
 * 19 Dec 2026, set as the new ceiling by the product owner's ruling, verbatim: "Raise to measured, both".
 * A later rise fails the test. Counts are recorded as Observed in implementation-notes.md.
 */
const BUDGET = {
  list: 14, itemReadOnly: 12, itemQ4: 12,
  accept: 32, reject: 28, lostRace: 22,
  link: 23, issueLink: 23, linkedTo: 4, unlink: 18,
  list1: 11, list50: 21, item50: 13,
};

beforeAll(async () => {
  bench = await startJobBench({
    wrapGateway: (gateway) => ({
      forUser(user, requestIdentifier) {
        const store = gateway.forUser(user, requestIdentifier);
        return {
          ...store,
          async createRecord(table, fields, callerId) {
            if (table === "watch-decision" && rival.user !== undefined) {
              const planted = await bench.harness.records.connector.createRecord(bench.harness.records.as(rival.user), "watch-decision", {
                watchItem: String(fields.watchItem), targetKind: "person", target: rival.person!, outcome: "rejected",
              });
              rival.user = undefined;
              if (planted.status !== "success") return createFailureResult({ operation: "createRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
            }
            return store.createRecord(table, fields, callerId);
          },
        };
      },
    }),
  });
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const mock = bench.harness.records.running;
  hubIdOfSourceItem = new Map(mock.mock.readRows(mock.run.runId, "srih_watchitems").map((row) => [String(row.srih_sourceitemid), String(row.srih_watchitemid)]));
}, 120_000);
afterAll(async () => { await bench?.close(); });

const users = () => bench.harness.answerKey().entries[0].users as KeyUser[];
const LEAD = () => users().filter((user) => user.mayAct)[0].hubUserId;
const STEWARD = () => users().filter((user) => user.mayAct)[1].hubUserId;
const READ_ONLY = () => users().find((user) => !user.mayAct)!.hubUserId;
const ROLE = () => seededRoleIds("stakeholder")[0];
const B4 = () => hubIdOfSourceItem.get("PACK-ITEM-730001")!;
const POLICY = () => hubIdOfSourceItem.get("PACK-ITEM-720001")!;

type Call = Parameters<typeof bench.harness.callDoor>;
/** One door call and the store requests it made. */
async function measured(user: string, method: Call[1], path: Call[2], options?: Call[3]) {
  const reply = await bench.harness.callDoor(user, method, path, options);
  return { reply, calls: bench.harness.storeRequestsOf(reply.requestId) };
}
const idem = () => ({ idempotencyKey: randomUUID() });

describe("T-SPEED-02 store requests per door are within the budget (nfr_perf_10, fr_006)", () => {
  it("nfr_perf_10 the list and the item page (read-only viewer and Q4 viewer) stay within their ceilings", async () => {
    const list = await measured(LEAD(), "GET", "/items");
    expect(list.reply.status).toBe(200);
    expect(list.calls, `list made ${list.calls}`).toBeGreaterThan(1);
    expect(list.calls, `list made ${list.calls}`).toBeLessThanOrEqual(BUDGET.list);
    const readOnly = await measured(READ_ONLY(), "GET", `/items/${B4()}`);
    expect(readOnly.reply.status).toBe(200);
    expect(readOnly.calls, `item (read-only) made ${readOnly.calls}`).toBeLessThanOrEqual(BUDGET.itemReadOnly);
    const q4 = await measured(LEAD(), "GET", `/items/${B4()}`);
    expect(q4.calls, `item (Q4) made ${q4.calls}`).toBeLessThanOrEqual(BUDGET.itemQ4);
    // The counting can fail: the list makes more than one request, so a budget of one is over.
    expect(list.calls).toBeGreaterThan(1);
  }, 30_000);

  it("nfr_perf_10 decide stays within its ceilings for an accept, a reject and an accept that loses the race and archives its link", async () => {
    const accept = await measured(LEAD(), "POST", `/items/${B4()}/decisions`, { body: { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3001"), outcome: "accept", role: ROLE() }, headers: idem() });
    expect(accept.reply.status, JSON.stringify(accept.reply.body)).toBe(200);
    expect(accept.calls, `accept made ${accept.calls}`).toBeLessThanOrEqual(BUDGET.accept);
    const reject = await measured(LEAD(), "POST", `/items/${B4()}/decisions`, { body: { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3002"), outcome: "reject" }, headers: idem() });
    expect(reject.reply.status, JSON.stringify(reject.reply.body)).toBe(200);
    expect(reject.calls, `reject made ${reject.calls}`).toBeLessThanOrEqual(BUDGET.reject);
    rival.user = STEWARD();
    rival.person = hubIdOfPackItem("PACK-PER-3003");
    const lost = await measured(LEAD(), "POST", `/items/${B4()}/decisions`, { body: { targetKind: "person", targetId: rival.person, outcome: "accept", role: ROLE() }, headers: idem() });
    expect(lost.reply.status, JSON.stringify(lost.reply.body)).toBe(409);
    expect(lost.calls, `lost race made ${lost.calls}`).toBeLessThanOrEqual(BUDGET.lostRace);
    expect(lost.calls).toBeGreaterThan(1);
  }, 30_000);

  it("nfr_perf_10 link, unlink and linked-to stay within their ceilings", async () => {
    const person = hubIdOfPackItem("PACK-PER-3004");
    const link = await measured(LEAD(), "POST", `/items/${POLICY()}/links`, { body: { person, role: ROLE() }, headers: idem() });
    expect(link.reply.status, JSON.stringify(link.reply.body)).toBe(200);
    expect(link.calls, `link made ${link.calls}`).toBeLessThanOrEqual(BUDGET.link);
    const issueLink = await measured(LEAD(), "POST", `/items/${POLICY()}/links`, { body: { issue: hubIdOfPackItem("PACK-ISS-80001") }, headers: idem() });
    expect(issueLink.calls, `issue link made ${issueLink.calls}`).toBeLessThanOrEqual(BUDGET.issueLink);
    const linkedTo = await measured(LEAD(), "GET", `/linked-to/people/${person}`);
    expect(linkedTo.reply.status, JSON.stringify(linkedTo.reply.body)).toBe(200);
    expect(linkedTo.calls, `linked-to made ${linkedTo.calls}`).toBeLessThanOrEqual(BUDGET.linkedTo);
    const shown = (link.reply.body as { links: Array<{ linkId: string; version: string; person?: { personId: string } }> }).links.find((entry) => entry.person?.personId === person)!;
    const unlink = await measured(LEAD(), "DELETE", `/items/${POLICY()}/links/${shown.linkId}`, { headers: { ...idem(), ifMatch: shown.version } });
    expect(unlink.reply.status, JSON.stringify(unlink.reply.body)).toBe(200);
    expect(unlink.calls, `unlink made ${unlink.calls}`).toBeLessThanOrEqual(BUDGET.unlink);
    expect(link.calls).toBeGreaterThan(unlink.calls - 1);
  }, 30_000);
});

/** A person, an Open issue and the link between them in the publisher's organisation, as the lead (one set of the 50). */
function must<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`Set-up refused: ${JSON.stringify(result.error)}`);
  return result.value;
}

describe("T-SPEED-05 the cost does not grow with the rows (nfr_perf_10, threat D3)", () => {
  const MANY = 50;
  beforeAll(async () => {
    const { connector } = bench.harness.records;
    const as = bench.harness.records.as(LEAD());
    const organisation = String(must(await connector.readRecord(as, "person", hubIdOfPackItem("PACK-PER-3001"), ["organisation"])).organisation);
    const organisationName = String(must(await connector.readRecord(as, "organisation", organisation, ["name"])).name);
    const seed = newPersonFieldsLike(seededExternalPerson(), LEAD());
    const role = ROLE();
    for (let at = 0; at < MANY; at += 1) {
      const person = must(await connector.createRecord(as, "person", { ...seed, organisation, personStatus: "active", scope: "network", sensitivity: "general", familyName: `Budget${String(at).padStart(3, "0")}` })).id;
      const issue = must(await connector.createRecord(as, "issue", { title: `SIMULATED DATA – budget issue ${String(at).padStart(3, "0")}`, issueType: "issue", stateOfPlay: "SIMULATED DATA", status: "open", scope: "network", sensitivity: "general", responsiblePerson: LEAD() })).id;
      must(await connector.createRecord(as, "link", { person, artefact: `issue:${issue}`, role, linkType: "mentioned", roleSource: "user", linkDate: "2026-12-18" }));
    }
    const context = bench.harness.policyWatchContext();
    for (let at = 0; at < MANY; at += 1) {
      const stored = await bench.store.upsertWatchItem(context, {
        sourceId: "SYS-013-feeds-mock", sourceItemId: `PACK-ITEM-72${5000 + at}`, kind: "policy_item", title: `SIMULATED DATA – budget item ${at}`, organisationName,
        publishedAt: "2026-12-10T00:00:00.000Z", link: "https://feeds.example/item", lastSeenAt: "2026-12-18T00:00:00.000Z",
        scope: READY_SETTINGS.itemScope, sensitivity: READY_SETTINGS.itemSensitivity, responsiblePerson: READY_SETTINGS.itemResponsiblePerson,
      } as never);
      expect(stored.status).toBe("success");
    }
    // The items just added are untouched by the decide and link cases, so the item page below costs the same alone or in file order.
    const mock = bench.harness.records.running;
    hubIdOfSourceItem = new Map(mock.mock.readRows(mock.run.runId, "srih_watchitems").map((row) => [String(row.srih_sourceitemid), String(row.srih_watchitemid)]));
  }, 180_000);

  it("nfr_perf_10 a list of 50 rows with 50 people and 50 issues each stays within its ceiling and does not widen the gap to a list of one row, in under 3 seconds", async () => {
    const one = await measured(LEAD(), "GET", "/items", { query: { pageSize: "1" } });
    const started = Date.now();
    const fifty = await measured(LEAD(), "GET", "/items", { query: { pageSize: "50" } });
    const seconds = (Date.now() - started) / 1000;
    expect(fifty.reply.status, JSON.stringify(fifty.reply.body)).toBe(200);
    const page = fifty.reply.body as { items: Array<{ suggestionCount: number }> };
    expect(page.items).toHaveLength(50);
    expect(page.items.filter((row) => row.suggestionCount >= 50).length, "rows with 50 or more suggestions").toBeGreaterThanOrEqual(40);
    // Measured alone on 19 Dec 2026: one row 11, fifty rows 21. Both are pinned, so the gap cannot widen with the rows.
    expect(one.calls, `one row made ${one.calls}`).toBeLessThanOrEqual(BUDGET.list1);
    expect(fifty.calls - one.calls, `50 rows made ${fifty.calls}, one row made ${one.calls}`).toBeLessThanOrEqual(BUDGET.list50 - BUDGET.list1);
    expect(fifty.calls).toBeLessThanOrEqual(BUDGET.list50);
    expect(seconds).toBeLessThan(3);
  }, 30_000);

  it("nfr_perf_10 an item page with 50 people and 50 issues stays within its ceiling, in under 3 seconds", async () => {
    const empty = await measured(READ_ONLY(), "GET", `/items/${hubIdOfSourceItem.get("PACK-ITEM-720003")}`);
    const started = Date.now();
    const full = await measured(READ_ONLY(), "GET", `/items/${hubIdOfSourceItem.get("PACK-ITEM-725000")}`);
    const seconds = (Date.now() - started) / 1000;
    expect(full.reply.status, JSON.stringify(full.reply.body)).toBe(200);
    const shown = (full.reply.body as { suggestions: { people: unknown[]; issues: unknown[]; moreNotShown: boolean } }).suggestions;
    expect([shown.people.length, shown.issues.length]).toEqual([50, 50]);
    expect(full.calls, `full made ${full.calls}, empty made ${empty.calls}`).toBeLessThanOrEqual(Math.max(empty.calls, BUDGET.item50));
    expect(full.calls).toBeLessThanOrEqual(BUDGET.item50);
    expect(seconds).toBeLessThan(3);
  }, 30_000);
});
