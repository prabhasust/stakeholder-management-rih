// T016 (TS-28 read part; FR-028, FR-029, SIM-MCK-05, NFR-INT-11): `getTimeline` under the records mock's five fault modes,
// on the started system, gives F-013's read reply for that mode and never a partial page shown as complete:
// - throttled -> 429 throttled with Retry-After of 1 to 60 seconds;
// - down, and slow (after the connector's attempt limit) -> 503 unavailable;
// - bad data -> 503 unavailable and no entry (ASSUMPTION: the most restrictive reading of "no partial page");
// - duplicate -> 200, each entry once, and the entries equal those with no fault.
// The request id reaches the backend's log, the connector's diagnostic line and the records mock's call log, and no log
// line holds a subject, a summary or a name (observability). CON-08's circuit breaker opens after five failures, so each
// throttled, down and slow case gets a fresh system, as the register's fault tests do.
// T052 runs every other door of the contract under the same five modes, at the end of this file. A fault set for a whole
// call meets the door's first read, so for a write door it shows that nothing is changed or reported as made; a fault on
// the write alone is covered for CON-08's operations in tests/contract/record-store-interactions.test.ts.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { followRef, type Json } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { randomUUID } from "node:crypto";
import { INTERACTION_CONTRACT, interactionDoors, keyPersonTimelines, seededInteraction, timelinePages } from "../support/interaction-doors";
import {
  creators, interactionWrites, newInteractionBody, openedSourceCase, storedInteraction, storedLinksOf, storedVersionOf,
} from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A seeded user and a person they may open whose timeline holds entries. */
function reader() {
  const timeline = keyPersonTimelines().filter((candidate) => candidate.expect === "ok" && candidate.entries.length > 0).sort((a, b) => b.entries.length - a.entries.length)[0];
  return { user: timeline.seededUser, personId: timeline.recordId, entries: timeline.entries };
}

const call = async (on: StartedSystem) => interactionDoors.getTimeline(on, await on.tokenFor(reader().user), { recordType: "person", recordId: reader().personId, pageSize: 100 });

/** One call on a system of its own with a store fault set, so the circuit breaker of one case never answers another. */
async function oneCallWithFault(fault: "throttled" | "down" | "slow"): Promise<DoorReply> {
  const own = await startSystem({ write: () => undefined });
  try {
    const token = await own.tokenFor(reader().user);
    expect(token.length).toBeGreaterThan(0);
    own.records.setFault(fault);
    return await call(own);
  } finally {
    await own.stop();
  }
}

const problemTypes = () => ((followRef(INTERACTION_CONTRACT, "#/components/schemas/Problem").node as Json).properties as Json).type as { enum: string[] };

