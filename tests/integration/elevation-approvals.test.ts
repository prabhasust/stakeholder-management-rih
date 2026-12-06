// T068 (TS-APPR-01 to 05 integration, TS-ELEV-15): the hub does not trust the tool's own approval check (D-APR).
// With the tool's check switched off, the mock lets every approval through, and the hub still refuses each bad one
// by its own rules and its own clock, starts nothing, and sends the refusal to the monitoring mock.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hasActiveElevation } from "../../packages/security-domain/src/elevation/active-check";
import { REQUESTER } from "../support/elevation-fixtures";
import { APPROVER, APPROVER_IN_BOTH, createElevationWorld, type ElevationWorld, OUTSIDER, SUPPORT_MEMBER } from "../support/elevation-world";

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

const active = async (minute?: number) => {
  if (minute !== undefined) world.goToMinute(minute);
  return (await hasActiveElevation(world.deps.store, REQUESTER, world.clock.now())).active;
};

describe("approvals the tool lets through and the hub refuses (US1-5, US1-13, US1-15)", () => {
  beforeEach(async () => {
    await world.setPamFault("approval_check_off");
  });

  it.each([
    ["a support group member", SUPPORT_MEMBER, 10, "approver_in_support_group"],
    ["a member of both groups", APPROVER_IN_BOTH, 10, "approver_in_support_group"],
    ["the requester approving their own request", REQUESTER, 10, "approver_is_requester"],
    ["someone outside the approver group", OUTSIDER, 10, "approver_not_in_approver_group"],
    ["a valid approver, but read at minute 61", APPROVER, 61, "approval_after_lapse"],
  ])("%s: the hub refuses, starts nothing and sends the refusal", async (_name, approverId, minute, code) => {
    const requestId = await submitted();
    world.goToMinute(minute);
    const reply = await world.approve(requestId, approverId);
    expect(reply.status).toBe(200); // the tool let it through
    expect(reply.body.state).toBe("approved");

    await world.reconcile();
    await world.dispatch();

    const view = await world.view(requestId);
    expect(view).toMatchObject({ outcome: "approval_refused_by_hub", refusalCode: code, approverId });
    expect(view.actualStart).toBeUndefined();
    expect(await active()).toBe(false);

    const steps = (await world.deps.store.readSteps(requestId)).map((step) => step.step);
    expect(steps).toEqual(["requested", "tool_accepted", "approval_refused_by_hub"]);
    const received = await world.received();
    expect(received.map((event) => event.detail)).toEqual(["step=requested", `step=approval_refused_by_hub;refusal=${code}`]);
    expect(received[1]).toMatchObject({ user: approverId, type: "privilege.elevated", result: "denied" });
    expect((await world.alerts()).filter((alert) => alert.rule === "privilege_elevation")).toEqual([]);
  });

  it("keeps the tool's timestamp on the refusal as evidence", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, SUPPORT_MEMBER);
    await world.reconcile();
    const refusal = (await world.deps.store.readSteps(requestId)).find((step) => step.step === "approval_refused_by_hub");
    expect(refusal?.toolDecidedAt).toBe("2026-12-01T09:10:00.000Z");
  });

  it("a refused approval is recorded and sent once, however many times the hub reads it", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, SUPPORT_MEMBER);
    await world.reconcile();
    await world.reconcile();
    await world.dispatch();
    expect((await world.received()).filter((event) => event.detail.startsWith("step=approval_refused_by_hub"))).toHaveLength(1);
  });
});

describe("the window of a 60 minute request submitted at minute 0 (US1-15, FR-004)", () => {
  it("approved at minute 50: active from minute 50 to minute 110", async () => {
    const requestId = await submitted();
    world.goToMinute(50);
    expect((await world.approve(requestId, APPROVER)).status).toBe(200);
    await world.reconcile();

    expect(await active(49)).toBe(false);
    expect(await active(50)).toBe(true);
    expect(await active(109)).toBe(true);
    expect(await active(110)).toBe(false);
    expect(await world.view(requestId)).toMatchObject({ actualStart: "2026-12-01T09:50:00.000Z", approvedEnd: "2026-12-01T10:50:00.000Z" });
  });

  it("approved in the last whole minute (59): active from 59 to 119, which is 2M - 1, and never beyond", async () => {
    const requestId = await submitted();
    world.goToMinute(59);
    await world.approve(requestId, APPROVER);
    await world.reconcile();

    expect(await active(59)).toBe(true);
    expect(await active(118)).toBe(true);
    expect(await active(119)).toBe(false);
    expect(await active(500)).toBe(false);
  });

  it.each([60, 61])("an approval at minute %s: the tool refuses it, the request lapses, and no access is given", async (minute) => {
    const requestId = await submitted();
    world.goToMinute(minute);
    const reply = await world.approve(requestId, APPROVER);
    expect(reply.status).toBe(403);
    expect(reply.body.type).toBe("approval_after_lapse");

    await world.reconcile();
    expect((await world.view(requestId)).outcome).toBe("lapsed");
    expect(await active()).toBe(false);
  });

  it("an approval the tool took in time is still refused when the hub reads it only at minute 61, by the hub's own clock", async () => {
    const requestId = await submitted();
    world.goToMinute(59);
    expect((await world.approve(requestId, APPROVER)).status).toBe(200);

    world.goToMinute(61);
    await world.reconcile();
    expect(await world.view(requestId)).toMatchObject({ outcome: "approval_refused_by_hub", refusalCode: "approval_after_lapse" });
    expect(await active()).toBe(false);
  });
});

describe("the approver's group membership is read from the tool, not assumed", () => {
  it("an approval whose approver groups the tool does not report gives no access", async () => {
    const requestId = await submitted();
    world.goToMinute(10);
    await world.approve(requestId, APPROVER);
    // Settings that name a different approver group than the tool reports: nobody the tool lists is an approver.
    const outcome = await world.reconcileWithGroups({ approverGroupId: "some-other-group", supportGroupId: "placeholder-ust-support" });
    expect(outcome.refused).toBe(1);
    expect(await world.view(requestId)).toMatchObject({ outcome: "approval_refused_by_hub", refusalCode: "approver_not_in_approver_group" });
    expect(await active()).toBe(false);
  });
});
