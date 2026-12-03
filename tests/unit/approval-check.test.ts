// T063 (TS-APPR-01 to 06): the hub checks every approval it reads, on its own clock (FR-003, FR-004, D-APR, D-CLK).
import { describe, expect, it } from "vitest";
import { checkApproval, elevationWindow } from "../../packages/security-domain/src/elevation/approval-check";

const SUBMITTED = new Date("2026-12-01T09:00:00.000Z");
const MINUTES = 60;
const groups = { approverGroupId: "approvers", supportGroupId: "support" };

function atMinute(minutes: number): Date {
  return new Date(SUBMITTED.getTime() + minutes * 60_000);
}

function approval(overrides: Partial<Parameters<typeof checkApproval>[0]> = {}): Parameters<typeof checkApproval>[0] {
  return {
    requesterId: "requester-1",
    approverId: "approver-1",
    approverGroups: ["approvers"],
    submittedAt: SUBMITTED,
    requestedMinutes: MINUTES,
    ...overrides,
  };
}

describe("who may approve (US1-5, US1-13)", () => {
  it("accepts a member of the approver group who is not in the support group and is not the requester", () => {
    expect(checkApproval(approval(), groups, atMinute(10))).toEqual({ ok: true });
  });

  it("refuses a support group member", () => {
    expect(checkApproval(approval({ approverGroups: ["support"] }), groups, atMinute(10)))
      .toEqual({ ok: false, refusal: "approver_in_support_group" });
  });

  it("refuses a member of both groups, because the support group wins", () => {
    expect(checkApproval(approval({ approverGroups: ["approvers", "support"] }), groups, atMinute(10)))
      .toEqual({ ok: false, refusal: "approver_in_support_group" });
  });

  it("refuses the requester approving their own request, even when they are in the support group", () => {
    const own = approval({ approverId: "requester-1", approverGroups: ["support", "approvers"] });
    expect(checkApproval(own, groups, atMinute(10))).toEqual({ ok: false, refusal: "approver_is_requester" });
  });

  it("refuses an approver outside the approver group", () => {
    expect(checkApproval(approval({ approverGroups: [] }), groups, atMinute(10)))
      .toEqual({ ok: false, refusal: "approver_not_in_approver_group" });
    expect(checkApproval(approval({ approverGroups: ["other-group"] }), groups, atMinute(10)))
      .toEqual({ ok: false, refusal: "approver_not_in_approver_group" });
  });

  it("fails closed when no approver group is set: nobody can approve", () => {
    expect(checkApproval(approval(), { supportGroupId: "support" }, atMinute(10)))
      .toEqual({ ok: false, refusal: "approver_not_in_approver_group" });
  });
});

describe("when an approval may arrive: S <= A < S + M, by the hub's clock (D-LAPSE, D-CLK)", () => {
  it("accepts an approval at submission and up to the last instant before S + M", () => {
    expect(checkApproval(approval(), groups, atMinute(0)).ok).toBe(true);
    expect(checkApproval(approval(), groups, atMinute(50)).ok).toBe(true);
    expect(checkApproval(approval(), groups, new Date(atMinute(MINUTES).getTime() - 1)).ok).toBe(true);
  });

  it.each([60, 61, 600])("refuses an approval that arrives at minute %s, which is at or after S + M", (minute) => {
    expect(checkApproval(approval(), groups, atMinute(minute))).toEqual({ ok: false, refusal: "approval_after_lapse" });
  });

  it("the tool's own time is evidence only: an early tool timestamp does not make a late arrival acceptable", () => {
    const withEarlyToolTime = approval({ toolDecidedAt: atMinute(5).toISOString() });
    expect(checkApproval(withEarlyToolTime, groups, atMinute(61))).toEqual({ ok: false, refusal: "approval_after_lapse" });
  });

  it("the tool's own time does not refuse an approval the hub read in time", () => {
    const withLateToolTime = approval({ toolDecidedAt: atMinute(90).toISOString() });
    expect(checkApproval(withLateToolTime, groups, atMinute(30)).ok).toBe(true);
  });

  it("an arrival before submission cannot happen with one clock, and fails closed", () => {
    expect(checkApproval(approval(), groups, atMinute(-1)).ok).toBe(false);
  });
});

describe("the access window runs from the approval to the approval plus M (US1-15)", () => {
  it("approved at minute 50 of a 60 minute request: active from minute 50 to minute 110", () => {
    const window = elevationWindow(atMinute(50), MINUTES);
    expect(window.start).toEqual(atMinute(50));
    expect(window.end).toEqual(atMinute(110));
  });

  it("approved in the last whole minute (59): active 59 to 119, which is 2M - 1 after submission and never beyond", () => {
    const window = elevationWindow(atMinute(59), MINUTES);
    expect(window.end).toEqual(atMinute(119));
    expect((window.end.getTime() - SUBMITTED.getTime()) / 60_000).toBe(2 * MINUTES - 1);
  });
});
