// T067 (FS-ACC-10; TS-ELEV-01, 02, 04, 06, 07, 08, 09, 10, 16, 18; TS-EVT-04): every way an elevation can go, played against the
// privileged access mock and the monitoring mock, with the hub's own record and the hub's own check in between.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hasActiveElevation } from "../../packages/security-domain/src/elevation/active-check";
import { endElevationEarly } from "../../packages/security-domain/src/elevation/end-early";
import { queuedEvents, REQUESTER } from "../support/elevation-fixtures";
import { APPROVER, createElevationWorld, type ElevationWorld, validBody } from "../support/elevation-world";

let world: ElevationWorld;
beforeEach(async () => {
  world = await createElevationWorld();
});
afterEach(async () => {
  await world.stop();
});

async function submitted(): Promise<string> {
  const outcome = await world.submit();
  if (outcome.kind !== "accepted") throw new Error(`The request was not accepted: ${outcome.kind}`);
  return outcome.requestId;
}

const active = async () => hasActiveElevation(world.deps.store, REQUESTER, world.clock.now());
const stepsOf = async (requestId: string) => (await world.deps.store.readSteps(requestId)).map((step) => step.step);
const detailsReceived = async () => (await world.received()).map((event) => event.detail);

describe("no approval, no access (US1-1, US1-2)", () => {
  it("a person with nothing approved is not active", async () => {
    expect(await active()).toEqual({ active: false, scopes: [], levels: [] });
  });

  it("submitting gives awaiting_approval, no access, and one requested event at the monitoring mock", async () => {
    const requestId = await submitted();
    await world.reconcile();
    await world.dispatch();

    expect((await world.view(requestId)).outcome).toBe("awaiting_approval");
    expect((await active()).active).toBe(false);
    expect(await detailsReceived()).toEqual(["step=requested"]);
  });
});

describe("approval starts access at the approval time (US1-4)", () => {
  it("starts at the approval time, ends 60 minutes later, adds the group, and raises one privilege-elevation alert", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    expect((await world.approve(requestId, APPROVER)).status).toBe(200);
    await world.reconcile();
    await world.dispatch();

    const view = await world.view(requestId);
    expect(view).toMatchObject({ outcome: "approved", approverId: APPROVER, actualStart: "2026-12-01T09:10:00.000Z", approvedEnd: "2026-12-01T10:10:00.000Z" });
    expect(await active()).toEqual({ active: true, scopes: ["placeholder-scope-a"], levels: ["general", "sensitive"] });
    expect((await world.pamStatus()).supportGroupMembersNow).toContain(REQUESTER);
    expect(await detailsReceived()).toEqual(["step=requested", "step=approved", "step=started"]);
    expect((await world.alerts()).map((alert) => alert.rule)).toEqual(["privilege_elevation"]);
  });

  it("records the tool's own timestamp as evidence on the approval step", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();

    const approved = (await world.deps.store.readSteps(requestId)).find((step) => step.step === "approved");
    expect(approved).toMatchObject({ at: "2026-12-01T09:10:00.000Z", toolDecidedAt: "2026-12-01T09:10:00.000Z", actorId: APPROVER });
  });

  it("a second reconcile changes nothing and sends nothing more", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();
    const stepsAfterFirst = await stepsOf(requestId);
    await world.reconcile();
    await world.dispatch();

    expect(await stepsOf(requestId)).toEqual(stepsAfterFirst);
    expect(await detailsReceived()).toHaveLength(3);
  });
});

