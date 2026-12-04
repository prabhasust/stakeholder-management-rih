// T017 (TS-23, TS-20 door part, CF-14; FR-020, FR-030, FR-034, SIM-MCK-05): each read door's problem replies on the
// started system. Each failure gives the declared problem type, a plain title, the requestId and no internal detail;
// a refused record and a missing one give the same body but for requestId; the records mock's bad-data mode gives
// 503 unavailable and no record, and its duplicate mode returns each record once.
//
// Order matters here: the identity case must run before the backend has read the identity service's keys, and the
// store faults that count against CON-08's circuit breaker (throttled, down, slow) run last.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { followRef, type Json } from "../helpers/openapi-refs";
import { frameworkKey } from "../helpers/framework-key";
import {
  callBackend, listDoor, recordDoor, RECORDS_CONTRACT, searchDoor, type DoorReply, type RecordView,
} from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const issues = () => frameworkKey().lists.find((list) => list.table === "issue")!;
const reader = () => [...issues().users].sort((a, b) => b.visible.length - a.visible.length)[0];

type DoorName = "listRecords" | "getRecord" | "searchRecords";
const DOOR_NAMES: readonly DoorName[] = ["listRecords", "getRecord", "searchRecords"];

/** One door, called once as the given token on the given started system. */
function callDoor(door: DoorName, token: string, on: StartedSystem = system): Promise<DoorReply> {
  if (door === "listRecords") return listDoor(on, token, "issue", { fields: ["title"] });
  if (door === "getRecord") return recordDoor(on, token, "issue", reader().visible[0].id, ["title"]);
  return searchDoor(on, token, "issue", { keyword: "bulk issue", fields: ["title"] });
}

/** The three doors, each called once as the given token. */
async function everyDoor(token: string): Promise<Array<{ door: string; reply: DoorReply }>> {
  const replies: Array<{ door: string; reply: DoorReply }> = [];
  for (const door of DOOR_NAMES) replies.push({ door, reply: await callDoor(door, token) });
  return replies;
}

/**
 * One door on a system of its own with a store fault set. CON-08's circuit breaker opens after five failures and
 * would then answer every later call itself, so each fault and door pair gets a fresh start (about two seconds).
 */
async function oneDoorWithFault(door: DoorName, fault: "throttled" | "down" | "slow"): Promise<DoorReply> {
  const own = await startSystem({ write: () => undefined });
  try {
    const token = await own.tokenFor(reader().user);
    own.records.setFault(fault);
    return await callDoor(door, token, own);
  } finally {
    await own.stop();
  }
}

const problemTypes = () => ((followRef(RECORDS_CONTRACT, "#/components/schemas/Problem").node as Json).properties as Json).type as { enum: string[] };

