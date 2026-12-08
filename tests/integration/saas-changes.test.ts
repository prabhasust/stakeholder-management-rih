// F-041 T023: T-READ-03 (the 502), T-READ-04, T-RID-01 and T-CTR-01 for `/changes`, through the started system
// (FR-001, FR-017, FR-018; SIM-MCK-12).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { problemOfProductFailure } from "../../services/bff/src/saas/changes-route";
import { administratorUser, saasBffContract, saasCalls } from "../helpers/saas-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let token: string;

beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  token = await system.tokenFor(administratorUser().hubUserId);
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

afterEach(() => {
  system.setMockFault(system.saas.runId, "none");
  vi.restoreAllMocks();
});

/** Records changed in a year nothing else uses, so a test reads only its own. */
function addRecords(year: number, count: number): string {
  system.saas.mock.addRecords(system.saas.runId, Array.from({ length: count }, (_, index) => ({
    id: `SAAS-${year}-${String(index).padStart(4, "0")}`, subject: "Added by a test", occursOn: "2026-12-01", contactRef: "GOV-001",
    modifiedAt: new Date(Date.UTC(year, 0, 1, 0, index)).toISOString(),
  })));
  return `changedSince=${encodeURIComponent(`${year}-01-01T00:00:00Z`)}`;
}

describe("T-READ-04 the change list", () => {
  it("pages through five changes two at a time, each once, with ids and times only", async () => {
    const since = addRecords(2031, 5);
    const seen: Array<{ productId: string; changedAt: string }> = [];
    const sizes: number[] = [];
    let cursor: string | null = null;

    do {
      const reply = await saasCalls(system).changes(token, `${since}&pageSize=2${cursor ? `&cursor=${cursor}` : ""}`);
      expect(reply.status).toBe(200);
      const page = reply.json() as { changes: typeof seen; nextCursor: string | null };
      expect(saasBffContract.validate("ChangeList", page)).toEqual([]);
      expect(reply.text).not.toContain("Added by a test");
      seen.push(...page.changes);
      sizes.push(page.changes.length);
      cursor = page.nextCursor;
    } while (cursor && sizes.length < 5);

    expect(sizes).toEqual([2, 2, 1]);
    expect(seen.map((change) => change.productId)).toEqual([0, 1, 2, 3, 4].map((index) => `SAAS-2031-000${index}`));
  }, 60_000);

  it.each([
    ["a broken cursor", "changedSince=2026-01-01T00:00:00Z&cursor=%21%21", "cursor"],
    ["a cursor that says nothing", "changedSince=2026-01-01T00:00:00Z&cursor=abcd", "cursor"],
    ["no time", "pageSize=2", "changedSince"],
    ["a time that is not one", "changedSince=yesterday", "changedSince"],
    ["a page over 100", "changedSince=2026-01-01T00:00:00Z&pageSize=101", "pageSize"],
    ["a parameter nobody declared", "changedSince=2026-01-01T00:00:00Z&all=true", "all"],
  ])("refuses %s with 400", async (_case, query, field) => {
    const reply = await saasCalls(system).changes(token, query);

    expect(reply.status).toBe(400);
    expect(reply.json()).toMatchObject({ field });
    expect(saasBffContract.validate("Problem", reply.json())).toEqual([]);
  }, 60_000);
});

describe("when the product does not answer well", () => {
  it.each([
    ["down", 503, "unavailable"],
    ["bad_data", 502, "bad_data"],
    ["throttled", 429, "throttled"],
  ] as const)("answers a product that is %s with %i", async (fault, status, type) => {
    system.setMockFault(system.saas.runId, fault);

    const reply = await saasCalls(system).changes(token, "changedSince=2026-01-01T00:00:00Z");

    expect(reply.status).toBe(status);
    expect(reply.json().type).toBe(`urn:srih:problem:${type}`);
    expect(saasBffContract.validate("Problem", reply.json())).toEqual([]);
    if (status === 429) expect(Number(reply.headers["retry-after"])).toBe(1);
  }, 60_000);

  it.each(["not_found", "conflict", "unauthorised", "forbidden", "not_allowed"] as const)(
    "never passes a product %s on as the caller's own", (category) => {
      expect(problemOfProductFailure({ category, retryable: false })).toEqual({ problem: "unavailable" });
    },
  );

  it("gives at most 60 seconds as the time to wait", () => {
    expect(problemOfProductFailure({ category: "throttled", retryable: true, retryAfterMilliseconds: 3_600_000 }))
      .toEqual({ problem: "throttled", retryAfterSeconds: 60 });
  });

  it("T-READ-03 answers 502 when there are more than 20 product pages", async () => {
    const since = addRecords(2032, 1_001);

    const reply = await saasCalls(system).changes(token, since);

    expect(reply.status).toBe(502);
    expect(reply.json().type).toBe("urn:srih:problem:bad_data");
  }, 90_000);
});

describe("T-RID-01 one request identifier all the way", () => {
  it("is in the backend log, the connector's diagnostic and the product's request log", async () => {
    const written = vi.spyOn(process.stdout, "write");
    const requestId = "0f041000-0000-4000-8000-000000000001";

    await saasCalls(system).changes(token, "changedSince=2026-01-01T00:00:00Z", { "x-request-id": requestId });

    const lines = written.mock.calls.map(([line]) => String(line)).filter((line) => line.includes(requestId));
    expect(lines.some((line) => line.includes("sign_in.succeeded"))).toBe(true);
    expect(lines.some((line) => line.includes("saas-product-connector") && line.includes("readChangedRecords"))).toBe(true);
    expect(system.saas.mock.receivedCalls(system.saas.runId).some((call) => call.requestId === requestId)).toBe(true);
  }, 60_000);
});
