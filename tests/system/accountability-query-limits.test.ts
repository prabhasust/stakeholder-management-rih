// F-026 T021 (TS-25; FR-010, NFR-RF-01; threat model T-16, T-17): the list door's query limits.
// - A cursor issued to one tester and sent by another, an edited cursor, and a cursor sent with a changed filter are each
//   400 naming `cursor`, with no row and no store call. The same cursor from its own user with its own query gives the
//   next page.
// - An unknown parameter, a repeated `status`, a `pageSize` of 101, an over-long cursor and a `owner` that is not a uuid
//   are each 400 naming the parameter, with no store call.
// Fully green at T048 (the list door from T032).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callDoor, callDoorRaw, testerId } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const storeCallsOf = (reply: DoorReply) => system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length;

/** A 400 that names the parameter, holds no row, and made no store call. */
function expectRefusalNaming(reply: DoorReply, parameter: string): void {
  expect(reply.status, `${parameter}: ${reply.text}`).toBe(400);
  expect(reply.body.type, parameter).toBe("urn:srih:problem:bad_request");
  expect(reply.body.field, parameter).toBe(parameter);
  expect(reply.body.rows, parameter).toBeUndefined();
  expect(storeCallsOf(reply), parameter).toBe(0);
}

/** The first page of five for a tester, with the cursor it gave. */
async function firstPage(token: string, parameters: Record<string, string> = {}) {
  const reply = await callDoor(system, token, "listAccountabilityItems", { ...parameters, pageSize: "5" });
  expect(reply.status, reply.text).toBe(200);
  expect(reply.body.nextCursor, "the first page has a next one").toEqual(expect.any(String));
  return reply;
}

describe("TS-25 a cursor is the user's and the query's own (T-17)", () => {
  it("fr_010 the same cursor from its own user and query gives the next page", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const first = await firstPage(token);
    const second = await callDoor(system, token, "listAccountabilityItems", { pageSize: "5", cursor: first.body.nextCursor });
    expect(second.status, second.text).toBe(200);
    const all = await callDoor(system, token, "listAccountabilityItems", { pageSize: "10" });
    expect((second.body.rows as Array<{ id: string }>).map((row) => row.id)).toEqual((all.body.rows as Array<{ id: string }>).slice(5, 10).map((row) => row.id));
  });

  it("fr_010 another tester's cursor is 400 naming cursor, with no row and no store call", async () => {
    const first = await firstPage(await system.tokenFor(testerId("engagerGeneral")));
    const other = await system.tokenFor(testerId("engagerOwner"));
    expectRefusalNaming(await callDoor(system, other, "listAccountabilityItems", { pageSize: "5", cursor: first.body.nextCursor }), "cursor");
  });

  it("fr_010 an edited cursor and a cursor with a changed filter are 400 naming cursor", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const first = await firstPage(token);
    const cursor = String(first.body.nextCursor);
    const edited = `${cursor.slice(0, -2)}${cursor.endsWith("AA") ? "BB" : "AA"}`;
    expectRefusalNaming(await callDoor(system, token, "listAccountabilityItems", { pageSize: "5", cursor: edited }), "cursor");
    expectRefusalNaming(await callDoor(system, token, "listAccountabilityItems", { pageSize: "5", status: "all", cursor }), "cursor");
  });
});

describe("TS-25 parameters outside the contract (T-16)", () => {
  it.each([
    ["colour", "colour=red"],
    ["status", "status=open&status=closed"],
    ["pageSize", "pageSize=101"],
    ["cursor", `cursor=${"A".repeat(2049)}`],
    ["owner", "owner=not-an-id"],
  ])("fr_010 %s is 400 naming it, with no store call", async (parameter, rawQuery) => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    expectRefusalNaming(await callDoorRaw(system, token, "listAccountabilityItems", rawQuery), parameter);
  });
});