/** A problem of the given type with the request id, and no page, entry or internal detail. */
function expectProblem(reply: DoorReply, status: number, type: string, label: string): void {
  expect(reply.status, label).toBe(status);
  expect(String(reply.headers["content-type"]), label).toContain("application/problem+json");
  expect(reply.body.type, label).toBe(`urn:srih:problem:${type}`);
  expect(problemTypes().enum, label).toContain(reply.body.type);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  expect(reply.text, label).not.toMatch(/at \w+ \(|https?:\/\/|srih_|stack|retryable|category/);
  for (const partial of ["entries", "nextCursor", "pageSize", "rollUpComplete"]) expect(reply.body[partial], `${label} ${partial}`).toBeUndefined();
}

describe("TS-28 getTimeline in the duplicate and bad-data modes", () => {
  it("sim_mck_05 in duplicate mode the timeline has each entry once, and the same entries as with no fault", async () => {
    const token = await system.tokenFor(reader().user);
    const subject = { recordType: "person" as const, recordId: reader().personId };
    const normal = (await timelinePages(system, token, subject, 100)).flat().map((entry) => entry.id);
    system.records.setFault("duplicate");
    try {
      const duplicated = (await timelinePages(system, token, subject, 100)).flat().map((entry) => entry.id);
      expect(new Set(duplicated).size).toBe(duplicated.length);
      expect(duplicated).toEqual(normal);
    } finally {
      system.records.setFault("none");
    }
  }, 120_000);

  it("sim_mck_05 in bad-data mode getTimeline gives 503 unavailable and no partial page", async () => {
    system.records.setFault("bad_data");
    try {
      expectProblem(await call(system), 503, "unavailable", "bad data");
    } finally {
      system.records.setFault("none");
    }
  }, 120_000);

  it("sim_mck_05 after a fault is cleared the same call gives the entries again", async () => {
    system.records.setFault("bad_data");
    system.records.setFault("none");
    const reply = await call(system);
    expect(reply.status).toBe(200);
    expect((reply.body.entries as unknown[]).length).toBeGreaterThan(0);
  }, 60_000);
});

describe("TS-28 getTimeline with the store throttled, down and slow", () => {
  it("fr_028 a throttled store gives 429 throttled with Retry-After", async () => {
    const reply = await oneCallWithFault("throttled");
    expectProblem(reply, 429, "throttled", "throttled");
    const retryAfter = Number(reply.headers["retry-after"]);
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(60);
  }, 120_000);

  it("fr_028 a store that is down gives 503 unavailable", async () => {
    expectProblem(await oneCallWithFault("down"), 503, "unavailable", "down");
  }, 120_000);

  it("fr_028 a slow store gives 503 unavailable, after waiting", async () => {
    const started = Date.now();
    expectProblem(await oneCallWithFault("slow"), 503, "unavailable", "slow");
    expect(Date.now() - started).toBeGreaterThan(8_000);
  }, 120_000);
});

describe("TS-28 observability of getTimeline", () => {
  it("fr_033 the request id reaches the backend log, the connector's line and the records mock's call log, and no line holds a subject, summary or name", async () => {
    const lines: string[] = [];
    const original = process.stdout.write.bind(process.stdout);
    const spy = vi.spyOn(process.stdout, "write").mockImplementation(((chunk: string | Uint8Array, ...rest: unknown[]) => {
      lines.push(...String(chunk).split("\n").filter((line) => line !== ""));
      return original(chunk as never, ...(rest as []));
    }) as typeof process.stdout.write);
    let reply: DoorReply;
    try {
      reply = await call(system);
    } finally {
      spy.mockRestore();
    }
    expect(reply.status).toBe(200);
    expect(reply.headers["x-request-id"]).toBe(reply.requestId);
    expect(lines.filter((line) => line.includes(reply.requestId) && line.includes("sign_in.succeeded"))).toHaveLength(1);
    expect(lines.filter((line) => line.includes(reply.requestId) && line.includes("record-store-connector")).length).toBeGreaterThan(0);
    expect(system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length).toBeGreaterThan(0);

    const everything = `${lines.join("\n")}\n${JSON.stringify(system.records.requestLog())}`.toLowerCase();
    const shown = reply.body.entries as Array<{ id: string; subject: string; summary: string | null; people: Array<{ displayName: string }> }>;
    expect(shown.length).toBeGreaterThan(0);
    for (const entry of shown) {
      expect(everything).not.toContain(seededInteraction(entry.id).subject.toLowerCase());
      if (entry.summary) expect(everything).not.toContain(entry.summary.toLowerCase());
      for (const person of entry.people) expect(everything).not.toContain(person.displayName.toLowerCase());
    }
  }, 60_000);
});

// ----- T021: the write part of TS-28 (FR-028, FR-029, SIM-MCK-05) -----

describe("TS-28 createInteraction under the store's fault modes", () => {
  /** One create on a system of its own with a fault set; the reply and what the store holds afterwards. */
  async function createWithFault(fault: "throttled" | "down" | "slow" | "bad_data") {
    const own = await startSystem({ write: () => undefined });
    try {
      const user = creators()[0];
      const token = await own.tokenFor(user);
      const body = newInteractionBody(user);
      // The first call settles the user's access settings with no fault, so the fault meets the write itself.
      await interactionWrites.get(own, token, randomUUID());
      own.records.setFault(fault);
      const reply = await interactionWrites.create(own, token, body);
      own.records.setFault("none");
      const stored = own.records.readRows("srih_interactions").filter((row) => row.srih_subject === body.subject);
      const links = stored.length === 0 ? [] : storedLinksOf(own, String(stored[0].srih_interactionid));
      return { reply, stored, links };
    } finally {
      await own.stop();
    }
  }

  it.each([["throttled", 429, "throttled"], ["down", 503, "unavailable"], ["bad_data", 503, "unavailable"]] as const)(
    "sim_mck_05 in %s mode the create is %i %s and nothing is written", async (fault, status, type) => {
      const { reply, stored, links } = await createWithFault(fault);
      expect(reply.status, reply.text).toBe(status);
      expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
      expect(reply.body.id, "not reported as made").toBeUndefined();
      expect([stored.length, links.length]).toEqual([0, 0]);
    }, 120_000,
  );

  it("sim_mck_05 in slow mode the create is told as could not confirm, never as made, and the interaction and its links are all there or all absent", async () => {
    const { reply, stored, links } = await createWithFault("slow");
    expect(reply.status, reply.text).toBe(503);
    expect(["urn:srih:problem:outcome_unknown", "urn:srih:problem:unavailable"]).toContain(String(reply.body.type));
    expect(reply.body.id).toBeUndefined();
    expect(stored.length === 0 ? links.length === 0 : links.length === 2, "all or none").toBe(true);
  }, 180_000);

  it("sim_mck_05 in duplicate mode one create stores one interaction with each link once", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const body = newInteractionBody(user);
    system.records.setFault("duplicate");
    try {
      const reply = await interactionWrites.create(system, token, body);
      expect(reply.status, reply.text).toBe(201);
    } finally {
      system.records.setFault("none");
    }
    const stored = system.records.readRows("srih_interactions").filter((row) => row.srih_subject === body.subject);
    expect(stored).toHaveLength(1);
    expect(storedLinksOf(system, String(stored[0].srih_interactionid))).toHaveLength(2);
  }, 60_000);
});

