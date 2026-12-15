// T055 (FR-021, US1-6, SIM-RT-01, SIM-RT-08; T-ENG-01): the scenario engine plays a `directory.change` into the feeds mock,
// in the engine's own run only, and CON-15 reads it with the credential the engine granted. A step that does not match
// the explicit mapping is `target-refused` and adds nothing; a mock that is not there is `target-error`.
// The mocks are on port 0 over the simulation's run manager, so no test here needs the whole system.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FEEDS_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import { instantClock, startSimulation, TODAY } from "../helpers/simulation-harness";
import {
  grantFor, playEveryStep, readDirectory, SCENARIO_FOLDER, startEngineSources, type EngineSources,
} from "../helpers/public-sources-engine";

let sources: EngineSources;
beforeAll(async () => { sources = await startEngineSources(); });
afterAll(async () => { await sources.close(); });

const ROLE_CHANGE_ID = "PACK-ITEM-718001";
const FIRST_DEPARTURE_ID = "PACK-ITEM-790001";
const MAPPED_EMAIL = "official.004@gov-sim.example";

describe("FR-021 a directory step shows from its step time, in the engine's run only (T-ENG-01)", () => {
  it("fr_021 the role change is read from the step, with the item's content, and not before the step is played", async () => {
    const run = await sources.start("directory-role-change-then-departure");
    await run.trigger();
    const stepTime = Date.parse(run.log()[0].simulatedTime);

    expect(run.log()[0].outcome).toBe("played");
    const changes = await readDirectory(sources.feedsReader(grantFor(run, "SYS-013")));
    const played = changes.find((change) => change.itemId === ROLE_CHANGE_ID);
    expect(played).toMatchObject({
      workEmail: MAPPED_EMAIL, personName: "Cameron Manning", changeKind: "role_change",
      positionTitle: "Senior Director", organisationName: "City and Environment Directorate", acting: false,
    });
    expect(Date.parse(played?.changedAt as string)).toBe(stepTime);
    // The departure step has not been played, so nothing of it is readable yet.
    expect(changes.map((change) => change.itemId)).not.toContain(FIRST_DEPARTURE_ID);

    await run.abandon();
  });

  it("fr_021 the start command's run does not show a change the engine played in its own run", async () => {
    const run = await sources.start("directory-role-change-then-departure");
    await playEveryStep(run);
    const { manager } = sources.simulation.env;
    const otherRun = manager.create("MOCK-TEST-PERSONA", "sys-013");
    const credential = manager.issueFixedPersonaCredential(otherRun.runId, FEEDS_SERVICE_PERSONA_ID);
    expect(credential).toBeDefined();
    // The start command's run starts at the real time with a clock of its own, so it is set to the same time as the engine's.
    manager.setClock(otherRun.runId, new Date("2026-12-31T00:00:00.000Z").toISOString(), 0);

    const seen = await readDirectory(sources.feedsReader({ systemId: "SYS-013", runId: otherRun.runId, credential: credential?.credential as string }));

    expect(seen.map((change) => change.itemId)).not.toContain(ROLE_CHANGE_ID);
    expect(seen.map((change) => change.itemId)).not.toContain(FIRST_DEPARTURE_ID);
  });

  it("fr_021 a departure step with no item returns the person's latest entry with an empty title and PACK-ITEM-790001", async () => {
    const run = await sources.start("directory-role-change-then-departure");
    await playEveryStep(run);
    const departureTime = Date.parse(run.log()[1].simulatedTime);

    expect(run.log().map((entry) => entry.outcome)).toEqual(["played", "played"]);
    expect(run.log()[1].itemIds).toEqual([]);
    const changes = await readDirectory(sources.feedsReader(grantFor(run, "SYS-013")));
    const departure = changes.find((change) => change.itemId === FIRST_DEPARTURE_ID);
    expect(departure).toMatchObject({
      workEmail: MAPPED_EMAIL, personName: "Cameron Manning", branch: "Planning Coordination Branch",
      organisationName: "City and Environment Directorate", changeKind: "departure", positionTitle: "",
    });
    expect(Date.parse(departure?.changedAt as string)).toBe(departureTime);
  });

  it("fr_021 each engine event is logged by name, with origin scenario_engine and the status the engine saw", async () => {
    const run = await sources.start("directory-role-change-then-departure");
    await playEveryStep(run);

    const entries = sources.feedsMock.requestLog(grantFor(run, "SYS-013").runId).filter((entry) => entry.origin === "scenario_engine");

    expect(entries.map((entry) => [entry.path, entry.status])).toEqual([["intake:directory.change", 202], ["intake:directory.change", 202]]);
    expect(JSON.stringify(entries)).not.toContain("Cameron");
    expect(JSON.stringify(entries)).not.toContain(MAPPED_EMAIL);
  });
});

