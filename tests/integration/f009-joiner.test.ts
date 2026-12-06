// T026 (FR-004, FR-006, NFR-SEC-A03, F-004 FR-034): a joiner gets in at the next directory read. A token issued before
// that read is asked to refresh once (401 token_predates_change); a new token gets exactly the answer key's roles,
// scopes and clearance. The users and changes are the pack's; the world is tests/support/f009-change-world.ts.
// JNR-02's sign-in part plays the changes through the identity mock's engine intake on the real identity seed, so it
// runs once a person has recorded that seed's review (F-004 FR-033).
import { afterEach, describe, expect, it } from "vitest";
import { handleEngineEvent } from "../../mocks/shared/engine-intake-registry";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import { startIdentityMockForTest } from "../helpers/identity-mock-harness";
import { REAL_IDENTITY_SEED, SKIPPED_UNTIL_REVIEWED, identitySeedIsReviewed, signInThroughTheMock } from "../helpers/real-identity-seed";
import {
  answerKeyEntry, changesOfKind, seededNamesOf, startChangeWorld, type ChangeRecord, type ChangeWorld,
} from "../support/f009-change-world";

const JOINER = changesOfKind("joiner")[0];
const PAIRED_LEAVER = changesOfKind("leaver_disabled").find((change) => changesOfKind("joiner_reenabled")[0].directoryObjectId === change.directoryObjectId)!;
const REENABLED = changesOfKind("joiner_reenabled")[0];
/** A group the hub never reads: not a pick-up group, so the directory never reports it (FR-034's "no hub group"). */
const NON_HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c3";

let world: ChangeWorld | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

async function startWith(...changes: ChangeRecord[]): Promise<ChangeWorld> {
  world = await startChangeWorld({ changes });
  world.at(0);
  expect((await world.pickup.runNow()).kind).toBe("succeeded");
  return world;
}

describe("TS-F009-JNR-01 FR-004 a joiner from no hub group", () => {
  it("TS-F009-JNR-01 FR-004 before: 403; an older token after the read: 401 token_predates_change; a new token: 200 with the answer key's access", async () => {
    const started = await startWith(JOINER);
    const user = JOINER.directoryObjectId;
    const expected = answerKeyEntry(JOINER.changeId);
    expect(expected.expectedBefore.outcome).toBe("not_allowed");

    const oldToken = started.tokenFor(user);
    const before = await started.ask("/api/me", oldToken);
    expect(before.reply.status).toBe(403);
    expect(before.reply.json().type).toBe("urn:srih:problem:not_allowed");

    started.at(5);
    await started.playThenRead(JOINER);
    started.at(16);
    const stale = await started.ask("/api/me", oldToken);
    expect(stale.reply.status).toBe(401);
    // The body is not_signed_in's (contracts/bff-access-change.openapi.yaml, ADR-004); only the header names the reason.
    expect(stale.reply.json().type).toBe("urn:srih:problem:not_signed_in");
    expect(stale.reply.headers["www-authenticate"]).toContain('error_description="token_predates_change"');

    const newToken = started.tokenFor(user);
    const after = await started.ask("/api/me", newToken);
    expect(after.reply.status).toBe(200);
    const afterHour = expected.expectedAfterHour!;
    expect(afterHour.outcome).toBe("signed_in");
    expect([...after.reply.json().roles].sort()).toEqual([...afterHour.roles].sort());
    expect(await started.accessSummary(newToken)).toEqual({
      roles: [...afterHour.roles].sort(), scopes: [...afterHour.scopes].sort(), clearance: afterHour.clearance,
    });
  });

  it("TS-F009-JNR-03 NFR-SEC-A03 added only to a group the hub does not use: still 403", async () => {
    const started = await startWith(JOINER);
    const user = JOINER.directoryObjectId;
    started.directory.addMembership(user, NON_HUB_GROUP);
    started.at(15);
    expect((await started.pickup.runNow()).kind).toBe("succeeded");
    const { reply } = await started.ask("/api/me", started.tokenFor(user));
    expect(reply.status).toBe(403);
    expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    expect(started.directory.groupReads).not.toContain(NON_HUB_GROUP);
  });
});

describe("TS-F009-JNR-02 FR-006 a leaver who is re-enabled", () => {
  it("TS-F009-JNR-02 FR-006 refused between the leave and the re-enable; after it, a new token gets the answer key's access", async () => {
    const started = await startWith(PAIRED_LEAVER);
    const user = PAIRED_LEAVER.directoryObjectId;
    started.at(5);
    await started.playThenRead(PAIRED_LEAVER);
    const between = await started.ask("/api/me", started.tokenFor(user));
    expect(between.reply.status).toBe(401);
    expect(answerKeyEntry(REENABLED.changeId).expectedBefore.outcome).toBe("not_signed_in");

    started.at(20);
    await started.playThenRead(REENABLED);
    started.at(31);
    const newToken = started.tokenFor(user);
    const after = await started.ask("/api/me", newToken);
    expect(after.reply.status).toBe(200);
    const afterHour = answerKeyEntry(REENABLED.changeId).expectedAfterHour!;
    expect([...after.reply.json().roles].sort()).toEqual([...afterHour.roles].sort());
    expect(await started.accessSummary(newToken)).toEqual({
      roles: [...afterHour.roles].sort(), scopes: [...afterHour.scopes].sort(), clearance: afterHour.clearance,
    });
  });

  it.skipIf(!identitySeedIsReviewed())(`TS-F009-JNR-02 FR-006 played through the engine intake, sign-in is refused between and allowed after (${SKIPPED_UNTIL_REVIEWED})`, async () => {
    const identity = await startIdentityMockForTest({ seedPath: REAL_IDENTITY_SEED });
    try {
      const { userPrincipalName } = seededNamesOf(PAIRED_LEAVER.directoryObjectId);
      const step = (stepIndex: number, action: "leaver" | "joiner"): EngineEvent => ({
        requestIdentifier: `00000000-0000-4000-8000-${String(stepIndex).padStart(12, "0")}`,
        scenarioRunId: "SCN-RUN-F009-JNR-02", stepIndex, eventType: "identity.change", action,
        simulatedTime: "2026-12-04T09:00:00.000Z",
        people: [{ role: "user", personId: "P-JNR-02", address: userPrincipalName }], items: [],
      });
      const play = (event: EngineEvent) =>
        handleEngineEvent(identity.manager.intakeRegistry, { runId: "default", systemId: "SYS-001", personaId: "MOCK-TEST-PERSONA", event });

      expect((await play(step(1, "leaver"))).status).toBe(202);
      expect(await signInThroughTheMock(identity, userPrincipalName, "evo-sim")).toBeUndefined();
      expect((await play(step(2, "joiner"))).status).toBe(202);
      expect(await signInThroughTheMock(identity, userPrincipalName, "evo-sim")).toBeTypeOf("string");
    } finally {
      await identity.close();
    }
  });
});
