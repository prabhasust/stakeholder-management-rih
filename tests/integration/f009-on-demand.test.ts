// T045 (FR-013, SIM-RT-03, SIM-RT-04, SIM-RT-08): the pick-up and its health check run on demand from the scenario
// engine, so a step-mode scenario proves the hour without waiting one.
//
// TS-F009-SIM/01: `tick {job: directory-pickup}` runs exactly one read, at the step's simulated time; a step-mode
//   scenario that spans an hour of simulated time plays in under 60 s of real time, and the change made in the
//   directory is in the hub's membership record within the hour.
// TS-F009-HLT-05 (trigger): the job trigger `directory-pickup-health` is registered, and its tick runs one check.
//
// What runs: F-043's engine and local environment (tests/helpers/simulation-harness.ts), the real backend start, and
// the wiring the local landscape uses (scripts/hub-job-triggers.ts, scripts/local-hub-clock.ts). The directory is the
// scripted copy of CON-01's two reads with the pack's joiner. The scenario file is a small test fixture written to a
// temporary folder; the pack's own scenario files are generated (T048). Synthetic data only.
import { mkdtempSync, writeFileSync } from "node:fs";
import type { Server } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerHubJobs } from "../../scripts/hub-job-triggers";
import { createLocalHubClock } from "../../scripts/local-hub-clock";
import { startBackend, type StartedBackend } from "../../services/bff/src/start-backend";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";
import { changeRecord, ScriptedDirectory } from "../support/f009-change-world";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";

const PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const JOINER = changeRecord("CHG-SIM-003");
const JOINED_GROUP = JOINER.steps[0].groupId!;
// The hub clock only moves forward, so it must start before the scenario's week. It is given a fixed test clock, a week
// before the engine's fixed day (simulation-harness.ts), so the test gives the same result on any date it is run.
const TEST_NOW = Date.parse("2026-12-01T00:00:00Z");
// Mon 09:00, 09:15 and 10:00 of the engine's day's week, in the time zone it resolves weekday names in.
const HOUR_SCENARIO = `scenario: F-009 test fixture - the hour on demand
mode: step
steps:
  - id: first-read
    at: Mon 09:00
    event: tick
    job: directory-pickup
  - id: next-read
    at: Mon 09:15
    event: tick
    job: directory-pickup
  - id: health
    at: Mon 10:00
    event: tick
    job: directory-pickup-health
expect:
  - target_received: { step: first-read, event: tick }
  - target_received: { step: next-read, event: tick }
  - target_received: { step: health, event: tick }
trace: [FR-013, SIM-RT-04, SIM-RT-08]
`;

let simulation: Simulation | undefined;
let started: StartedBackend | undefined;

afterEach(async () => {
  vi.useRealTimers();
  const server: Server | undefined = started?.server;
  if (server) await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
  started = undefined;
  await simulation?.close();
  simulation = undefined;
});

function scenarioRoot(): string {
  const root = mkdtempSync(join(tmpdir(), "f009-on-demand-"));
  writeFileSync(join(root, "hour-on-demand.yaml"), HOUR_SCENARIO);
  return root;
}

describe("TS-F009-SIM/01 and HLT-05 (trigger) the pick-up and its health check on demand", () => {
  it("each tick runs one read or one check at the step's time; the hour plays in under 60 s", async () => {
    const realStart = performance.now();
    // The hub clock only moves forward, so "now" must be before the scenario's Monday or the first tick changes
    // nothing. Only Date is faked: timers and performance.now() stay real.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-06T09:00:00+11:00") });
    simulation = await startSimulation();
    const clock = createLocalHubClock(() => TEST_NOW);
    const directory = new ScriptedDirectory([JOINER]);
    started = await startBackend({
      profilePath: PROFILE_PATH, port: 0, certificatePath: ".local/tls/cert.pem", keyPath: ".local/tls/key.pem",
      pickupDirectory: directory.reads(), securityEvents: createInMemorySecurityEventOutbox(), clock, pickupLog: () => undefined,
    });
    started.directoryPickup.stop();
    let checks = 0;
    const counted = { ...started.pickupHealth, checkNow: () => { checks += 1; return started!.pickupHealth.checkNow(); } };
    const jobs = registerHubJobs(simulation.env.localJobs, { clock, directoryPickup: started.directoryPickup, pickupHealth: counted });

    expect(simulation.env.localJobs.has("directory-pickup")).toBe(true);
    expect(simulation.env.localJobs.has("directory-pickup-health")).toBe(true);

    const groupsPerRead = directory.groupReads.length;
    const { run } = await play(simulation.env, "hour-on-demand", { scenarioRoot: scenarioRoot(), timingMode: "step", targetProfile: "local" });

    // Step 1: exactly one read, at Mon 09:00 simulated.
    await run.trigger();
    await jobs.settled();
    expect(directory.groupReads.length).toBe(2 * groupsPerRead);
    // The read ran at the step's time: the hub clock moved forward from the test clock to it.
    const firstReadAt = started.directoryPickup.record().readAt!;
    expect(firstReadAt.getTime()).toBeGreaterThan(TEST_NOW);
    expect(clock.now().getTime() - firstReadAt.getTime()).toBeLessThan(1000);

    // The joiner is added in the directory now; the next read is a quarter of an hour later.
    directory.apply(JOINER);
    await run.trigger();
    await jobs.settled();
    expect(directory.groupReads.length).toBe(3 * groupsPerRead);
    const entry = started.directoryPickup.record().entries.get(JOINER.directoryObjectId);
    expect(entry?.groupIds.has(JOINED_GROUP)).toBe(true);
    const seenAt = entry!.groupSeenAt.get(JOINED_GROUP)!.getTime();
    expect(Math.abs(seenAt - firstReadAt.getTime() - 15 * 60_000)).toBeLessThan(1000);
    expect(seenAt - firstReadAt.getTime()).toBeLessThanOrEqual(60 * 60_000);

    // Step 3: one health check, at Mon 10:00 simulated, and no read.
    await run.trigger();
    await jobs.settled();
    await run.whenFinished();
    expect(checks).toBe(1);
    expect(directory.groupReads.length).toBe(3 * groupsPerRead);
    expect(clock.now().getTime() - firstReadAt.getTime()).toBeGreaterThanOrEqual(60 * 60_000);

    const report = run.report();
    expect(report.expectations.every((expectation) => expectation.outcome === "pass")).toBe(true);
    expect(performance.now() - realStart).toBeLessThan(60_000);
  });

  it("the hub clock never goes back: an earlier tick leaves it where it is", () => {
    let real = 1_000;
    const clock = createLocalHubClock(() => real);
    clock.moveTo(new Date(10_000_000));
    real += 5;
    clock.moveTo(new Date(9_000_000));
    expect(clock.now().getTime()).toBe(10_000_005);
  });
});
