// T030, privacy threat P-01 (FR-012, NFR-SEC-L01): the membership record never leaves the backend process. No route
// returns what it holds about anyone, and the pick-up's log lines hold counts and categories only, never a
// directory object id. Only the decision (auth-decision.ts) and the start (start-backend.ts) reach the record.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import { createDirectoryPickup, type DirectoryMemberAccount, type PickupLogLine } from "../../services/bff/src/directory-access/directory-pickup";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { FakeClaimsVerifier, fakeTokenFor } from "../support/access-backend";

const HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c1";
const userId = (n: number) => `5d0c1a00-0000-4000-8000-00000000f1${String(n).padStart(2, "0")}`;
const CALLER = userId(1);
const OTHERS = [userId(2), userId(3), userId(4)];

const success = <T>(value: T): ConnectorResult<T> => ({ status: "success", operation: "test", value, durationMilliseconds: 0, retryCount: 0 });

/** A directory holding the caller and three others in the hub group; `leave` takes one out, disabled. */
function directoryWith(members: string[]) {
  let current = members;
  const disabled = new Set<string>();
  return {
    directory: {
      listGroupMemberAccounts: async (groupId: string) =>
        success<DirectoryMemberAccount[]>(groupId === HUB_GROUP ? current.map((objectId) => ({ objectId, accountEnabled: true })) : []),
      getUserAccount: async (objectId: string) => success({ objectId, accountEnabled: !disabled.has(objectId) }),
    },
    leave: (objectId: string) => { current = current.filter((member) => member !== objectId); disabled.add(objectId); },
  };
}

const clock = { now: () => new Date() };
const world = directoryWith([CALLER, ...OTHERS]);
const pickupLines: PickupLogLine[] = [];
let backend: BackendHarness;

beforeAll(async () => {
  let pickup: ReturnType<typeof createDirectoryPickup> | undefined;
  backend = await startBackendForTest({
    verifier: new FakeClaimsVerifier(),
    membership: { record: () => pickup!.record(), clock, maxAgeMinutes: 60 },
  });
  pickup = createDirectoryPickup({
    directory: world.directory, settings: backend.profile.directoryPickup!, clock,
    events: { recordChanges: async () => undefined },
    health: { onSuccess: () => undefined, onFailure: () => undefined, check: async () => undefined },
    log: (line) => pickupLines.push(line),
  });
  await pickup.runNow();
  // A leaver, so the second run logs a change and keeps a disabled account: the lines with the most to give away.
  world.leave(OTHERS[0]);
  await pickup.runNow();
});
afterAll(async () => { await backend.close(); });

const API_ROUTES = ["/api/me", "/api/v1/me/access", "/api/v1/access/settings", "/api/v1/access-log/entries"];

describe("P-01 the membership record is not exposed", () => {
  it("FR-012 no /api route returns another user's directory object id from the record", async () => {
    for (const path of API_ROUTES) {
      const reply = await backend.request(path, {
        headers: { authorization: `Bearer ${fakeTokenFor({ hubUserId: CALLER, groupIds: [HUB_GROUP] })}`, "x-request-id": randomUUID() },
      });
      for (const other of OTHERS) expect(reply.text, path).not.toContain(other);
    }
  });

  it("NFR-SEC-L01 the pick-up's log lines hold counts and categories only, never a directory object id", () => {
    expect(pickupLines.map((line) => line.event)).toEqual(["directory_pickup.succeeded", "directory_pickup.succeeded"]);
    const logged = JSON.stringify(pickupLines);
    for (const id of [CALLER, ...OTHERS, HUB_GROUP]) expect(logged).not.toContain(id);
    expect(logged).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
    for (const line of pickupLines) {
      for (const value of Object.values(line)) expect(["string", "number"]).toContain(typeof value);
    }
  });

  it("P-01 only the decision and the start reach the membership record from outside the directory-access folder", () => {
    const reach: string[] = [];
    const walk = (folder: string) => {
      for (const name of readdirSync(folder)) {
        const path = join(folder, name);
        if (statSync(path).isDirectory()) { if (name !== "directory-access") walk(path); continue; }
        if (/\.tsx?$/.test(name) && /directory-access\/(membership-record|directory-pickup)"/.test(readFileSync(path, "utf8"))) reach.push(path);
      }
    };
    walk("services/bff/src");
    expect(reach.sort()).toEqual(["services/bff/src/auth/auth-decision.ts", "services/bff/src/start-backend.ts"]);
  });
});
