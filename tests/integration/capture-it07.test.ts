// IT-07, IT-08 and IT-114 (TS-12; FR-007 to FR-009, FR-043, NFR-PERF-07, SC-002): the three scenario files played
// against the started system, and the timing: a meeting is offered by the first tick after it ends, so a tick every 10
// minutes keeps it well within 30. The tick's second call (waiting attachments) is built at T056.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sharedExpectationCheckers } from "../../mocks/scenario-engine/expectation-checkers";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import type { RunReport } from "../../mocks/scenario-engine/types";
import { registerHubBackend } from "../../mocks/scenario-engine/user-actions";
import { callBackend } from "../helpers/record-doors";
import { TODAY } from "../helpers/simulation-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests, storedItemsOf } from "../support/capture-calls";
import { calendarAs, ENGAGER01, itemsFor, matchingAs, meetingOf, NOT_OPTED_IN } from "../support/capture-matching";
import { eventsOf } from "../support/capture-pack-seeds";

/** The engine's cast addresses, and the pack user each one stands for here. */
const PACK_USER: Record<string, string> = {
  "sim.engager01@evo-sim.example": ENGAGER01,
  "sim.engager02@evo-sim.example": NOT_OPTED_IN,
};

let system: StartedSystem;
let seededItemIds: Set<unknown>;
const newItemsOf = (address: string) =>
  storedItemsOf(system, PACK_USER[address]).filter((row) => !seededItemIds.has(row.srih_captureitemid));

beforeAll(async () => {
  system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true });
  registerHubBackend({
    tokenFor: (address) => system.tokenFor(PACK_USER[address]),
    send: async (token, call, requestId) =>
      (await callBackend(system, token, call.method, call.path, { body: call.body, headers: call.headers, requestId })).status,
    sourceOf: () => undefined,
  });
  sharedExpectationCheckers.register("capture_item_for", (value) => {
    const found = newItemsOf(String(value)).length;
    return { outcome: found > 0 ? "pass" : "fail", actual: `${found} new items` };
  });
  sharedExpectationCheckers.register("no_capture_item_for", (value) => {
    const found = newItemsOf(String(value)).length;
    return { outcome: found === 0 ? "pass" : "fail", actual: `${found} new items` };
  });
}, 120_000);
afterAll(async () => {
  registerHubBackend(undefined);
  await system?.stop();
}, 60_000);
beforeEach(() => {
  system.records.reset();
  seededItemIds = new Set(system.records.readRows("srih_captureitems").map((row) => row.srih_captureitemid));
});

async function play(name: string): Promise<RunReport> {
  const { run } = await playScenarioById(system.simulation.environment, `capture/${name}`, { timingMode: "step", today: TODAY });
  while (run.status().state === "waiting-for-trigger") await run.trigger();
  await run.whenFinished();
  return run.report();
}

const expectationsOf = (report: RunReport) => report.expectations.map((expectation) => expectation.outcome);

describe("TS-12 the scenario files", () => {
  it("it_07 the opted-in engager gets the meeting, the other gets nothing, and every read is a tick's", async () => {
    const readsBefore = calendarRequests(system).length;
    const report = await play("it-07-meeting-ends");
    expect(expectationsOf(report)).toEqual(["pass", "pass"]);
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C14"))).toHaveLength(1);
    const reads = calendarRequests(system).slice(readsBefore);
    expect(reads.length).toBeGreaterThan(0);
    const optedInTick = report.events[0].requestIdentifier;
    expect(reads.map((read) => read.requestId)).toEqual(reads.map(() => optedInTick));
  });

  it("it_07 each tick is played in full (green at T056, when the waiting attachment retries are built)", async () => {
    const report = await play("it-07-meeting-ends");
    expect(report.events.map((event) => event.outcome)).toEqual(["played", "played"]);
  });

  it("it_08 no private, confidential or personal meeting is offered", async () => {
    expect(expectationsOf(await play("it-08-private-events"))).toEqual(["pass"]);
    for (const { event } of eventsOf("CAP-C15")) expect(itemsFor(system, ENGAGER01, event.id), event.id).toEqual([]);
  });

  it("it_114 a meeting that ended while signed out is offered once over two ticks", async () => {
    expect(expectationsOf(await play("it-114-signed-out-gap"))).toEqual(["pass"]);
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C25"))).toHaveLength(1);
  });
});

describe("TS-12 timing and events", () => {
  it("nfr_perf_07 nothing before the meeting ends, and the item with one record.change 10 minutes after", async () => {
    const reference = meetingOf("CAP-C14");
    const read = await calendarAs(system, ENGAGER01).readEvent({ eventRef: reference, optInState: "opted_in" });
    if (read.status === "failure") throw new Error("The pack meeting could not be read.");
    const end = Date.parse(`${read.value.end.dateTime.slice(0, 19)}Z`);
    const mine = matchingAs(system, ENGAGER01);
    await mine.run({ now: new Date(end - 60_000) });
    expect(itemsFor(system, ENGAGER01, reference)).toEqual([]);
    await mine.run({ now: new Date(end + 10 * 60_000) });
    const [item] = itemsFor(system, ENGAGER01, reference);
    expect(item).toBeDefined();
    const changes = (await mine.events()).filter((event) => event.type === "record.change" && event.record?.id === item.srih_captureitemid);
    expect(changes).toHaveLength(1);
  });

  it("fr_007 a user who has not opted in is answered off, with no calendar read and no item", async () => {
    const reads = calendarRequests(system).length;
    expect(await matchingAs(system, NOT_OPTED_IN).run()).toMatchObject({ state: "off", offered: 0 });
    expect(calendarRequests(system)).toHaveLength(reads);
    expect(newItemsOf("sim.engager02@evo-sim.example")).toEqual([]);
  });
});