// ----- T052: the five fault modes for every other F-016 door (TS-28, SC-012) -----

/**
 * A door ready to be called, with whatever it needs already made. For a write door, `stored` reads the record it
 * changes and `made` is what that record holds once the change is made.
 */
interface Prepared {
  call(): Promise<DoorReply>;
  stored?(): unknown;
  made?: Record<string, unknown>;
}
interface Door {
  name: string;
  prepare(on: StartedSystem): Promise<Prepared>;
}

const holderOfSoftDelete = () => seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.includes("network"))!.hubUserId;
const networkCreator = () => creators().find((candidate) => seededUsers().find((user) => user.hubUserId === candidate)!.scopes.includes("network"))!;

/** A new interaction by a creator: a draft, or confirmed, or confirmed and then soft deleted. */
async function newRecord(on: StartedSystem, state: "draft" | "confirmed" | "removed"): Promise<{ id: string; owner: string }> {
  const owner = networkCreator();
  const ownerToken = await on.tokenFor(owner);
  const made = await interactionWrites.create(on, ownerToken, newInteractionBody(owner));
  expect(made.status, made.text).toBe(201);
  const id = String(made.body.id);
  if (state === "draft") return { id, owner };
  expect((await interactionWrites.confirm(on, ownerToken, id, { version: String(made.body.version) })).status).toBe(200);
  if (state === "confirmed") return { id, owner };
  const removed = await interactionWrites.remove(on, await on.tokenFor(holderOfSoftDelete()), id, { removal: "soft-deleted" }, { version: storedVersionOf(on, id) });
  expect(removed.status, removed.text).toBe(200);
  return { id, owner };
}

