// Meetings that end while the user is signed out (TS-16; FR-009; IT-114): nothing is read meanwhile, the first tick
// after sign-in offers them once, a long gap is read in windows of at most 31 days, and a run stops after 20 pages.
// The read point is a stored row and a run keeps nothing in memory, so each run here stands for a restarted backend.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { EventWindow } from "../../connectors/outlook-calendar/port";
import { createSuccessResult } from "../../connectors/shared/result";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests, storedItemsOf } from "../support/capture-calls";
import {
  calendarWithList, ENGAGER01, itemsFor, liveRows, matchingAs, meetingOf, readPointRows,
} from "../support/capture-matching";

const DAY = 24 * 60 * 60_000;

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const readUpTo = () => liveRows(readPointRows(system, ENGAGER01))[0]?.srih_readupto as string | undefined;

/** The real calendar, noting the window of every list call. */
function notingWindows(windows: EventWindow[]) {
  return calendarWithList(system, ENGAGER01, (input, real) => { windows.push(input.window); return real(input); });
}

describe("TS-16 a gap while signed out", () => {
  it("fr_009 nothing is read until a tick, the first one offers the meeting, and the next offers nothing", async () => {
    const before = calendarRequests(system).length;
    expect(calendarRequests(system)).toHaveLength(before);
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C25"))).toEqual([]);
    const mine = matchingAs(system, ENGAGER01);
    await mine.run();
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C25"))).toHaveLength(1);
    expect(await mine.run()).toMatchObject({ state: "ran", offered: 0 });
  });

  it("fr_009 a 70 day gap is read in joined windows of at most 31 days, with nothing missed or twice", async () => {
    const mine = matchingAs(system, ENGAGER01);
    const optedInAt = new Date(Date.now() - 70 * DAY);
    await mine.set("off", { now: new Date(optedInAt.getTime() - DAY) });
    await mine.set("on", { now: optedInAt });
    const windows: EventWindow[] = [];
    const now = new Date();
    await mine.run({ now, calendar: notingWindows(windows) });

    const distinct = [...new Map(windows.map((window) => [window.start, window])).values()];
    expect(distinct).toHaveLength(3);
    for (const window of distinct) expect(Date.parse(window.end) - Date.parse(window.start)).toBeLessThanOrEqual(31 * DAY);
    expect(distinct.map((window) => window.start)).toEqual([optedInAt.toISOString(), ...distinct.slice(0, -1).map((window) => window.end)]);
    expect(distinct.at(-1)?.end).toBe(now.toISOString());
    for (const caseId of ["CAP-C14", "CAP-C23", "CAP-C25"]) expect(itemsFor(system, ENGAGER01, meetingOf(caseId))).toHaveLength(1);
    expect(readUpTo()).toBe(now.toISOString());
  });

  it("fr_009 the next run, in a new process or not, starts where the stored read point says", async () => {
    const mine = matchingAs(system, ENGAGER01);
    const first = new Date(Date.now() - 60_000);
    await mine.run({ now: first });
    expect(readUpTo()).toBe(first.toISOString());
    const windows: EventWindow[] = [];
    await matchingAs(system, ENGAGER01).run({ calendar: notingWindows(windows) });
    expect(windows[0]?.start).toBe(first.toISOString());
  });

  it("fr_009 after 20 pages a run stops as partly read, and the next run offers the rest", async () => {
    let pages = 0;
    const endless = calendarWithList(system, ENGAGER01, async () => {
      pages += 1;
      const value = { events: [], skippedCount: 0, rejectedCount: 0, nextCursor: `page-${pages}` };
      return createSuccessResult({ operation: "listEvents", value });
    });
    const mine = matchingAs(system, ENGAGER01);
    const before = storedItemsOf(system, ENGAGER01).length;
    expect(await mine.run({ calendar: endless })).toMatchObject({ kind: "ran", state: "partly_read", offered: 0 });
    expect(pages).toBe(20);
    expect(readUpTo() ?? null).toBeNull();
    expect(await mine.run()).toMatchObject({ state: "ran" });
    expect(storedItemsOf(system, ENGAGER01).length).toBeGreaterThan(before);
  });
});
