// F-026 T019 (TS-15; FR-016, FR-017, NFR-UX-10, SIM-MCK-05, IT-121): each of the three doors under each of the records
// mock's five fault modes gives the reply the answer key's `connectorTests` name: 503 `unavailable` for down, slow and bad
// data; 429 `throttled` with Retry-After for throttled; 200 with no item twice, and the same body as a well store, for
// duplicate. Never a partial reply. The connector's circuit breaker opens after five failures, so each throttled, down
// and slow case has its own system. Fully green at T048.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountabilityKey, accountabilityLayout, callDoor, testerId, type AccountabilityDoor } from "../support/accountability-doors";

type ConnectorTest = ReturnType<typeof accountabilityKey>["connectorTests"][number];

const testsOf = (faults: readonly string[]): Array<[string, string, ConnectorTest]> => {
  const found = accountabilityKey().connectorTests.filter((test) => faults.includes(test.fault));
  if (found.length === 0) throw new Error(`The answer key has no connector test for ${faults.join(", ")}.`);
  return found.map((test) => [test.door, test.fault, test]);
};

/** A problem reply of the type, holding no part of an item. */
function expectProblem(reply: DoorReply, test: ConnectorTest): void {
  const label = `${test.door} ${test.fault}`;
  expect(reply.status, `${label}: ${reply.text}`).toBe(test.expectedStatus);
  expect(reply.body.type, label).toBe(`urn:srih:problem:${test.expectedProblem}`);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  for (const part of ["rows", "columns", "owners", "total"]) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
  for (const laid of accountabilityLayout().cases) expect(reply.text, label).not.toContain(laid.title);
  if (test.fault === "throttled") {
    const seconds = Number(reply.headers["retry-after"]);
    expect(seconds, label).toBeGreaterThanOrEqual(1);
    expect(seconds, label).toBeLessThanOrEqual(60);
  }
}

async function underOutage(test: ConnectorTest): Promise<DoorReply> {
  const own = await startSystem({ write: () => undefined });
  try {
    const token = await own.tokenFor(testerId("engagerGeneral"));
    own.records.setFault(test.fault as "down" | "slow" | "throttled");
    return await callDoor(own, token, test.door as AccountabilityDoor);
  } finally {
    await own.stop();
  }
}

describe("TS-15 the three doors with the store throttled, down or slow (own system each)", () => {
  it.each(testsOf(["throttled", "down", "slow"]))("fr_016 %s under %s gives the key's reply", async (_door, _fault, test) => {
    const started = Date.now();
    expectProblem(await underOutage(test), test);
    if (test.fault === "slow") expect(Date.now() - started).toBeGreaterThan(8_000);
  }, 180_000);
});

describe("TS-15 the three doors in the bad-data and duplicate modes", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it.each(testsOf(["bad_data"]))("sim_mck_05 %s under %s gives the key's reply and no partial reply", async (_door, _fault, test) => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    system.records.setFault("bad_data");
    try {
      expectProblem(await callDoor(system, token, test.door as AccountabilityDoor), test);
    } finally {
      system.records.setFault("none");
    }
  });

  it.each(testsOf(["duplicate"]))("sim_mck_05 %s under %s gives 200, each item once, the same body as a well store", async (_door, _fault, test) => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    // The list is asked for a full page so the store's tables are read over their page boundary (138 issues, 108 commitments).
    const parameters: Record<string, string> = test.door === "listAccountabilityItems" ? { status: "all", pageSize: "100" } : {};
    const clean = await callDoor(system, token, test.door as AccountabilityDoor, parameters);
    system.records.setFault("duplicate");
    try {
      const reply = await callDoor(system, token, test.door as AccountabilityDoor, parameters);
      expect(reply.status, reply.text).toBe(test.expectedStatus);
      // The well store's reply holds each item once, so an equal reply does too.
      expect(clean.status, clean.text).toBe(200);
      expect(reply.body).toEqual(clean.body);
    } finally {
      system.records.setFault("none");
    }
  });
});
