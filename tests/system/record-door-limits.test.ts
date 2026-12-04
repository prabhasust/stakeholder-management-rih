// T017 (TS-22 limits enforced; threat-model T-16; FR-030, NFR-RF-04): every input limit each read door takes is
// enforced before the store is asked: one over-limit call per limit gives 400 bad_request whose `field` names the
// parameter, and the records mock's request log holds no store call for that request id. A flood past the backend's
// per-client limit gives 429 throttled with Retry-After of 1 to 60 seconds and no hub data (run last: it uses up the
// limit for this started system).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { frameworkKey } from "../helpers/framework-key";
import { callBackend, listDoor, listQuery, recordDoor, searchDoor, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let token: string;
let visibleId: string;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  const entry = frameworkKey().lists[0].users[0];
  token = await system.tokenFor(entry.user);
  visibleId = entry.visible[0].id;
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const fields = (count: number) => Array.from({ length: count }, (_, index) => `field${index}`);

function expectRefusedBeforeStore(reply: DoorReply, field: string, label: string): void {
  expect(reply.status, label).toBe(400);
  expect(reply.body, label).toMatchObject({ type: "urn:srih:problem:bad_request", field });
  const storeCalls = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
  expect(storeCalls, label).toEqual([]);
}

describe("T-16 input limits of the read doors", () => {
  it("nfr_rf_04 pageSize 101 is refused on list and search", async () => {
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["title"], pageSize: 101 }), "pageSize", "list");
    expectRefusedBeforeStore(await searchDoor(system, token, "issue", { keyword: "bulk", fields: ["title"], pageSize: 101 }), "pageSize", "search");
  });

  it("nfr_rf_04 31 fields are refused on list, record and search", async () => {
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: fields(31) }), "fields", "list");
    expectRefusedBeforeStore(await recordDoor(system, token, "issue", visibleId, fields(31)), "fields", "record");
    expectRefusedBeforeStore(await searchDoor(system, token, "issue", { keyword: "bulk", fields: fields(31) }), "fields", "search");
  });

  it("nfr_rf_04 6 filters are refused on list", async () => {
    const filter = Object.fromEntries(fields(6).map((name) => [name, "x"]));
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["title"], filter }), "filter", "list");
  });

  it("nfr_rf_04 a search body over 4,000 characters is refused", async () => {
    const body = JSON.stringify({ keyword: "bulk", fields: ["title"], padding: "x".repeat(4100) });
    const reply = await callBackend(system, token, "POST", "/api/v1/records/issue/search", { rawBody: body });
    expectRefusedBeforeStore(reply, "body", "search");
  });

  it("fr_030 other values outside their limits are refused naming the parameter", async () => {
    expectRefusedBeforeStore(await listDoor(system, token, "setting", { fields: ["key"] }), "table", "configuration table");
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["scope"] }), "fields", "scope is never returned");
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["title"], sort: "description" }), "sort", "not sortable");
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["title"], filter: { title: "x" } }), "filter", "not filterable");
    expectRefusedBeforeStore(await recordDoor(system, token, "issue", "not-a-uuid", ["title"]), "id", "id");
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["title"], cursor: "!!" }), "cursor", "cursor pattern");
    expectRefusedBeforeStore(await searchDoor(system, token, "issue", { keyword: "x".repeat(101), fields: ["title"] }), "keyword", "keyword");
    // B3 (PR feedback 1): a lookup filter takes only an id, so no query syntax reaches the store's $filter.
    const idWithQuery = "3f0c2a4e-8d1b-4c6a-9e2f-1a2b3c4d5e6f or contains(srih_description,'x')";
    expectRefusedBeforeStore(await listDoor(system, token, "issue", { fields: ["title"], filter: { category: idWithQuery } }), "filter", "lookup with query syntax");
    expectRefusedBeforeStore(await listDoor(system, token, "risk", { fields: ["title"], filter: { category: "community" } }), "filter", "lookup that is not an id");
    const byId = await listDoor(system, token, "issue", { fields: ["title"], filter: { category: "3f0c2a4e-8d1b-4c6a-9e2f-1a2b3c4d5e6f" } });
    expect(byId.status, "a lookup filter that is an id is taken").toBe(200);
    const queryOnSearch = await callBackend(system, token, "POST", `/api/v1/records/issue/search?${listQuery({ fields: ["title"] })}`, { body: { keyword: "bulk", fields: ["title"] } });
    expect(queryOnSearch.status).toBe(400);
  });
});

describe("T-16 the backend's per-client rate limit on the read doors", () => {
  it("nfr_rf_04 a flood gives 429 throttled with Retry-After of 1 to 60 seconds and no hub data, on every door", async () => {
    let throttled: DoorReply | undefined;
    for (let attempt = 0; attempt < 2000 && !throttled; attempt += 1) {
      const reply = await callBackend(system, token, "GET", `/api/v1/records/issue?fields=title&pageSize=1`);
      if (reply.status === 429) throttled = reply;
    }
    expect(throttled).toBeDefined();
    const replies = [
      throttled as DoorReply,
      await recordDoor(system, token, "issue", visibleId, ["title"]),
      await searchDoor(system, token, "issue", { keyword: "bulk", fields: ["title"] }),
    ];
    for (const reply of replies) {
      expect(reply.status).toBe(429);
      expect(reply.body.type).toBe("urn:srih:problem:throttled");
      const retryAfter = Number(reply.headers["retry-after"]);
      expect(retryAfter).toBeGreaterThanOrEqual(1);
      expect(retryAfter).toBeLessThanOrEqual(60);
      expect(reply.body.records).toBeUndefined();
    }
  }, 240_000);
});
