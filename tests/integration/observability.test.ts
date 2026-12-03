// T108 (FR-023, SIM-MCK-12, NFR-INT-03): each job run and each connector call leaves a record of the target, the
// operation, the outcome, the duration, the retry count and an identifier to follow it by, and never the payload,
// the reason text or a key. A batch the hub has to hold is reported to the run team without event content.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readRequestLog } from "../support/conformance-harness";
import { APPROVER, createElevationWorld, type ElevationWorld, validBody } from "../support/elevation-world";

let world: ElevationWorld;
beforeEach(async () => {
  world = await createElevationWorld();
});
afterEach(async () => {
  await world.stop();
});

const MARKER = "SYNTHETIC-REASON-MARKER";

async function playOneElevation(): Promise<void> {
  const outcome = await world.submit({ ...validBody, reason: `Fix the nightly job ${MARKER}` });
  if (outcome.kind !== "accepted") throw new Error("not accepted");
  world.goToMinute(10);
  await world.approve(outcome.requestId, APPROVER);
  await world.reconcile();
  await world.dispatch();
  world.goToMinute(70);
  await world.reconcile();
  await world.dispatch();
}

describe("job runs", () => {
  it("each run of the reconcile job and the dispatch job logs its name, outcome, duration, retry count and an identifier", async () => {
    await playOneElevation();

    expect(world.logs.length).toBeGreaterThanOrEqual(4);
    for (const record of world.logs) {
      expect(record).toMatchObject({
        job: expect.stringMatching(/^(reconcile-elevations|dispatch-security-events)$/),
        operation: expect.any(String),
        outcome: expect.stringMatching(/^(ok|partial|waiting|held)$/),
        durationMilliseconds: expect.any(Number),
        retryCount: expect.any(Number),
        correlationIdentifier: expect.stringMatching(/^[0-9a-f-]{36}$/),
      });
    }
    expect(new Set(world.logs.map((record) => record.correlationIdentifier)).size).toBe(world.logs.length);
  });

  it("a run that could not read the tool says partial, and says how many calls failed", async () => {
    await world.setToolFault("down");
    await world.reconcile();
    const record = world.logs.find((entry) => entry.job === "reconcile-elevations");
    expect(record).toMatchObject({ outcome: "partial", counts: { feedsFailed: 2 } });
  });

  it("no log holds the reason, a key, an event's content or a person's name", async () => {
    await playOneElevation();
    const everything = JSON.stringify([world.logs, world.pam.diagnostics(), world.siem.diagnostics()]);

    expect(everything).not.toContain(MARKER);
    expect(everything).not.toContain(world.pamRun.bearer);
    expect(everything).not.toContain(world.siemRun.bearer);
    expect(everything).not.toContain("STAFF-");
    expect(everything).not.toContain("step=");
  });
});

describe("connector calls", () => {
  it("each call is recorded with target, operation, outcome, duration, retry count and the request identifier", async () => {
    await playOneElevation();

    for (const diagnostic of [...world.pam.diagnostics(), ...world.siem.diagnostics()]) {
      expect(diagnostic).toMatchObject({
        target: expect.stringMatching(/^SYS-01[12]$/),
        operation: expect.any(String),
        outcome: expect.any(String),
        durationMilliseconds: expect.any(Number),
        retryCount: expect.any(Number),
        requestIdentifier: expect.stringMatching(/^[0-9a-f-]{36}$/),
      });
    }
    const operations = new Set(world.pam.diagnostics().map((diagnostic) => diagnostic.operation));
    expect(operations).toContain("createRequest");
    expect(operations).toContain("readRequest");
  });

  it("the request identifier a call logs is the one the mock saw", async () => {
    await playOneElevation();
    const seen = (await readRequestLog(world.baseUrl, world.pamRun)).map((entry) => entry.requestIdentifier);
    expect(world.pam.diagnostics().length).toBeGreaterThan(0);
    for (const diagnostic of world.pam.diagnostics()) expect(seen).toContain(diagnostic.requestIdentifier);
  });
});

describe("a batch the hub holds", () => {
  it("is reported to the run team with the category and the count, and no event content", async () => {
    await world.submit({ ...validBody, reason: `Fix the nightly job ${MARKER}` });
    await world.setSiemFault("bad_data");
    await world.dispatch();

    expect(world.runTeamMessages).toHaveLength(1);
    expect(world.runTeamMessages[0]).toMatch(/held 1 events \(bad_data\)/);
    expect(world.runTeamMessages[0]).not.toContain(MARKER);
    expect(world.runTeamMessages[0]).not.toContain("STAFF-");
    expect(world.logs.at(-1)).toMatchObject({ job: "dispatch-security-events", outcome: "held", counts: { held: 1 } });
  });
});
