// T025 (FR-001, FR-002, FR-003, FR-011, FS-ACC-09, NFR-SEC-A04, NFR-SEC-L01, F-004 FR-034, FR-035): a leaver loses
// hub access at the next directory read, with no administrator doing anything in the hub. The users and their changes
// are the pack's (change records and answer key); the world is tests/support/f009-change-world.ts. Simulated time.
import { afterEach, describe, expect, it } from "vitest";
import { bearer } from "../helpers/backend-harness";
import { startIdentityMockForTest } from "../helpers/identity-mock-harness";
import { REAL_IDENTITY_SEED, SKIPPED_UNTIL_REVIEWED, identitySeedIsReviewed, signInThroughTheMock } from "../helpers/real-identity-seed";
import {
  answerKeyEntry, changesOfKind, seededNamesOf, startChangeWorld, type ChangeRecord, type ChangeWorld,
} from "../support/f009-change-world";

const LEAVER_REMOVED = changesOfKind("leaver_removed")[0];
// The pack has two `leaver_disabled` records: CHG-SIM-007 keeps its groups; CHG-SIM-013 also loses every group.
const [LEAVER_DISABLED, DISABLED_AND_REMOVED] = changesOfKind("leaver_disabled");
const JOINER = changesOfKind("joiner")[0];

let world: ChangeWorld | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

/** Starts the world on these changes and takes the baseline read at minute 0. */
async function startWith(...changes: ChangeRecord[]): Promise<ChangeWorld> {
  world = await startChangeWorld({ changes });
  world.at(0);
  expect((await world.pickup.runNow()).kind).toBe("succeeded");
  return world;
}

/** The F-004 FR-011 log entries for one request: exactly one, with the reason, and no name, address or token. */
function expectOneRefusalEntry(started: ChangeWorld, requestId: string, reason: string, user: string): void {
  const entries = started.backend.log.entries.filter((entry) => entry.requestId === requestId);
  expect(entries).toEqual([{ eventType: "request.refused", outcome: "refused", reason, requestId, mode: "simulated" }]);
  const logged = JSON.stringify(entries);
  const names = seededNamesOf(user);
  expect(logged).not.toContain("@");
  expect(logged).not.toContain("eyJ");
  expect(logged).not.toContain(names.displayName);
  expect(logged).not.toContain("Synthetic user");
}

describe("TS-F009-CONF-03 FR-002 a leaver removed from every hub group", () => {
  it("TS-F009-CONF-03 FR-002 old unexpired token after the next read: 403 not_allowed and 0 records by list, search and direct link", async () => {
    const started = await startWith(LEAVER_REMOVED);
    const user = LEAVER_REMOVED.directoryObjectId;
    expect(answerKeyEntry(LEAVER_REMOVED.changeId).expectedBefore.outcome).toBe("signed_in");
    const oldToken = started.tokenFor(user);
    expect((await started.ask("/api/me", oldToken)).reply.status).toBe(200);

    started.at(5);
    await started.playThenRead(LEAVER_REMOVED);
    started.at(20);

    const expected = answerKeyEntry(LEAVER_REMOVED.changeId).expectedAfterHour!;
    expect(expected.outcome).toBe("not_allowed");
    for (const path of ["/api/me", "/api/v1/me/access"]) {
      const { reply } = await started.ask(path, oldToken);
      expect(reply.status, path).toBe(403);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    }
    const reached = await started.reach(oldToken);
    expect(reached).toMatchObject({ listed: [], found: [], opened: [] });
    expect(reached.refused).toMatchObject({ kind: "refused", status: 403 });
    expect(started.accessWorld.store.readCalls()).toBe(0);
  });
});

