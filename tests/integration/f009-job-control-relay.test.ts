// T032 (FR-001, FR-002, FR-003, FR-005, FR-006; TS-F009-JOB-01 to JOB-03, P-06): F-012's job-control operations go
// through the backend, which decides on the CONFIRMED groups before anything reaches the background service. The
// background service is F-012's real one behind a recording proxy (tests/support/f009-relay-world.ts); the users are
// the pack's (tests/support/f009-change-world.ts).
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { holdOneItemAside, JOB_ID } from "../support/background-helpers";
import { changesOfKind, type ChangeRecord } from "../support/f009-change-world";
import { actionsOn, DISCARD_REASON_TEXT, READS, relay, startRelayWorld, type RelayWorld, type SentRelay } from "../support/f009-relay-world";

const LEAVER_REMOVED = changesOfKind("leaver_removed")[0];
const LEAVER_DISABLED = changesOfKind("leaver_disabled")[0];
/** The engager group of the fixture profile: keeps a hub role after the administrator group goes. */
const ENGAGER_GROUP = "0e5a1000-0000-5000-8000-a954ece7383c";
/**
 * TEST-BUILT, not from the pack: the pack has no mover who loses the administrator role group, so JOB-03 takes the
 * pack's `leaver_removed` administrator and gives them the engager group too. Removing the administrator group then
 * leaves a signed-in engager.
 */
const ADMIN_MOVER: ChangeRecord = {
  ...LEAVER_REMOVED, changeId: "CHG-TEST-JOB-03", changeKind: "mover",
  before: { accountEnabled: true, groupIds: [...LEAVER_REMOVED.before.groupIds, ENGAGER_GROUP] },
};

let running: RelayWorld | undefined;
afterEach(async () => { await running?.close(); running = undefined; });

async function start(changes: ChangeRecord[], options: Parameters<typeof startRelayWorld>[1] = {}): Promise<RelayWorld> {
  running = await startRelayWorld(changes, options);
  return running;
}

const manualTriggers = (started: RelayWorld) => started.background.audit.records.filter((record) => record.action === "job.manual-trigger.used");

describe("TS-F009-JOB-01 FR-002 a hub administrator removed from every hub group", () => {
  it("TS-F009-JOB-01 FR-002 after the next read the old token gets 403 on every action, and nothing reaches the background service", async () => {
    const started = await start([LEAVER_REMOVED]);
    const held = await holdOneItemAside(started.background);
    const oldToken = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
    // Before the change the administrator reaches the background service.
    expect((await relay(started, "GET", "/jobs", oldToken)).reply.status).toBe(200);

    started.world.at(5);
    await started.world.playThenRead(LEAVER_REMOVED);
    const arrivalsBefore = started.arrivals.length;
    const triggersBefore = manualTriggers(started).length;
    for (const action of actionsOn(held.itemRef)) {
      const { reply } = await relay(started, action.method, action.path, oldToken, { body: action.body });
      expect(reply.status, action.name).toBe(403);
      expect(reply.json().type, action.name).toBe("urn:srih:problem:not_allowed");
    }
    expect(started.arrivals.length).toBe(arrivalsBefore);
    expect(manualTriggers(started).length).toBe(triggersBefore);
    const stillHeld = (await started.background.service.items.listForJob(JOB_ID)).find((item) => item.itemRef === held.itemRef);
    expect(stillHeld?.state).toBe("held-aside");
  });

  it("TS-F009-JOB-01 FR-010 with the pick-up stopped past the hour every action is 503 identity_unavailable, nothing forwarded", async () => {
    const started = await start([LEAVER_REMOVED]);
    const token = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
    started.world.pickup.stop();
    started.world.at(60);
    for (const action of actionsOn("item-1")) {
      const { reply } = await relay(started, action.method, action.path, token, { body: action.body });
      expect(reply.status, action.name).toBe(503);
      expect(reply.json().type).toBe("urn:srih:problem:identity_unavailable");
    }
    expect(started.arrivals).toEqual([]);
  });
});

describe("TS-F009-JOB-02 FR-003 a leaver whose account is disabled", () => {
  it("TS-F009-JOB-02 FR-003 each action is 401, and nothing is forwarded", async () => {
    const started = await start([LEAVER_DISABLED]);
    const token = started.world.tokenFor(LEAVER_DISABLED.directoryObjectId);
    started.world.at(5);
    await started.world.playThenRead(LEAVER_DISABLED);
    for (const action of actionsOn("item-1")) {
      const { reply } = await relay(started, action.method, action.path, token, { body: action.body });
      expect(reply.status, action.name).toBe(401);
      expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
    }
    expect(started.arrivals).toEqual([]);
    expect(started.identities).toEqual([]);
  });
});