describe("refusal, lapse, expiry, failed removal and early end", () => {
  it("a client approver's refusal gives no access, and the refusal is sent (US1-6)", async () => {
    const requestId = await submitted();
    world.goToMinute(5);
    expect((await world.deny(requestId, APPROVER)).status).toBe(200);
    await world.reconcile();
    await world.dispatch();

    expect((await world.view(requestId)).outcome).toBe("refused");
    expect((await active()).active).toBe(false);
    const events = await world.received();
    expect(events.map((event) => event.detail)).toEqual(["step=requested", "step=refused"]);
    expect(events[1]).toMatchObject({ user: APPROVER, result: "denied" });
  });

  it("with no approval the request lapses at minute M, never gives access, and the lapse is sent (US1-7)", async () => {
    await world.setPamFault("approval_never_arrives");
    const requestId = await submitted();
    await world.approve(requestId, APPROVER);

    world.goToMinute(59);
    await world.reconcile();
    expect((await world.view(requestId)).outcome).toBe("awaiting_approval");

    world.goToMinute(60);
    await world.reconcile();
    await world.dispatch();
    expect((await world.view(requestId)).outcome).toBe("lapsed");
    expect((await active()).active).toBe(false);
    expect(await detailsReceived()).toEqual(["step=requested", "step=lapsed"]);
  });

  it("at the approved end the check answers no, the end is sent, and the status page shows the start and the end (US1-8)", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();

    world.goToMinute(69);
    expect((await active()).active).toBe(true);
    world.goToMinute(70);
    expect((await active()).active).toBe(false);
    await world.reconcile();
    await world.dispatch();

    expect(await stepsOf(requestId)).toEqual(["requested", "tool_accepted", "approved", "started", "ended"]);
    expect(await detailsReceived()).toEqual(["step=requested", "step=approved", "step=started", "step=ended"]);
    const [elevation] = (await world.siemStatus()).elevations;
    expect(elevation).toMatchObject({ elevationRequestId: requestId, startedAt: "2026-12-01T09:10:00.000Z", endedAt: "2026-12-01T10:10:00.000Z" });
    expect((await world.pamStatus()).supportGroupMembersNow).toEqual([]);
  });

  it("when removal fails the check still answers no at the approved end, and the failure is sent (US1-9)", async () => {
    await world.setPamFault("removal_fails");
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();

    world.goToMinute(70);
    await world.reconcile();
    await world.dispatch();

    expect((await active()).active).toBe(false);
    expect((await world.view(requestId)).removalOutcome).toBe("failed");
    expect(await detailsReceived()).toEqual(["step=requested", "step=approved", "step=started", "step=ended", "step=removal_failed"]);
    expect((await world.pamStatus()).supportGroupMembersNow).toContain(REQUESTER);
  });

  it("an early end answers no from that moment, ends it in the tool, and is sent (US1-10)", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();

    world.goToMinute(25);
    expect(await endElevationEarly(world.deps, world.pam, requestId, REQUESTER)).toEqual({ kind: "ended" });
    expect((await active()).active).toBe(false);
    await world.dispatch();

    expect(await detailsReceived()).toEqual(["step=requested", "step=approved", "step=started", "step=ended_early"]);
    expect((await world.pamStatus()).supportGroupMembersNow).toEqual([]);
    await world.reconcile();
    expect(await stepsOf(requestId)).not.toContain("ended");
  });

  it("an early end by someone other than the requester, or of a request that is not active, changes nothing", async () => {
    const requestId = await submitted();
    expect(await endElevationEarly(world.deps, world.pam, requestId, REQUESTER)).toEqual({ kind: "not_active" });
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();
    expect(await endElevationEarly(world.deps, world.pam, requestId, "STAFF-UST-SUPPORT-02")).toEqual({ kind: "not_found" });
    expect(await endElevationEarly(world.deps, world.pam, "00000000-0000-4000-8000-ffffffffffff", REQUESTER)).toEqual({ kind: "not_found" });
    expect((await active()).active).toBe(true);
  });

  it("when the tool cannot end it, the check still answers no and the failed removal is sent", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();
    await world.setToolFault("down");

    world.goToMinute(25);
    expect(await endElevationEarly(world.deps, world.pam, requestId, REQUESTER)).toEqual({ kind: "ended" });
    expect((await active()).active).toBe(false);
    expect(await stepsOf(requestId)).toEqual(["requested", "tool_accepted", "approved", "started", "ended_early", "removal_failed"]);
  });
});

describe("the monitoring mock is down at approval (US1-16, D-Q9)", () => {
  it("the elevation still starts, and every event arrives once after recovery, none lost", async () => {
    const requestId = await submitted();
    await world.setSiemFault("down");
    await world.dispatch(); // the request event cannot be delivered
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();
    await world.dispatch();

    expect((await world.view(requestId)).outcome).toBe("approved");
    expect((await active()).active).toBe(true);
    expect(await stepsOf(requestId)).toEqual(["requested", "tool_accepted", "approved", "started"]);

    await world.setSiemFault("none");
    world.goToMinute(11);
    await world.dispatch();
    expect(await detailsReceived()).toEqual(["step=requested", "step=approved", "step=started"]);
    expect(await queuedEvents(world.deps.outbox)).toEqual([]);
  });
});

describe("a full lifecycle (US1-18)", () => {
  it("sends each step once, with the hub as the source, nothing from the privileged access mock, and one alert", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();
    world.goToMinute(70);
    await world.reconcile();
    await world.dispatch();
    await world.dispatch();
    await world.reconcile();
    await world.dispatch();

    const events = await world.received();
    expect(events.map((event) => event.detail)).toEqual(["step=requested", "step=approved", "step=started", "step=ended"]);
    expect(events.every((event) => event.source === "srih-hub" && event.type === "privilege.elevated")).toBe(true);
    expect(events.every((event) => event.record.table === "srih_elevationrequest" && event.record.id === requestId)).toBe(true);
    expect((await world.alerts()).map((alert) => alert.rule)).toEqual(["privilege_elevation"]);
  });

  it("no event carries the reason", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    await world.reconcile();
    await world.dispatch();

    expect(JSON.stringify(await world.received())).not.toContain(validBody.reason);
    expect(JSON.stringify(await world.received())).not.toContain("overnight");
  });
});
