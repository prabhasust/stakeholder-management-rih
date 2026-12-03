// T064 (TS-RPT-05, TS-ELEV-19, 20, 08, 09): the outcome is derived from the appended steps, and the hub's
// check says who holds an active elevation, with what it opens (FR-001, FR-005, FR-008, NFR-RF-03).
import { describe, expect, it } from "vitest";
import { hasActiveElevation, openedBy } from "../../packages/security-domain/src/elevation/active-check";
import { deriveElevationView } from "../../packages/security-domain/src/elevation/derive-view";
import { createInMemoryElevationRecordStore } from "../support/in-memory-elevation-store";
import { minutesAfterT0, REQUESTER, storeRequest, storeStep } from "../support/elevation-fixtures";

const APPROVER = "STAFF-APPROVER-01";

async function viewAt(minute: number, build: (store: ReturnType<typeof createInMemoryElevationRecordStore>, requestId: string) => Promise<void>) {
  const store = createInMemoryElevationRecordStore();
  const request = await storeRequest(store);
  await build(store, request.requestId);
  return deriveElevationView(request, await store.readSteps(request.requestId), new Date(minutesAfterT0(minute)));
}

const awaiting = async (store: ReturnType<typeof createInMemoryElevationRecordStore>, id: string) => {
  await storeStep(store, id, "requested", 0, { actorId: REQUESTER });
  await storeStep(store, id, "tool_accepted", 0, { toolRequestId: "tool-1" });
};

const approvedAt = async (store: ReturnType<typeof createInMemoryElevationRecordStore>, id: string, minute: number) => {
  await awaiting(store, id);
  await storeStep(store, id, "approved", minute, { actorId: APPROVER, toolDecidedAt: minutesAfterT0(minute) });
  await storeStep(store, id, "started", minute);
};

describe("the outcome is derived from the steps, never stored (data-model.md section 2)", () => {
  it("refused at submission carries the code", async () => {
    const view = await viewAt(1, async (store, id) => {
      await storeStep(store, id, "refused_at_submission", 0, { actorId: REQUESTER, detailCode: "over_maximum" });
    });
    expect(view).toMatchObject({ outcome: "refused_at_submission", refusalCode: "over_maximum" });
    expect(view.actualStart).toBeUndefined();
  });

  it("requested and accepted by the tool is awaiting approval, with no start", async () => {
    const view = await viewAt(5, awaiting);
    expect(view.outcome).toBe("awaiting_approval");
    expect(view.actualStart).toBeUndefined();
    expect(view.approvedEnd).toBeUndefined();
  });

  it("a request that has only been recorded, not yet accepted by the tool, still gives no access", async () => {
    const view = await viewAt(0, async (store, id) => {
      await storeStep(store, id, "requested", 0, { actorId: REQUESTER });
    });
    expect(view.outcome).toBe("awaiting_approval");
  });

  it("approved gives the approver, the start, the approved end and, once reached, the actual end", async () => {
    const duringElevation = await viewAt(30, (store, id) => approvedAt(store, id, 10));
    expect(duringElevation).toMatchObject({
      outcome: "approved",
      approverId: APPROVER,
      actualStart: minutesAfterT0(10),
      approvedEnd: minutesAfterT0(70),
    });
    expect(duringElevation.actualEnd).toBeUndefined();

    const afterElevation = await viewAt(70, (store, id) => approvedAt(store, id, 10));
    expect(afterElevation).toMatchObject({ actualEnd: minutesAfterT0(70), endReason: "expired" });
  });

  it("refused by the approver and refused by the hub carry the approver and the code", async () => {
    const refused = await viewAt(20, async (store, id) => {
      await awaiting(store, id);
      await storeStep(store, id, "refused", 15, { actorId: APPROVER });
    });
    expect(refused).toMatchObject({ outcome: "refused", approverId: APPROVER });

    const refusedByHub = await viewAt(20, async (store, id) => {
      await awaiting(store, id);
      await storeStep(store, id, "approval_refused_by_hub", 15, { actorId: APPROVER, detailCode: "approver_in_support_group" });
    });
    expect(refusedByHub).toMatchObject({ outcome: "approval_refused_by_hub", refusalCode: "approver_in_support_group", approverId: APPROVER });
  });

  it("an early end is the actual end, with its reason", async () => {
    const view = await viewAt(30, async (store, id) => {
      await approvedAt(store, id, 10);
      await storeStep(store, id, "ended_early", 25, { actorId: REQUESTER });
    });
    expect(view).toMatchObject({ outcome: "approved", actualEnd: minutesAfterT0(25), endReason: "ended_early", removalOutcome: "done" });
  });

  it("a failed removal is reported, and the elevation still ended at its approved end", async () => {
    const view = await viewAt(71, async (store, id) => {
      await approvedAt(store, id, 10);
      await storeStep(store, id, "ended", 70);
      await storeStep(store, id, "removal_failed", 70);
    });
    expect(view).toMatchObject({ actualEnd: minutesAfterT0(70), endReason: "expired", removalOutcome: "failed" });
  });
});

