// One meeting, one item and one rate record for a user, however it arrives (TS-17; FR-012; IT-125, IT-126): the
// calendar repeating an event, two runs at once, and a save by hand while a run is on the same meeting. And the alert
// after three runs in a row that could not read the calendar (BRU-12).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFailureResult } from "../../connectors/shared/result";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";
import {
  calendarWithList, ENGAGER01, gate, itemsFor, liveRows, matchingAs, meetingOf, originOf, rateRows, readPointRows,
  runOverHttp,
} from "../support/capture-matching";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

/** The one item of the C14 meeting, with its rate records. */
function stored() {
  const items = itemsFor(system, ENGAGER01, meetingOf("CAP-C14"));
  const rates = rateRows(system, ENGAGER01).filter((row) => items.some((item) => item.srih_captureitemid === row.srih_captureitem));
  return { items, rates };
}

async function save() {
  const user = await captureUserOn(system, ENGAGER01);
  return user.save(meetingOf("CAP-C14"), "calendar-event");
}

describe("TS-17 duplicates", () => {
  it("fr_012 a calendar that repeats an event gives one item and one rate record", async () => {
    system.setMockFault(system.outlook.calendar.runId, "duplicate");
    try {
      await runOverHttp(system, ENGAGER01);
    } finally {
      system.setMockFault(system.outlook.calendar.runId, "none");
    }
    expect(stored().items).toHaveLength(1);
    expect(stored().rates).toHaveLength(1);
  });

  it("fr_012 a second run asked for while one is going answers running, and one item results", async () => {
    const held = gate();
    const mine = matchingAs(system, ENGAGER01);
    const calendar = calendarWithList(system, ENGAGER01, async (input, real) => { await held.hold(); return real(input); });
    const first = mine.run({ calendar });
    await held.reached;
    expect(await mine.run()).toEqual({ kind: "ran", state: "running", offered: 0 });
    held.open();
    expect(await first).toMatchObject({ state: "ran" });
    expect(stored().items).toHaveLength(1);
    expect(stored().rates).toHaveLength(1);
  });

  it("fr_012 a save made while a run is on the meeting keeps one item, saved, with one rate record", async () => {
    const held = gate();
    const calendar = calendarWithList(system, ENGAGER01, async (input, real) => {
      const page = await real(input);
      await held.hold();
      return page;
    });
    const running = matchingAs(system, ENGAGER01).run({ calendar });
    await held.reached;
    expect((await save()).status).toBe(201);
    held.open();
    await running;
    expect(stored().items).toHaveLength(1);
    expect(originOf(stored().items[0])).toBe("saved");
    expect(stored().rates).toHaveLength(1);
  });

  it("fr_012 a save after the run finds the matched item and leaves it matched", async () => {
    await runOverHttp(system, ENGAGER01);
    const again = await save();
    expect(again.body, again.text).toMatchObject({ outcome: "already_saved" });
    expect(stored().items).toHaveLength(1);
    expect(originOf(stored().items[0])).toBe("matched");
    expect(stored().rates).toHaveLength(1);
  });

  it("bru_12 three runs in a row that cannot read the calendar raise one alert", async () => {
    const down = calendarWithList(system, ENGAGER01, async () => createFailureResult({
      operation: "listEvents", category: "unavailable", durationMilliseconds: 0, retryCount: 0,
    }));
    const mine = matchingAs(system, ENGAGER01);
    const alerts = async () => (await mine.events()).filter((event) => event.type === "flow.failed");
    const failedRuns = () => liveRows(readPointRows(system, ENGAGER01))[0]?.srih_failedruns;

    for (let run = 1; run <= 2; run += 1) expect(await mine.run({ calendar: down })).toMatchObject({ kind: "calendar_failed" });
    expect(await alerts()).toEqual([]);
    expect(failedRuns()).toBe(2);
    await mine.run({ calendar: down });
    await mine.run({ calendar: down });
    expect(await alerts()).toHaveLength(1);
    expect((await alerts())[0].detail).toBe("step=calendar_unavailable;flowId=capture-matching");

    await mine.run();
    expect(failedRuns()).toBe(0);
  });
});
