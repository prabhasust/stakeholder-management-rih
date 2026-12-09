// F-018 T078 (TS-12; FR-033): all six capture scenario files, played against the started system. Each file's steps are
// session ticks; what a user does on screen between or after them (open, dismiss) is done here, as the file's own comment
// says. The detailed rules behind each story are proved in the other capture suites.
import { readdirSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sharedExpectationCheckers } from "../../mocks/scenario-engine/expectation-checkers";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import type { RunReport } from "../../mocks/scenario-engine/types";
import { registerHubBackend } from "../../mocks/scenario-engine/user-actions";
import { callBackend } from "../helpers/record-doors";
import { TODAY } from "../helpers/simulation-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { confirmLetterBelowHttp, documentRowsNamed, letterName } from "../support/capture-attachments";
import { captureUserOn, storedItem, storedItemsOf } from "../support/capture-calls";
import { ENGAGER01, itemsFor, meetingOf, NOT_OPTED_IN } from "../support/capture-matching";
import { caseOf, eventsOf, itemsNamed } from "../support/capture-pack-seeds";

const ENGINE_01 = "sim.engager01@evo-sim.example";
const ENGINE_02 = "sim.engager02@evo-sim.example";
const PLAYED = ["played", "played"];

// A mock that is down is tried again by the connector, with waits, before the call gives up.
vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
/** Which pack user each of the engine's two cast addresses stands for. Each story sets its own. */
let packUsers: Record<string, string>;
let seededItemIds: Set<unknown>;

const newItemsOf = (address: string) =>
  storedItemsOf(system, packUsers[address]).filter((row) => !seededItemIds.has(row.srih_captureitemid));

beforeAll(async () => {
  system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true });
  registerHubBackend({
    tokenFor: (address) => system.tokenFor(packUsers[address]),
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
  system.setMockFault(system.documents.runId, "none");
  packUsers = { [ENGINE_01]: ENGAGER01, [ENGINE_02]: NOT_OPTED_IN };
  seededItemIds = new Set(system.records.readRows("srih_captureitems").map((row) => row.srih_captureitemid));
});

/** Plays one file step by step. `afterFirstStep` is what happens between its first step and the rest. */
async function play(name: string, afterFirstStep: () => Promise<void> = async () => undefined): Promise<RunReport> {
  const { run } = await playScenarioById(system.simulation.environment, `capture/${name}`, { timingMode: "step", today: TODAY });
  await run.trigger();
  await afterFirstStep();
  while (run.status().state === "waiting-for-trigger") await run.trigger();
  await run.whenFinished();
  return run.report();
}

const eventOutcomes = (report: RunReport) => report.events.map((event) => event.outcome);
const expectationOutcomes = (report: RunReport) => report.expectations.map((expectation) => expectation.outcome);

describe("TS-12 the six capture scenario files", () => {
  it("fr_033 the folder holds exactly the six files played here", () => {
    expect(readdirSync("tests/scenarios/capture").sort()).toEqual([
      "it-07-meeting-ends.yaml", "it-08-private-events.yaml", "it-09-two-attendees.yaml",
      "it-10-dismiss.yaml", "it-114-signed-out-gap.yaml", "it-122-documents-down.yaml",
    ]);
  });

  it("it_07 the opted-in engager is offered the meeting and the other nothing", async () => {
    const report = await play("it-07-meeting-ends");
    expect(eventOutcomes(report)).toEqual(PLAYED);
    expect(expectationOutcomes(report)).toEqual(["pass", "pass"]);
  });

  it("it_08 no private, confidential or personal meeting is offered", async () => {
    const report = await play("it-08-private-events");
    expect(eventOutcomes(report)).toEqual(["played"]);
    expect(expectationOutcomes(report)).toEqual(["pass"]);
    expect(eventsOf("CAP-C15").flatMap(({ event }) => itemsFor(system, ENGAGER01, event.id))).toEqual([]);
  });

  it("it_09 two attendees keep one item each, and the second's closes against the first's interaction", async () => {
    const [first, second] = caseOf("CAP-C16").users.map((entry) => entry.userId);
    packUsers = { [ENGINE_01]: first, [ENGINE_02]: second };

    expect(eventOutcomes(await play("it-09-two-attendees"))).toEqual(PLAYED);

    expect(itemsFor(system, first, meetingOf("CAP-C16", first))).toHaveLength(1);
    expect(itemsFor(system, second, meetingOf("CAP-C16", second))).toHaveLength(1);
    const waiting = itemsNamed("CAP-C16").find((item) => item.srih_status === "new")!;
    const reply = await (await captureUserOn(system, second)).open(String(waiting.srih_captureitemid));
    expect(reply.body.alreadyRecorded, reply.text).toMatchObject({ kind: "closed" });
  });

  it("it_10 a meeting the user dismissed is not offered again", async () => {
    const meeting = meetingOf("CAP-C14");
    let dismissedId = "";

    const report = await play("it-10-dismiss", async () => {
      const user = await captureUserOn(system, ENGAGER01);
      dismissedId = String(itemsFor(system, ENGAGER01, meeting)[0].srih_captureitemid);
      const review = await user.open(dismissedId);
      await user.dismiss(dismissedId, review.body.version);
    });

    expect(eventOutcomes(report)).toEqual(PLAYED);
    expect(storedItem(system, dismissedId)).toMatchObject({ srih_status: "dismissed" });
    expect(itemsFor(system, ENGAGER01, meeting)).toHaveLength(1);
  });

  it("it_114 a meeting that ended while signed out is offered once over two ticks", async () => {
    const report = await play("it-114-signed-out-gap");
    expect(eventOutcomes(report)).toEqual(PLAYED);
    expect(expectationOutcomes(report)).toEqual(["pass"]);
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C25"))).toHaveLength(1);
  });

  // The engine cannot move the backend's clock past the 10 minute wait, so the retry that stores is sent with a later time.
  it("it_122 ticks during and after a documents outage are answered, and the file is stored once", async () => {
    await system.runInternalPeopleSync();
    system.setMockFault(system.documents.runId, "down");
    const confirmed = await confirmLetterBelowHttp(system);
    packUsers = { [ENGINE_01]: confirmed.userId };

    const report = await play("it-122-documents-down", async () => { system.setMockFault(system.documents.runId, "none"); });

    expect(eventOutcomes(report)).toEqual(PLAYED);
    await confirmed.retryAt(11);
    expect(documentRowsNamed(system, letterName())).toHaveLength(1);
  });
});
