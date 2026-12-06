// T016 (TS-28 read part; FR-028, FR-029, SIM-MCK-05, NFR-INT-11): `getTimeline` under the records mock's five fault modes,
// on the started system, gives F-013's read reply for that mode and never a partial page shown as complete:
// - throttled -> 429 throttled with Retry-After of 1 to 60 seconds;
// - down, and slow (after the connector's attempt limit) -> 503 unavailable;
// - bad data -> 503 unavailable and no entry (ASSUMPTION: the most restrictive reading of "no partial page");
// - duplicate -> 200, each entry once, and the entries equal those with no fault.
// The request id reaches the backend's log, the connector's diagnostic line and the records mock's call log, and no log
// line holds a subject, a summary or a name (observability). CON-08's circuit breaker opens after five failures, so each
// throttled, down and slow case gets a fresh system, as the register's fault tests do.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { followRef, type Json } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { INTERACTION_CONTRACT, interactionDoors, keyPersonTimelines, seededInteraction, timelinePages } from "../support/interaction-doors";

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
