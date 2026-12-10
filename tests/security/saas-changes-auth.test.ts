// F-041 T023: T-AUTH-02, only a hub administrator may read the change list (FR-018).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { accessEventTypes, engagerUser, saasCalls } from "../helpers/saas-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
const QUERY = "changedSince=2026-01-01T00:00:00Z";

beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

describe("T-AUTH-02 who may read changes", () => {
  it.each([["no token", undefined], ["a bad token", "not-a-token"]])("answers 401 with %s and calls nothing", async (_case, token) => {
    expect((await saasCalls(system).changes(token, QUERY)).status).toBe(401);
    expect(system.saas.mock.receivedCalls(system.saas.runId)).toEqual([]);
  }, 60_000);

  it("answers 403 to a hub user who is not an administrator, logged and sent as access.denied", async () => {
    const user = engagerUser();
    const events = system.saas.accessEvents().length;

    const reply = await saasCalls(system).changes(await system.tokenFor(user.hubUserId), QUERY);

    expect(reply.status).toBe(403);
    expect(accessEventTypes(system, events)).toEqual(["access.denied"]);
    expect(system.records.accessLogRows().filter((row) => row.srih_actinguser === user.hubUserId && row.srih_outcome === "refused")).toHaveLength(1);
    expect(system.saas.mock.receivedCalls(system.saas.runId)).toEqual([]);
  }, 60_000);
});