describe("the first terminal step wins; a later one stays on record (P-14)", () => {
  it("lapsed, then a late approval refused by the hub: the outcome stays lapsed and both steps are kept", async () => {
    const store = createInMemoryElevationRecordStore();
    const request = await storeRequest(store);
    await awaiting(store, request.requestId);
    await storeStep(store, request.requestId, "lapsed", 60);
    await storeStep(store, request.requestId, "approval_refused_by_hub", 61, { actorId: APPROVER, detailCode: "approval_after_lapse" });

    const steps = await store.readSteps(request.requestId);
    const view = deriveElevationView(request, steps, new Date(minutesAfterT0(62)));
    expect(view.outcome).toBe("lapsed");
    expect(view.refusalCode).toBeUndefined();
    expect(steps.map((step) => step.step)).toContain("approval_refused_by_hub");
  });

  it("goes by the time of the step, not the order it was appended", async () => {
    const view = await viewAt(70, async (store, id) => {
      await awaiting(store, id);
      await storeStep(store, id, "approval_refused_by_hub", 61, { actorId: APPROVER, detailCode: "approval_after_lapse" });
      await storeStep(store, id, "lapsed", 60);
    });
    expect(view.outcome).toBe("lapsed");
  });
});

describe("hasActiveElevation: yes only for an approved elevation inside its window (FR-001, US1-1, US1-19)", () => {
  async function storeWithApproval(minute = 10, overrides = {}) {
    const store = createInMemoryElevationRecordStore();
    const request = await storeRequest(store, overrides);
    await approvedAt(store, request.requestId, minute);
    return { store, request };
  }
  const at = (minute: number) => new Date(minutesAfterT0(minute));

  it("a person with no elevation is not active and opens nothing (US1-1)", async () => {
    const store = createInMemoryElevationRecordStore();
    expect(await hasActiveElevation(store, REQUESTER, at(0))).toEqual({ active: false, scopes: [], levels: [] });
  });

  it("is active from the approval to the approved end, carrying exactly what the role opened (US1-19)", async () => {
    const { store } = await storeWithApproval(10);
    const expected = { active: true, scopes: ["placeholder-scope-a"], levels: ["general", "sensitive"] };
    expect(await hasActiveElevation(store, REQUESTER, at(10))).toEqual(expected);
    expect(await hasActiveElevation(store, REQUESTER, at(69))).toEqual(expected);
  });

  it("is not active before the approval, and answers no at the approved end", async () => {
    const { store } = await storeWithApproval(10);
    expect((await hasActiveElevation(store, REQUESTER, at(9))).active).toBe(false);
    expect(await hasActiveElevation(store, REQUESTER, at(70))).toEqual({ active: false, scopes: [], levels: [] });
  });

  it("answers no at the approved end even when the tool failed to remove the access (US1-9, NFR-SEC-A05)", async () => {
    const { store, request } = await storeWithApproval(10);
    await storeStep(store, request.requestId, "removal_failed", 70);
    expect((await hasActiveElevation(store, REQUESTER, at(70))).active).toBe(false);
    expect((await hasActiveElevation(store, REQUESTER, at(500))).active).toBe(false);
  });

  it("answers no from the moment of an early end (US1-10)", async () => {
    const { store, request } = await storeWithApproval(10);
    await storeStep(store, request.requestId, "ended_early", 30, { actorId: REQUESTER });
    expect((await hasActiveElevation(store, REQUESTER, at(29))).active).toBe(true);
    expect((await hasActiveElevation(store, REQUESTER, at(30))).active).toBe(false);
  });

  it("is not active for a request that was refused, refused by the hub, lapsed or is still waiting", async () => {
    const store = createInMemoryElevationRecordStore();
    for (const terminal of ["refused", "approval_refused_by_hub", "lapsed"] as const) {
      const request = await storeRequest(store);
      await awaiting(store, request.requestId);
      await storeStep(store, request.requestId, terminal, 5, { actorId: APPROVER });
    }
    const waiting = await storeRequest(store);
    await awaiting(store, waiting.requestId);
    expect(await hasActiveElevation(store, REQUESTER, at(6))).toEqual({ active: false, scopes: [], levels: [] });
  });

  it("another person's elevation does not make this person active", async () => {
    const { store } = await storeWithApproval(10, { requesterId: "STAFF-UST-SUPPORT-02" });
    expect((await hasActiveElevation(store, REQUESTER, at(20))).active).toBe(false);
    expect((await hasActiveElevation(store, "STAFF-UST-SUPPORT-02", at(20))).active).toBe(true);
  });

  it("two overlapping elevations carry the union of what both open (P-05)", async () => {
    const store = createInMemoryElevationRecordStore();
    const first = await storeRequest(store, { scopesOpened: ["scope-1", "scope-2"], levelsOpened: ["general"] });
    await approvedAt(store, first.requestId, 10);
    const second = await storeRequest(store, { scopesOpened: ["scope-2", "scope-3"], levelsOpened: ["restricted"] });
    await approvedAt(store, second.requestId, 20);

    expect(await hasActiveElevation(store, REQUESTER, at(30))).toEqual({
      active: true,
      scopes: ["scope-1", "scope-2", "scope-3"],
      levels: ["general", "restricted"],
    });
    // After the first one ends only the second is left.
    expect(await hasActiveElevation(store, REQUESTER, at(75))).toEqual({ active: true, scopes: ["scope-2", "scope-3"], levels: ["restricted"] });
  });
});

describe("openedBy is the union as a function of its own", () => {
  it("is empty for none, and each scope and level once, in a fixed order, for several", () => {
    expect(openedBy([])).toEqual({ scopes: [], levels: [] });
    expect(
      openedBy([
        { scopesOpened: ["b", "a"], levelsOpened: ["restricted", "general"] },
        { scopesOpened: ["a", "c"], levelsOpened: ["general"] },
      ]),
    ).toEqual({ scopes: ["a", "b", "c"], levels: ["general", "restricted"] });
  });
});