/** The reply is a problem of the given type with a plain title, the request id and no internal detail. */
function expectProblem(reply: DoorReply, status: number, type: string, label: string): void {
  expect(reply.status, label).toBe(status);
  expect(String(reply.headers["content-type"]), label).toContain("application/problem+json");
  expect(reply.body.type, label).toBe(`urn:srih:problem:${type}`);
  expect(problemTypes().enum, label).toContain(reply.body.type);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  expect(reply.headers["x-request-id"], label).toBe(reply.requestId);
  expect(reply.body.title, label).toMatch(/^[A-Z][^{}<>]*\.$/);
  expect(Object.keys(reply.body).sort(), label).toEqual(expect.arrayContaining(["detail", "requestId", "status", "title", "type"]));
  // No internal detail: no stack, no store address, no connector category name, no record value.
  expect(reply.text, label).not.toMatch(/at \w+ \(|https?:\/\/|srih_|stack|retryable|category/);
  expect(reply.body.records, label).toBeUndefined();
}

describe("TS-23 identity service down", () => {
  it("fr_034 each read door gives 503 identity_unavailable, valid against the contract", async () => {
    // A token is made first; then the identity service goes down before the backend has read its keys.
    const token = await system.tokenFor(reader().user);
    system.setMockFault("default", "down");
    try {
      for (const { door, reply } of await everyDoor(token)) expectProblem(reply, 503, "identity_unavailable", door);
    } finally {
      system.setMockFault("default", "none");
    }
  });
});

describe("TS-20, TS-23 refusal and missing record", () => {
  it("fr_020 a refused record and a missing record give the same body except requestId", async () => {
    const entry = issues().users.find((candidate) => candidate.mayNotOpen.length > 0)!;
    const token = await system.tokenFor(entry.user);
    const refused = await recordDoor(system, token, "issue", entry.mayNotOpen[0], ["title"]);
    const missing = await recordDoor(system, token, "issue", crypto.randomUUID(), ["title"]);
    expectProblem(refused, 404, "not_found", "refused");
    expectProblem(missing, 404, "not_found", "missing");
    const { requestId: _refused, ...refusedBody } = refused.body;
    const { requestId: _missing, ...missingBody } = missing.body;
    expect(refusedBody).toEqual(missingBody);
  });

  it("fr_030 no token is 401 not_signed_in on every door", async () => {
    const entry = reader();
    const replies = [
      await callBackend(system, undefined, "GET", "/api/v1/records/issue?fields=title"),
      await callBackend(system, undefined, "GET", `/api/v1/records/issue/${entry.visible[0].id}?fields=title`),
      await callBackend(system, undefined, "POST", "/api/v1/records/issue/search", { body: { keyword: "bulk", fields: ["title"] } }),
    ];
    for (const reply of replies) expectProblem(reply, 401, "not_signed_in", "no token");
  });
});

describe("CF-14 the records mock's duplicate and bad-data modes", () => {
  it("sim_mck_05 in duplicate mode each door returns each record once", async () => {
    const token = await system.tokenFor(reader().user);
    system.records.setFault("duplicate");
    try {
      for (const { door, reply } of await everyDoor(token)) {
        expect(reply.status, door).toBe(200);
        const ids = door === "getRecord" ? [reply.body.id] : (reply.body.records as RecordView[]).map((record) => record.id);
        expect(new Set(ids).size, door).toBe(ids.length);
      }
    } finally {
      system.records.setFault("none");
    }
  });

  it("sim_mck_05 in bad-data mode getRecord and searchRecords give 503 unavailable and no record", async () => {
    const token = await system.tokenFor(reader().user);
    system.records.setFault("bad_data");
    try {
      const replies = await everyDoor(token);
      for (const { door, reply } of replies.filter((candidate) => candidate.door !== "listRecords")) {
        expectProblem(reply, 503, "unavailable", door);
      }
    } finally {
      system.records.setFault("none");
    }
  });
});

describe("TS-23 store throttled, down and slow", () => {
  it.each(DOOR_NAMES)("fr_034 a throttled store gives 429 throttled with Retry-After on %s", async (door) => {
    const reply = await oneDoorWithFault(door, "throttled");
    expectProblem(reply, 429, "throttled", door);
    const retryAfter = Number(reply.headers["retry-after"]);
    expect(retryAfter, door).toBeGreaterThanOrEqual(1);
    expect(retryAfter, door).toBeLessThanOrEqual(60);
  }, 120_000);

  it.each(DOOR_NAMES)("fr_034 a store that is down gives 503 unavailable on %s", async (door) => {
    expectProblem(await oneDoorWithFault(door, "down"), 503, "unavailable", door);
  }, 120_000);

  it.each(DOOR_NAMES)("fr_034 a slow store (10 s an attempt) gives 503 unavailable on %s, after waiting", async (door) => {
    const started = Date.now();
    const reply = await oneDoorWithFault(door, "slow");
    expectProblem(reply, 503, "unavailable", door);
    // The connector waited for the store (its 8-second attempt limit) before giving up: this is not a breaker reply.
    expect(Date.now() - started, door).toBeGreaterThan(8_000);
  }, 120_000);
});
