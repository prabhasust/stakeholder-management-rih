// Opting out stops the reading (TS-13; FR-007, NFR-PRV-03; Story 2 sc. 6 and 11): no calendar read afterwards, the read
// point emptied and archived, a run under way creates nothing more, offered items stay, and a meeting from the
// opted-out gap is never offered. (The original of a matched item answering `matching_off` goes green at T042.)
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests, storedItemsOf } from "../support/capture-calls";
import {
  calendarWithList, ENGAGER01, itemsFor, liveRows, matchingAs, meetingOf, readPointRows, runOverHttp,
} from "../support/capture-matching";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

async function optOut() {
  const token = await system.tokenFor(ENGAGER01);
  return callBackend(system, token, "PUT", "/api/v1/capture/calendar-matching",
    { body: { state: "off" }, headers: { "idempotency-key": randomUUID() } });
}

describe("TS-13 after opting out", () => {
  it("fr_007 no calendar is read again, the read point is emptied and archived, and offered items stay", async () => {
    expect((await runOverHttp(system, ENGAGER01)).body).toMatchObject({ state: "ran" });
    const offered = storedItemsOf(system, ENGAGER01).length;
    const reads = calendarRequests(system).length;
    expect((await optOut()).status).toBe(200);

    expect((await runOverHttp(system, ENGAGER01)).body).toEqual({ state: "off", offered: 0 });
    expect(calendarRequests(system)).toHaveLength(reads);
    expect(storedItemsOf(system, ENGAGER01)).toHaveLength(offered);
    expect(liveRows(readPointRows(system, ENGAGER01))).toEqual([]);
    for (const row of readPointRows(system, ENGAGER01)) expect(row.srih_readupto ?? null).toBeNull();
  });

  it("fr_007 the original of a matched item is not read (green at T042)", async () => {
    await runOverHttp(system, ENGAGER01);
    const [item] = itemsFor(system, ENGAGER01, meetingOf("CAP-C14"));
    await optOut();
    const reads = calendarRequests(system).length;
    const token = await system.tokenFor(ENGAGER01);
    const reply = await callBackend(system, token, "GET", `/api/v1/capture/items/${String(item?.srih_captureitemid)}/source`);
    expect(reply.body, reply.text).toMatchObject({ outcome: "matching_off" });
    expect(calendarRequests(system)).toHaveLength(reads);
  });

  it("fr_007 a run under way creates nothing more and asks the calendar for nothing more", async () => {
    const mine = matchingAs(system, ENGAGER01);
    let pages = 0;
    let itemsAtOptOut = -1;
    // One meeting a page, so the user opts out between two pages of one run.
    const calendar = calendarWithList(system, ENGAGER01, async (input, real) => {
      pages += 1;
      const page = await real({ ...input, pageSize: 1 });
      if (pages === 2) {
        await mine.set("off");
        itemsAtOptOut = storedItemsOf(system, ENGAGER01).length;
      }
      return page;
    });
    const outcome = await mine.run({ calendar });
    expect(outcome).toMatchObject({ kind: "ran", state: "off" });
    expect(pages).toBe(2);
    expect(storedItemsOf(system, ENGAGER01)).toHaveLength(itemsAtOptOut);
    expect(liveRows(readPointRows(system, ENGAGER01))).toEqual([]);
  });

  it("fr_007 a meeting that ended while the user was opted out is never offered", async () => {
    const mine = matchingAs(system, ENGAGER01);
    await mine.set("off");
    await mine.set("on");
    const before = storedItemsOf(system, ENGAGER01).length;
    expect(await mine.run()).toMatchObject({ kind: "ran", state: "ran", offered: 0 });
    expect(storedItemsOf(system, ENGAGER01)).toHaveLength(before);
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C14"))).toEqual([]);
  });
});
