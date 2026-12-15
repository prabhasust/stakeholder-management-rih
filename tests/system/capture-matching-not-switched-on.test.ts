// The hub as shipped (TS-48; DEC-F018-27 interim C; FR-006, FR-007, FR-040): calendar matching is not switched on, so
// even a user the pack seeds as opted in is off, no calendar is read and no opt-in or read-point row is written or
// changed. Started without the test switch. (The original of a matched item goes green at T042; the profile card is
// T035 and T037; the refused start with the switch is capture-switch-start.test.ts.)
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests, captureUserOn } from "../support/capture-calls";
import { ENGAGER01, optInRows, readPointRows, runOverHttp } from "../support/capture-matching";
import { caseOf, itemsNamed } from "../support/capture-pack-seeds";

let system: StartedSystem;
let rowsAsSeeded: string;
const matchingRows = () => JSON.stringify([optInRows(system, ENGAGER01), readPointRows(system, ENGAGER01)]);

beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  rowsAsSeeded = matchingRows();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

async function call(method: string, path: string, body?: unknown) {
  const token = await system.tokenFor(ENGAGER01);
  return callBackend(system, token, method, `/api/v1/capture${path}`, { body, headers: { "idempotency-key": randomUUID() } });
}

describe("TS-48 calendar matching as shipped", () => {
  it("fr_006 the user has a seeded opt-in, so these tests are not passing for want of one", () => {
    expect(optInRows(system, ENGAGER01)).toEqual([expect.objectContaining({ srih_decision: "on" })]);
  });

  it("fr_009 the web app is told matching is not available", async () => {
    const reply = await call("GET", "/settings");
    expect(reply.body).toEqual({ sessionTickMinutes: 10, calendarMatchingAvailable: false });
  });

  it("fr_007 the setting reads off", async () => {
    const reply = await call("GET", "/calendar-matching");
    expect(reply.body, reply.text).toEqual({ state: "off", since: null });
  });

  it("fr_007 turning it on is refused, and turning it off answers off", async () => {
    const on = await call("PUT", "/calendar-matching", { state: "on" });
    expect(on.status, on.text).toBe(409);
    expect(on.body).toMatchObject({ field: "calendar_matching_not_available", detail: "Calendar matching is not switched on yet." });
    const off = await call("PUT", "/calendar-matching", { state: "off" });
    expect(off.body, off.text).toEqual({ state: "off", since: null });
  });

  it("fr_007 a matching run offers nothing", async () => {
    const run = await runOverHttp(system, ENGAGER01);
    expect(run.status, run.text).toBe(200);
    expect(run.body).toEqual({ state: "off", offered: 0 });
  });

  it("fr_007 after all of that, no calendar was read and no opt-in or read-point row written or changed", () => {
    expect(calendarRequests(system)).toEqual([]);
    expect(matchingRows()).toBe(rowsAsSeeded);
  });

  it("fr_007 the original of a matched item is not read (green at T042)", async () => {
    const owner = caseOf("CAP-C16").users[1].userId;
    const [item] = itemsNamed("CAP-C16").filter((row) => row._srih_user_value === owner);
    const user = await captureUserOn(system, owner);
    const reply = await callBackend(system, user.token, "GET", `/api/v1/capture/items/${item.srih_captureitemid}/source`);
    expect(reply.body, reply.text).toMatchObject({ outcome: "matching_off" });
    expect(calendarRequests(system)).toEqual([]);
  });
});