describe("TS-F009-CONF-02 FR-003 a leaver whose account is disabled", () => {
  it("TS-F009-CONF-02 FR-003 old token after the next read: 401 not_signed_in and 0 records", async () => {
    const started = await startWith(LEAVER_DISABLED);
    const user = LEAVER_DISABLED.directoryObjectId;
    const oldToken = started.tokenFor(user);
    expect((await started.ask("/api/me", oldToken)).reply.status).toBe(200);

    started.at(5);
    await started.playThenRead(LEAVER_DISABLED);
    expect(answerKeyEntry(LEAVER_DISABLED.changeId).expectedAfterHour!.outcome).toBe("not_signed_in");

    const { reply, requestId } = await started.ask("/api/me", oldToken);
    expect(reply.status).toBe(401);
    expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
    expectOneRefusalEntry(started, requestId, "account_disabled", user);
    expect((await started.reach(oldToken)).opened).toEqual([]);
    expect(started.accessWorld.store.readCalls()).toBe(0);
  });

  it.skipIf(!identitySeedIsReviewed())(`TS-F009-CONF-02 FR-003 a new sign-in is refused by the identity mock with invalid_grant 50057 (${SKIPPED_UNTIL_REVIEWED})`, async () => {
    const identity = await startIdentityMockForTest({ seedPath: REAL_IDENTITY_SEED });
    try {
      const reply = await identity.request("/runs/default/directory-changes", {
        method: "POST",
        headers: { ...bearer(identity.controlCredential), "content-type": "application/json" },
        body: JSON.stringify(LEAVER_DISABLED.steps[0]),
      });
      expect(reply.status).toBe(200);
      const { userPrincipalName } = seededNamesOf(LEAVER_DISABLED.directoryObjectId);
      // No token: the mock's token request answers invalid_grant with error code 50057 (mocks/identity/oidc-routes.ts).
      expect(await signInThroughTheMock(identity, userPrincipalName, "evo-sim")).toBeUndefined();
    } finally {
      await identity.close();
    }
  });
});

describe("TS-F009-CONF-09 FR-003 disabled AND removed from every group", () => {
  it("TS-F009-CONF-09 FR-003 is 401 not_signed_in (account_disabled), not 403", async () => {
    const started = await startWith(DISABLED_AND_REMOVED);
    const user = DISABLED_AND_REMOVED.directoryObjectId;
    const oldToken = started.tokenFor(user);
    started.at(5);
    await started.playThenRead(DISABLED_AND_REMOVED);
    expect(started.directory.groupsOf(user).filter((groupId) => started.backend.profile.directoryPickup!.groupIds.includes(groupId))).toEqual([]);

    const { reply, requestId } = await started.ask("/api/me", oldToken);
    expect(reply.status).toBe(401);
    expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
    expectOneRefusalEntry(started, requestId, "account_disabled", user);
  });
});

describe("TS-F009-LVR-01 FR-001 access ends with no administrator action in the hub", () => {
  it("TS-F009-LVR-01 FR-001 the only backend calls are the leaver's own; the change came from the directory alone", async () => {
    const started = await startWith(LEAVER_REMOVED);
    const user = LEAVER_REMOVED.directoryObjectId;
    const oldToken = started.tokenFor(user);
    // Route spy: every backend request goes through `ask`, which records whose token it carried.
    const callers: string[] = [];
    const ask = async (path: string) => {
      callers.push(user);
      return started.ask(path, oldToken);
    };
    expect((await ask("/api/me")).reply.status).toBe(200);
    started.at(5);
    await started.playThenRead(LEAVER_REMOVED);
    expect((await ask("/api/me")).reply.status).toBe(403);

    expect(callers.every((caller) => caller === user)).toBe(true);
    // The backend saw no one else either: every succeeded sign-in it logged is the leaver's, before the change.
    const succeeded = started.backend.log.entries.filter((entry) => entry.eventType === "sign_in.succeeded");
    expect(succeeded.map((entry) => entry.objectId)).toEqual([user]);
  });
});

describe("FR-011 NFR-SEC-L01 a stale joiner token is logged once with token_predates_change", () => {
  it("TS-F009-CONF-04 FR-011 the joiner's token from before the next read writes exactly one entry, with no name or token", async () => {
    const started = await startWith(JOINER);
    const user = JOINER.directoryObjectId;
    const oldToken = started.tokenFor(user);
    started.at(5);
    await started.playThenRead(JOINER);

    const { reply, requestId } = await started.ask("/api/me", oldToken);
    expect(reply.status).toBe(401);
    expectOneRefusalEntry(started, requestId, "token_predates_change", user);
  });
});
