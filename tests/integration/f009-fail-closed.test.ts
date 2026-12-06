// T029 (FR-007, FR-010, FR-011, NFR-001, NFR-AVL-11, NFR-SEC-L01, SIM-MCK-05): membership that cannot be confirmed is
// "we can't confirm your access", never access. A real pick-up (createDirectoryPickup) feeds the real backend server;
// the directory and the hub clock are scripted, so simulated minutes pass in no time.
// The token check is not under test here (F-004 proves it), so the fake verifier accepts the test's claims.
// CON-01's own retries before it reports `throttled` are proved in tests/integration/con-01-member-accounts-faults.test.ts.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import type { RequestContext } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import { createDirectoryPickup, type DirectoryMemberAccount, type DirectoryPickup } from "../../services/bff/src/directory-access/directory-pickup";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { FakeClaimsVerifier, fakeTokenFor } from "../support/access-backend";

const HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c1";
const USER = { hubUserId: "5d0c1a00-0000-4000-8000-000000000f01", groupIds: [HUB_GROUP] };
const MINUTE = 60_000;
// The start of the run every test reads first: a schedule slot, so slot rounding changes nothing.
const S = new Date("2026-12-04T00:00:00.000Z").getTime();

const success = <T>(value: T): ConnectorResult<T> => ({ status: "success", operation: "test", value, durationMilliseconds: 0, retryCount: 0 });
const failure = (category: SharedErrorCategory): ConnectorResult<never> => ({
  status: "failure", operation: "test", error: { category, retryable: false }, durationMilliseconds: 0, retryCount: 0,
});

/** A directory whose answer the test sets, and a clock the test moves. */
function scriptedWorld() {
  let time = S;
  let fault: SharedErrorCategory | undefined;
  /** Called after each group read: CONF-08 moves the clock and removes the user there. */
  let afterGroupRead: (groupId: string) => void = () => undefined;
  let members = new Map<string, DirectoryMemberAccount[]>([[HUB_GROUP, [{ objectId: USER.hubUserId, accountEnabled: true }]]]);
  const clock = { now: () => new Date(time) };
  const directory = {
    async listGroupMemberAccounts(groupId: string, _context: RequestContext) {
      if (fault !== undefined) return failure(fault);
      const result = success([...(members.get(groupId) ?? [])]);
      afterGroupRead(groupId);
      return result;
    },
    async getUserAccount(userId: string, _context: RequestContext) {
      if (fault !== undefined) return failure(fault);
      return success({ objectId: userId, accountEnabled: true });
    },
  };
  return {
    clock, directory,
    at: (minutes: number, seconds = 0) => { time = S + minutes * MINUTE + seconds * 1000; },
    failWith: (category: SharedErrorCategory | undefined) => { fault = category; },
    onGroupRead: (step: (groupId: string) => void) => { afterGroupRead = step; },
    removeUser: () => { members = new Map(); },
  };
}

/** F-006's access services, counting every use: a refused request must touch none of them (0 records). */
function countingAccess() {
  const touched: string[] = [];
  const access = new Proxy({}, {
    get: (_target, name) => { touched.push(String(name)); return () => { throw new Error("records were asked for"); }; },
  }) as BackendAccessServices;
  return { access, touched };
}

let backend: BackendHarness | undefined;
afterEach(async () => { await backend?.close(); backend = undefined; });

async function startWorld() {
  const world = scriptedWorld();
  const { access, touched } = countingAccess();
  let pickup: DirectoryPickup | undefined;
  backend = await startBackendForTest({
    verifier: new FakeClaimsVerifier(),
    access,
    membership: { record: () => pickup!.record(), clock: world.clock, maxAgeMinutes: 60 },
  });
  const settings = backend.profile.directoryPickup!;
  pickup = createDirectoryPickup({
    directory: world.directory, settings, clock: world.clock,
    events: { recordChanges: async () => undefined },
    health: { onSuccess: () => undefined, onFailure: () => undefined, check: async () => undefined },
    log: () => undefined,
  });
  const harness = backend;
  /** Sends one request with a new request id (a UUID v4, as F-004 requires) and returns the reply with that id. */
  const ask = async (path: string) => {
    const requestId = randomUUID();
    const reply = await harness.request(path, { headers: { authorization: `Bearer ${fakeTokenFor(USER)}`, "x-request-id": requestId } });
    return { reply, requestId };
  };
  return { world, pickup, touched, backend: harness, ask };
}