const whatIsStored = (on: StartedSystem, id: string) => () => storedInteraction(on, id);

/** A read as the reader of the fullest person timeline. */
const read = (name: string, call: (on: StartedSystem, token: string) => Promise<DoorReply>): Door => ({
  name,
  async prepare(on) {
    const token = await on.tokenFor(reader().user);
    return { call: () => call(on, token) };
  },
});

const READ_DOORS: Door[] = [
  read("getTimelineFilterChoices", (on, token) => interactionDoors.getFilterChoices(on, token, { recordType: "person", recordId: reader().personId })),
  read("getInteraction", (on, token) => interactionWrites.get(on, token, reader().entries[0].id)),
  read("listInteractionTypes", (on, token) => callBackend(on, token, "GET", "/api/v1/interactions/types", {})),
  read("listSourceDocuments", (on, token) => callBackend(on, token, "GET", "/api/v1/interactions/source-documents", {})),
  {
    name: "getInteractionSource",
    async prepare(on) {
      const { seededUser, interaction } = openedSourceCase("email");
      const token = await on.tokenFor(seededUser);
      return { call: () => callBackend(on, token, "GET", `/api/v1/interactions/${interaction}/source`, {}) };
    },
  },
  {
    name: "listRemovedInteractions",
    async prepare(on) {
      await newRecord(on, "removed");
      const token = await on.tokenFor(holderOfSoftDelete());
      return { call: () => interactionWrites.listRemoved(on, token, "removal=soft-deleted&pageSize=50") };
    },
  },
];

const WRITE_DOORS: Door[] = [
  {
    name: "updateInteraction",
    async prepare(on) {
      const { id, owner } = await newRecord(on, "draft");
      const [token, version] = [await on.tokenFor(owner), storedVersionOf(on, id)];
      return { call: () => interactionWrites.update(on, token, id, { subject: "Changed under a fault" }, { version }), stored: whatIsStored(on, id), made: { subject: "Changed under a fault" } };
    },
  },
  {
    name: "confirmInteraction",
    async prepare(on) {
      const { id, owner } = await newRecord(on, "draft");
      const [token, version] = [await on.tokenFor(owner), storedVersionOf(on, id)];
      return { call: () => interactionWrites.confirm(on, token, id, { version }), stored: whatIsStored(on, id), made: { status: "confirmed" } };
    },
  },
  {
    name: "removeInteraction",
    async prepare(on) {
      const { id } = await newRecord(on, "confirmed");
      const [token, version] = [await on.tokenFor(holderOfSoftDelete()), storedVersionOf(on, id)];
      return { call: () => interactionWrites.remove(on, token, id, { removal: "soft-deleted" }, { version }), stored: whatIsStored(on, id), made: { removal: "soft-deleted", state: "archived" } };
    },
  },
  {
    name: "restoreInteraction",
    async prepare(on) {
      const { id } = await newRecord(on, "removed");
      const [token, version] = [await on.tokenFor(holderOfSoftDelete()), storedVersionOf(on, id)];
      return { call: () => interactionWrites.restore(on, token, id, { version }), stored: whatIsStored(on, id), made: { state: "active" } };
    },
  },
];

/** Never succeeds, whatever the store does, so it has expectations of its own. */
const HARD_DELETE: Door = {
  name: "refuseHardDelete",
  async prepare(on) {
    const { id, owner } = await newRecord(on, "confirmed");
    const token = await on.tokenFor(owner);
    return { call: () => interactionWrites.hardDelete(on, token, id), stored: whatIsStored(on, id) };
  },
};

const FAILING = [["throttled", 429, "throttled"], ["down", 503, "unavailable"], ["slow", 503, "unavailable"], ["bad_data", 503, "unavailable"]] as const;

