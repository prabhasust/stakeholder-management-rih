// F-014 T018 (TS-26; FR-027, NFR-UX-09, NFR-UX-10, SIM-CON-04; F-013 GAP-F013-01): F-013's form-save cases, proved
// there against a test-only door, repeated through F-014's first real write door, updatePerson, on the started system:
// - one key per action: the same key twice changes the record once, and the repeat gets the first reply;
// - in flight: two sends of one action at the same moment change the record at most once;
// - busy: a throttled store gives 429 with Retry-After, and nothing changes;
// - outcome unknown: a slow store gives 503 outcome_unknown, never "saved";
// - network: a store that is down gives 503 unavailable, and nothing changes;
// - conflict: a stale version gives 412 conflict, and the other change stays;
// - field message: a value outside its limit gives 400 naming the field;
// - several calls: one Save that changes two fields is two calls, each with its own key, the second on the version
//   the first returned, and both are saved.
// The busy, outcome-unknown and network cases each start a system of their own: CON-08's circuit breaker opens after
// five failures.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors, sweepProfilePath } from "../support/register-doors";
import {
  creationScopeOf, mayDo, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, proposedFacts, registerWrites, storedPerson,
} from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A creator and a person they just made (so they own it and may change it), with its version. */
async function ownPerson(on: StartedSystem): Promise<{ token: string; id: string; version: string }> {
  for (const user of oneUserPerRoleSet()) {
    const { scope } = creationScopeOf(user);
    const organisation = organisationUserMayOpen(user, scope);
    if (!organisation || !mayDo(user, "create", proposedFacts("person", scope, "general", user))) continue;
    const token = await on.tokenFor(user);
    const created = await registerWrites.createPerson(on, token, newPersonBody(organisation.id, scope, "general"));
    expect(created.status, created.text).toBe(201);
    return { token, id: created.body.id, version: created.body.version };
  }
  throw new Error("No seeded user may create a person.");
}

/** The successful store writes some requests made. */
const savedWrites = (on: StartedSystem, requestIds: readonly string[]) => on.records.requestLog()
  .filter((entry) => requestIds.includes(entry.requestIdentifier) && /^(writeRecord|applyChangeSet):2/.test(entry.outcome));

describe("TS-26 one change per action", () => {
  it("fr_027 one key per action: the same key twice changes the person once, and the repeat gets the first reply", async () => {
    const { token, id, version } = await ownPerson(system);
    const key = randomUUID();
    const first = await registerWrites.updatePerson(system, token, id, { positionTitle: "Saved once" }, { key, version });
    const repeat = await registerWrites.updatePerson(system, token, id, { positionTitle: "Saved once" }, { key, version });
    expect(first.status, first.text).toBe(200);
    expect(repeat.status, repeat.text).toBe(200);
    expect(repeat.body.version).toBe(first.body.version);
    expect(savedWrites(system, [first.requestId, repeat.requestId])).toHaveLength(1);
  });

  it("fr_027 in flight: two sends of one action at the same moment change the person at most once", async () => {
    const { token, id, version } = await ownPerson(system);
    const key = randomUUID();
    const [first, second] = await Promise.all([
      registerWrites.updatePerson(system, token, id, { branch: "Sent twice at once" }, { key, version }),
      registerWrites.updatePerson(system, token, id, { branch: "Sent twice at once" }, { key, version }),
    ]);
    // One is saved; the other is the first's reply or a conflict, never a second change.
    expect([first.status, second.status]).toContain(200);
    for (const reply of [first, second]) expect([200, 412], reply.text).toContain(reply.status);
    expect(savedWrites(system, [first.requestId, second.requestId])).toHaveLength(1);
    expect(storedPerson(system, id)!.branch).toBe("Sent twice at once");
  });

  it("fr_027 conflict: a stale version is 412 conflict and the other change stays", async () => {
    const { token, id, version } = await ownPerson(system);
    const theirs = await registerWrites.updatePerson(system, token, id, { workPhone: "02 6000 0001" }, { version });
    expect(theirs.status, theirs.text).toBe(200);
    const mine = await registerWrites.updatePerson(system, token, id, { workPhone: "02 6000 0002" }, { version });
    expect(mine.status, mine.text).toBe(412);
    expect(mine.body.type).toBe("urn:srih:problem:conflict");
    expect(storedPerson(system, id)!.workPhone).toBe("02 6000 0001");
  });

  it("fr_027 field message: a value outside its limit is 400 naming the field, and nothing changes", async () => {
    const { token, id, version } = await ownPerson(system);
    const before = storedPerson(system, id);
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ positionTitle: "t".repeat(201) }, "positionTitle"],
      [{ workPhone: "call me" }, "workPhone"],
      [{ workEmail: "not an email" }, "workEmail"],
      [{ familyName: "" }, "familyName"],
    ];
    for (const [change, field] of cases) {
      const reply = await registerWrites.updatePerson(system, token, id, change, { version });
      expect(reply.status, `${field}: ${reply.text}`).toBe(400);
      expect(reply.body.field).toBe(field);
    }
    expect(storedPerson(system, id)).toEqual(before);
  });

  it("fr_027 several calls: two fields are two calls, the second on the first's version, and both are saved", async () => {
    const { token, id, version } = await ownPerson(system);
    const first = await registerWrites.updatePerson(system, token, id, { positionTitle: "First field" }, { version });
    expect(first.status, first.text).toBe(200);
    const second = await registerWrites.updatePerson(system, token, id, { branch: "Second field" }, { version: first.body.version });
    expect(second.status, second.text).toBe(200);
    const reread = await registerDoors.getPersonRecord(system, token, id);
    expect(reread.body.details).toMatchObject({ positionTitle: "First field", branch: "Second field" });
  });
});

/** One change on a system of its own with a records-mock fault set. */
async function changeWithFault(fault: "throttled" | "slow" | "down"): Promise<{ reply: DoorReply; unchanged: boolean; tookMs: number }> {
  const own = await startSystem({ write: () => undefined });
  try {
    const { token, id, version } = await ownPerson(own);
    const before = storedPerson(own, id);
    own.records.setFault(fault);
    const started = Date.now();
    const reply = await registerWrites.updatePerson(own, token, id, { positionTitle: "Changed in a fault" }, { version });
    const tookMs = Date.now() - started;
    own.records.setFault("none");
    return { reply, unchanged: JSON.stringify(storedPerson(own, id)) === JSON.stringify(before), tookMs };
  } finally {
    await own.stop();
  }
}

describe("TS-26 the store's faults", () => {
  it("fr_027 busy: a throttled store gives 429 throttled with Retry-After, and nothing changes", async () => {
    const { reply, unchanged } = await changeWithFault("throttled");
    expect(reply.status, reply.text).toBe(429);
    expect(reply.body.type).toBe("urn:srih:problem:throttled");
    expect(Number(reply.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(unchanged).toBe(true);
  }, 120_000);

  it("fr_027 outcome unknown: a slow store gives 503 outcome_unknown after waiting, never a success", async () => {
    const { reply, tookMs } = await changeWithFault("slow");
    expect(reply.status, reply.text).toBe(503);
    expect(reply.body.type).toBe("urn:srih:problem:outcome_unknown");
    expect(tookMs).toBeGreaterThan(8_000);
  }, 180_000);

  it("fr_027 network: a store that is down gives 503 unavailable, and nothing changes", async () => {
    const { reply, unchanged } = await changeWithFault("down");
    expect(reply.status, reply.text).toBe(503);
    expect(reply.body.type).toBe("urn:srih:problem:unavailable");
    expect(unchanged).toBe(true);
  }, 120_000);
});