/** The 503 and its one log entry (FR-011 sentence 4, NFR-SEC-L01). */
function expectCannotConfirm(asked: { reply: Awaited<ReturnType<BackendHarness["request"]>>; requestId: string }, harness: BackendHarness) {
  const { reply, requestId } = asked;
  expect(reply.status).toBe(503);
  expect(reply.json()).toMatchObject({
    type: "urn:srih:problem:identity_unavailable",
    title: "We can't confirm your access right now.",
    detail: "Try again in a few minutes.",
  });
  const entries = harness.log.entries.filter((entry) => entry.requestId === requestId);
  expect(entries).toEqual([{ eventType: "request.refused", outcome: "refused", reason: "membership_unconfirmed", requestId, mode: "simulated" }]);
  const logged = JSON.stringify(entries);
  expect(logged).not.toContain("Synthetic user");
  expect(logged).not.toContain("@evo-sim.example");
  expect(logged).not.toContain("fake.");
}

const FAULTS: Array<{ name: string; category?: SharedErrorCategory }> = [
  { name: "down", category: "unavailable" },
  { name: "throttled beyond the retry limit", category: "throttled" },
  { name: "bad_data", category: "bad_data" },
  { name: "pick-up stopped" },
];

describe("TS-F009-CONF-01 FR-010 directory reads failing: 503 from 60 minutes after the last successful start", () => {
  for (const fault of FAULTS) {
    it(`${fault.name}: /api/me and a records route are 503 identity_unavailable, with 0 records and one log entry each`, async () => {
      const { world, pickup, touched, backend: harness, ask } = await startWorld();
      expect((await pickup.runNow()).kind).toBe("succeeded");

      // Every later read fails (or, stopped, none is made). The old record still confirms until S+60.
      world.failWith(fault.category);
      for (const minute of [15, 30, 45]) {
        world.at(minute);
        if (fault.category !== undefined) expect((await pickup.runNow()).kind).toBe("failed");
      }
      world.at(59, 59);
      expect((await ask("/api/me")).reply.status).toBe(200);

      for (const [minute, path] of [[60, "/api/me"], [60, "/api/v1/me/access"], [75, "/api/me"], [75, "/api/v1/me/access"]] as const) {
        world.at(minute);
        expectCannotConfirm(await ask(path), harness);
      }
      expect(touched).toEqual([]);
    });
  }
});

describe("TS-F009-CONF-08 FR-010 the hour counts from the START of the last successful run", () => {
  it("a run from S that ends at about S+10, with the user removed just after their group was read: 200 at S+59:59, 503 at S+60:00", async () => {
    const { world, pickup, touched, backend: harness, ask } = await startWorld();
    // Throttled replies slow the run: it reaches the hub group at S and finishes at S+10. The user is removed from
    // the directory just after that group was read, so the record (readAt = S) still holds them.
    world.onGroupRead((groupId) => {
      if (groupId === HUB_GROUP) world.removeUser();
      world.at(10);
    });
    const run = await pickup.runNow();
    expect(run.kind).toBe("succeeded");
    if (run.kind === "succeeded") {
      expect(run.readAt.getTime()).toBe(S);
      expect(run.finishedAt.getTime()).toBe(S + 10 * MINUTE);
    }

    world.at(59, 59);
    expect((await ask("/api/me")).reply.status).toBe(200);
    world.at(60);
    expectCannotConfirm(await ask("/api/me"), harness);
    expectCannotConfirm(await ask("/api/v1/me/access"), harness);
    expect(touched).toEqual([]);
  });
});