describe("TS-F009-JOB-03 FR-006 the decision is on the confirmed groups", () => {
  it("TS-F009-JOB-03 FR-006 a mover who loses the administrator group: actions and reads 403, nothing forwarded, still signed in", async () => {
    const started = await start([ADMIN_MOVER]);
    const held = await holdOneItemAside(started.background);
    const token = started.world.tokenFor(ADMIN_MOVER.directoryObjectId);
    started.world.at(5);
    await started.world.playThenRead(ADMIN_MOVER);
    expect((await started.world.ask("/api/me", token)).reply.status).toBe(200);

    const arrivalsBefore = started.arrivals.length;
    for (const action of actionsOn(held.itemRef)) {
      expect((await relay(started, action.method, action.path, token, { body: action.body })).reply.status, action.name).toBe(403);
    }
    for (const read of READS) expect((await relay(started, "GET", read, token)).reply.status, read).toBe(403);
    expect(started.arrivals.length).toBe(arrivalsBefore);
    expect(started.identities).toEqual([]);
  });

  it("TS-F009-JOB-03 FR-001 a confirmed administrator: each operation reaches the background service once, with the same Idempotency-Key and tokenFor's identity, and F-012's reply comes back unchanged", async () => {
    const started = await start([LEAVER_REMOVED]);
    const held = await holdOneItemAside(started.background);
    const token = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
    const pickupGroups = started.world.backend.profile.directoryPickup!.groupIds;
    const expectedGroups = LEAVER_REMOVED.before.groupIds.filter((groupId) => pickupGroups.includes(groupId));

    const operations = [...actionsOn(held.itemRef), ...READS.map((path) => ({ name: path, method: "GET" as const, path, body: undefined as unknown }))];
    for (const operation of operations) {
      const arrivalsBefore = started.arrivals.length;
      const identitiesBefore = started.identities.length;
      const sent = await relay(started, operation.method, operation.path, token, { body: operation.body });
      await started.background.service.idle();
      const arrived = started.arrivals.slice(arrivalsBefore);
      expect(arrived, operation.name).toHaveLength(1);
      const [arrival] = arrived;
      // The item ref is sent with `:` as `%3A`; the backend checks the decoded value and forwards it as checked.
      expect(arrival.path).toBe(`/v1${decodeURIComponent(operation.path)}`);
      // The identity forwarded is tokenFor's, never the backend's own bearer.
      const identity = started.identities.slice(identitiesBefore);
      expect(identity).toHaveLength(1);
      expect(arrival.headers.authorization).toBe(`Bearer ${identity[0].token}`);
      expect(arrival.headers.authorization).not.toContain(token);
      expect([...identity[0].caller.confirmedGroups].sort()).toEqual([...expectedGroups].sort());
      if (operation.method === "POST") expect(arrival.headers["idempotency-key"]).toBe(sent.idempotencyKey);
      expect(sent.reply.status, operation.name).toBe(arrival.status);
      expect(sent.reply.text).toBe(arrival.body);
    }
    expect(manualTriggers(started).length).toBeGreaterThan(0);
  });

  it("TS-F009-JOB-03 FR-001 F-012's 429 and its Retry-After come back unchanged", async () => {
    const started = await start([LEAVER_REMOVED], { rateLimitPerMinute: 1 });
    const token = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
    let throttled: SentRelay | undefined;
    for (let attempt = 0; attempt < 4 && throttled === undefined; attempt += 1) {
      const sent = await relay(started, "GET", "/jobs", token);
      if (sent.reply.status === 429) throttled = sent;
    }
    expect(throttled).toBeDefined();
    const arrival = started.arrivals.at(-1)!;
    expect(arrival.status).toBe(429);
    expect(arrival.retryAfter).toBeDefined();
    expect(throttled!.reply.headers["retry-after"]).toBe(arrival.retryAfter);
    expect(throttled!.reply.text).toBe(arrival.body);
  });

  it("TS-F009-JOB-03 a profile without jobControl: every relay route is 404 and nothing is forwarded", async () => {
    const started = await start([LEAVER_REMOVED], { withoutJobControl: true });
    const token = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
    for (const action of actionsOn("item-1")) {
      expect((await relay(started, action.method, action.path, token, { body: action.body })).reply.status, action.name).toBe(404);
    }
    for (const read of [...READS, `/runs/${randomUUID()}`, "/held-aside-items/item-1/content"]) {
      expect((await relay(started, "GET", read, token)).reply.status, read).toBe(404);
    }
    expect(started.arrivals).toEqual([]);
  });
});

describe("P-06 relay log lines hold no body text, object id or token", () => {
  it("P-06 the relay's log lines name the operation, the status and the request id only", async () => {
    const started = await start([LEAVER_REMOVED]);
    const held = await holdOneItemAside(started.background);
    const token = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
    for (const action of actionsOn(held.itemRef)) await relay(started, action.method, action.path, token, { body: action.body });
    expect(started.relayLog.length).toBeGreaterThanOrEqual(3);
    const logged = JSON.stringify(started.relayLog);
    expect(logged).not.toContain(DISCARD_REASON_TEXT);
    expect(logged).not.toContain(LEAVER_REMOVED.directoryObjectId);
    expect(logged).not.toContain("MOCK-TOKEN-");
    expect(logged).not.toContain("fake.");
    for (const line of started.relayLog) expect(Object.keys(line).sort()).toEqual(["event", "operationId", "requestId", "status"]);
  });
});