/** One call under a fault, on a system of its own so an open circuit breaker never stands in for the fault. */
async function underFault(door: Door, fault: "throttled" | "down" | "slow" | "bad_data") {
  const own = await startSystem({ write: () => undefined });
  try {
    const prepared = await door.prepare(own);
    const before = prepared.stored?.();
    own.records.setFault(fault);
    const reply = await prepared.call();
    own.records.setFault("none");
    return { reply, before, after: prepared.stored?.() };
  } finally {
    await own.stop();
  }
}

/** One call with the store repeating rows, on the shared system. */
async function underDuplicate(door: Door) {
  const prepared = await door.prepare(system);
  const before = prepared.stored?.();
  system.records.setFault("duplicate");
  try {
    const reply = await prepared.call();
    return { prepared, reply, before, after: prepared.stored?.() };
  } finally {
    system.records.setFault("none");
  }
}

/** The reply is a problem and nothing else: no page, list or id a screen could take for an answer. */
const expectOnlyAProblem = (reply: DoorReply) =>
  expect(Object.keys(reply.body).filter((key) => !["type", "title", "status", "detail", "requestId"].includes(key))).toEqual([]);

describe.each(READ_DOORS)("TS-28 $name under the store's fault modes", (door) => {
  it.each(FAILING)("sim_mck_05 in %s mode answers %i %s and no partial answer", async (fault, status, type) => {
    const { reply } = await underFault(door, fault);
    expect(reply.status, reply.text).toBe(status);
    expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
    expectOnlyAProblem(reply);
  }, 180_000);
});

describe.each(WRITE_DOORS)("TS-28 $name under the store's fault modes", (door) => {
  it.each(FAILING.filter(([fault]) => fault !== "slow"))("sim_mck_05 in %s mode answers %i %s and nothing is changed", async (fault, status, type) => {
    const { reply, before, after } = await underFault(door, fault);
    expect(reply.status, reply.text).toBe(status);
    expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
    expectOnlyAProblem(reply);
    expect(after).toEqual(before);
  }, 180_000);

  // A timed-out store may or may not have taken a write, so the door may say it could not confirm; never that it did.
  it("sim_mck_05 in slow mode answers 503, never as made", async () => {
    const { reply, before, after } = await underFault(door, "slow");
    expect(reply.status, reply.text).toBe(503);
    expect(["urn:srih:problem:outcome_unknown", "urn:srih:problem:unavailable"]).toContain(String(reply.body.type));
    expectOnlyAProblem(reply);
    // The fault is on every call, so the door stops at its first read and the record is as it was.
    expect(after).toEqual(before);
  }, 180_000);
});

describe.each(READ_DOORS)("TS-28 $name with repeated rows", (door) => {
  it("sim_mck_05 in duplicate mode answers what it answers with no fault", async () => {
    const { prepared, reply } = await underDuplicate(door);
    const normal = await prepared.call();
    expect(normal.status, normal.text).toBe(200);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toEqual(normal.body);
  }, 60_000);
});

describe.each(WRITE_DOORS)("TS-28 $name with repeated rows", (door) => {
  it("sim_mck_05 in duplicate mode the change is made", async () => {
    const { prepared, reply, before, after } = await underDuplicate(door);
    expect(reply.status, reply.text).toBe(200);
    expect(after).not.toEqual(before);
    expect(after).toMatchObject(prepared.made!);
  }, 60_000);
});

describe("TS-28 refuseHardDelete under the store's fault modes (BRU-10)", () => {
  it.each([...FAILING.map(([fault]) => fault), "duplicate" as const])("sim_mck_05 in %s mode nothing is deleted and no success is given", async (fault) => {
    const { reply, before, after } = fault === "duplicate" ? await underDuplicate(HARD_DELETE) : await underFault(HARD_DELETE, fault);
    expect([403, 429, 503], reply.text).toContain(reply.status);
    expect(after).toBeDefined();
    expect(after).toEqual(before);
  }, 180_000);
});
