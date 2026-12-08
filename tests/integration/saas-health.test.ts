// F-041 T041: T-HLT-02, T-AUTH-03, T-FLT-03 in full and T-CTR-01 for `/health` (FR-013, FR-014, FR-018). The list
// `["general"]` is a test-only value (DEC-F041-03). Showing the state on a screen is F-047.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { accessEventTypes, administratorUser, engagerUser, saasBffContract, saasCalls } from "../helpers/saas-system";
import { seedSourceReader } from "../helpers/saas-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const BOTH = ["send to the SaaS product", "read from the SaaS product"];

let system: StartedSystem;
let token: string;

beforeAll(async () => {
  system = await startSystem({
    saas: { approvedDataClasses: () => ["general"], sourceReader: seedSourceReader() },
    write: () => undefined,
  });
  token = await system.tokenFor(administratorUser().hubUserId);
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

const health = (bearer: string | undefined) => saasCalls(system).call("/api/v1/saas/health", bearer);
const productCalls = () => system.saas.mock.receivedCalls(system.saas.runId).length;

/** The problems the contract finds in a reply, which includes any property it does not declare. */
const contractProblems = (schema: "SaasHealth" | "Problem", body: unknown) => saasBffContract.validateDetailed(schema, body);

describe("T-HLT-02 the health route", () => {
  it("answers an administrator with the state, the mode and no affected function", async () => {
    const reply = await health(token);

    expect(reply.status).toBe(200);
    expect(reply.json()).toStrictEqual({ state: "available", mode: "simulated", affectedFunctions: [] });
    expect(contractProblems("SaasHealth", reply.json())).toEqual([]);
  }, 60_000);

  it("answers 200 and names both functions when the product is down", async () => {
    system.saas.setFault("down");

    const reply = await health(token);
    system.saas.setFault("none");

    expect(reply.status).toBe(200);
    expect(reply.json()).toStrictEqual({ state: "unavailable", mode: "simulated", affectedFunctions: BOTH });
    expect(contractProblems("SaasHealth", reply.json())).toEqual([]);
  }, 60_000);
});

describe("T-AUTH-03 who may read health", () => {
  it.each([["no token", undefined], ["a bad token", "not-a-token"]])("answers 401 with %s and calls nothing", async (_case, bearer) => {
    const calls = productCalls();

    const reply = await health(bearer);

    expect(reply.status).toBe(401);
    expect(contractProblems("Problem", reply.json())).toEqual([]);
    expect(productCalls()).toBe(calls);
  }, 60_000);

  it("answers 403 to a hub user who is not an administrator, logged and sent as access.denied", async () => {
    const user = engagerUser();
    const events = system.saas.accessEvents().length;
    const calls = productCalls();

    const reply = await health(await system.tokenFor(user.hubUserId));

    expect(reply.status).toBe(403);
    expect(contractProblems("Problem", reply.json())).toEqual([]);
    expect(accessEventTypes(system, events)).toEqual(["access.denied"]);
    expect(system.records.accessLogRows().filter((row) => row.srih_actinguser === user.hubUserId && row.srih_outcome === "refused")).toHaveLength(1);
    expect(productCalls()).toBe(calls);
  }, 60_000);
});

describe("T-FLT-03 a product that stays down", () => {
  it("is left alone once a job run has opened the breaker, says so, and is called again after 30 seconds", async () => {
    // One breaker serves the jobs and the backend, so six sends in one run are enough to open it for both.
    for (let source = 1; source <= 6; source += 1) {
      expect((await saasCalls(system).send(token, `COM-00${source}`)).status).toBe(202);
    }
    system.saas.setFault("down");
    await system.saas.runJob("saas-send");
    const calls = productCalls();

    const reply = await health(token);
    const changes = await saasCalls(system).changes(token, "changedSince=2026-01-01T00:00:00Z");
    await system.saas.runJob("saas-send");

    expect(reply.json()).toStrictEqual({ state: "unavailable", mode: "simulated", affectedFunctions: BOTH });
    expect(changes.status).toBe(503);
    expect(productCalls()).toBe(calls);

    system.saas.setFault("none");
    // Only the clock moves: the open period is the real 30,000 ms.
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 30_001 });
    try {
      await system.saas.runJob("saas-send");
    } finally {
      vi.useRealTimers();
    }

    expect(productCalls()).toBeGreaterThan(calls);
  }, 120_000);
});