describe("FR-021 a step outside the explicit mapping is target-refused and adds nothing (T-ENG-01)", () => {
  it("fr_021 each of the four refusals names its reason, and the feed holds none of the items afterwards", async () => {
    const run = await sources.start("directory-refusals");
    await playEveryStep(run);

    expect(run.log().map((entry) => [entry.stepIndex, entry.outcome, entry.reason])).toEqual([
      [1, "target-refused", "person-not-mapped"],
      [2, "target-refused", "person-mismatch"],
      [3, "target-refused", "change-kind-mismatch"],
      [4, "target-refused", "item-is-not-a-directory-change"],
    ]);
    const ids = (await readDirectory(sources.feedsReader(grantFor(run, "SYS-013")))).map((change) => change.itemId);
    expect(ids).not.toContain(ROLE_CHANGE_ID);
    expect(ids).not.toContain(FIRST_DEPARTURE_ID);
    const refused = sources.feedsMock.requestLog(grantFor(run, "SYS-013").runId).filter((entry) => entry.origin === "scenario_engine");
    expect(refused.map((entry) => entry.status)).toEqual([422, 422, 422, 422]);
  });

  it("fr_021 a placeholder item of the simulation cast (PACK-ITEM-020) is refused, as no item of the feeds seed", async () => {
    // The step is not in a scenario file of this feature: the cast's own item is played through the engine event itself.
    const run = await sources.start("directory-role-change-then-departure");
    await run.trigger();
    const grant = grantFor(run, "SYS-013");
    const { manager } = sources.simulation.env;
    const reply = await playEventDirectly(sources, grant.runId, "PACK-ITEM-020");

    expect(reply).toMatchObject({ status: 422, body: { category: "event_refused", reason: "item-not-in-seed" } });
    expect(manager.getRun(grant.runId)).toBeDefined();
    await run.abandon();
  });
});

describe("FR-021 a mock that is not there is target-error with nothing half-applied (T-ENG-01 down variant)", () => {
  it("fr_021 with no feeds mock on the run manager the step is target-error and the run holds no change", async () => {
    // A simulation on which nobody has started the feeds mock: the run exists, its state does not.
    // Since T026 the environment makes the feeds mock itself, so "not running" is made by taking back how its state is built.
    const bare = await startSimulation({ scenarioRoot: SCENARIO_FOLDER });
    bare.env.manager.registerStateFactory("sys-013", () => undefined);
    try {
      const { run } = await playScenarioById(bare.env, "directory-role-change-then-departure", {
        targetProfile: "local", timingMode: "step", clock: instantClock(), today: TODAY, scenarioRoot: SCENARIO_FOLDER,
      });
      await run.trigger();

      expect(run.log()[0]).toMatchObject({ outcome: "target-error", reason: "status-500" });
      const mockRun = run.mockRuns().get("SYS-013");
      expect(mockRun).toBeDefined();
      expect(bare.env.manager.getBackendState(mockRun?.runId as string)).toBeUndefined();
      await run.abandon();
    } finally {
      await bare.close();
    }
  });
});

/** Posts one engine event for the mapped official straight to the mock-control server, naming an item the test chooses. */
async function playEventDirectly(engine: EngineSources, mockRunId: string, itemId: string): Promise<{ status: number; body: Record<string, unknown> }> {
  const { env } = engine.simulation;
  const run = env.manager.getRun(mockRunId);
  const reply = await fetch(`${env.mockControlUrl}/v1/mock-runs/${mockRunId}/engine-events`, {
    method: "POST",
    headers: { authorization: `Bearer ${run?.credential.credential}`, "content-type": "application/json" },
    body: JSON.stringify({
      requestIdentifier: "6f1c2b8e-3d4a-4b5c-8d9e-0a1b2c3d4e5f", scenarioRunId: "0123456789abcdef0123456789abcdef", stepIndex: 1,
      eventType: "directory.change", action: "role-change", simulatedTime: "2026-12-07T09:00:00+11:00",
      people: [{ role: "person", personId: "PERSON-004", address: MAPPED_EMAIL }],
      items: [{
        itemId, dataClass: "general", scope: "network", sensitivity: "general", simulatedMarking: true,
        content: { title: "SIMULATED DATA" },
      }],
    }),
  });
  return { status: reply.status, body: await reply.json() as Record<string, unknown> };
}
