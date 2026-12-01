// Unit tests for the run result rule and expectation checking: FR-013, SIM-RT-07, SIM-RT-08, SIM-PRN-09,
// PD-14, T-UNIT-RES.
import { describe, expect, it } from "vitest";
import { checkExpectations, ExpectationCheckers, type CheckContext } from "../../mocks/scenario-engine/expectation-checkers";
import { computeRunResult } from "../../mocks/scenario-engine/run-report";
import type { EventOutcome, ExpectationResult, RunLogEntry } from "../../mocks/scenario-engine/types";

const event = (stepIndex: number, outcome: EventOutcome, simulatedTime = "2026-12-07T09:00:00+11:00"): RunLogEntry => ({
  simulatedTime, realTime: "2026-12-07T09:00:00+11:00", stepIndex, eventType: "mail.send", target: "test-only-target",
  outcome, requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", personIds: [], itemIds: [],
});
const expectation = (outcome: ExpectationResult["outcome"]): ExpectationResult => ({
  index: 1, kind: "target_received", expected: "x", outcome,
});

describe("F-043 run result rule", () => {
  it("FR-013 gives pass when every event is played and every expectation passes", () => {
    expect(computeRunResult({ events: [event(1, "played")], expectations: [expectation("pass")], state: "finished" })).toBe("pass");
  });

  it("FR-013 fail outranks incomplete outranks pass", () => {
    const events = [event(1, "played"), event(2, "target-not-present")];
    expect(computeRunResult({ events, expectations: [], state: "finished" })).toBe("incomplete");
    expect(computeRunResult({ events, expectations: [expectation("fail")], state: "finished" })).toBe("fail");
    expect(computeRunResult({ events: [event(1, "target-refused"), event(2, "target-not-present")], expectations: [], state: "finished" })).toBe("fail");
    expect(computeRunResult({ events: [event(1, "played")], expectations: [], probe: { result: "fail", probeReportId: "a".repeat(32) }, state: "finished" })).toBe("fail");
  });

  it("FR-013 target-error, not-played and an incomplete probe make the run incomplete", () => {
    expect(computeRunResult({ events: [event(1, "target-error")], expectations: [], state: "finished" })).toBe("incomplete");
    expect(computeRunResult({ events: [event(1, "not-played")], expectations: [], state: "finished" })).toBe("incomplete");
    expect(computeRunResult({ events: [event(1, "played")], expectations: [], probe: { result: "incomplete", probeReportId: "a".repeat(32) }, state: "finished" })).toBe("incomplete");
  });

  it("FR-024 a probe fail or incomplete stops the run passing, whatever a probe_result expectation says", () => {
    const matching = { index: 1, kind: "probe_result" as const, expected: "x", outcome: "pass" as const };
    const probeOf = (result: "fail" | "incomplete") => ({ result, probeReportId: "a".repeat(32) });
    const base = { events: [event(1, "played")], expectations: [matching], state: "finished" as const };
    expect(computeRunResult({ ...base, probe: probeOf("fail") })).toBe("fail");
    expect(computeRunResult({ ...base, probe: probeOf("incomplete") })).toBe("incomplete");
    expect(computeRunResult({ ...base, probe: { result: "pass", probeReportId: "a".repeat(32) } })).toBe("pass");
  });

  it("SIM-RT-07 any not-checked expectation prevents pass", () => {
    expect(computeRunResult({ events: [event(1, "played")], expectations: [expectation("not-checked")], state: "finished" })).toBe("incomplete");
  });

  it("SIM-PRN-09 an abandoned or stopped run is never pass, even when everything played came out right", () => {
    for (const state of ["abandoned", "stopped"] as const) {
      expect(computeRunResult({ events: [event(1, "played")], expectations: [expectation("pass")], state })).toBe("incomplete");
    }
  });
});

function context(overrides: Partial<CheckContext> = {}): CheckContext {
  return {
    steps: [
      { id: "first", index: 1, eventType: "mail.send", simulatedMs: Date.parse("2026-12-07T09:00:00+11:00") },
      { id: "second", index: 2, eventType: "calendar.invite", simulatedMs: Date.parse("2026-12-07T09:03:00+11:00") },
      { id: "third", index: 3, eventType: "mail.send", simulatedMs: Date.parse("2026-12-07T09:10:00+11:00") },
    ],
    events: [event(1, "played", "2026-12-07T09:00:00+11:00"), { ...event(2, "played", "2026-12-07T09:03:00+11:00"), eventType: "calendar.invite" }, event(3, "played", "2026-12-07T09:10:00+11:00")],
    directCallReplies: new Map(),
    state: "finished",
    ...overrides,
  };
}

describe("F-043 expectation checking", () => {
  it("FR-013 an expectation with no registered checker is not-checked with reason checker-not-present", () => {
    const [result] = checkExpectations([{ capture_item_for: "sim.engager01@evo-sim.example" }], context());
    expect(result).toMatchObject({ outcome: "not-checked", reason: "checker-not-present", kind: "capture_item_for" });
  });

  it("FR-013 the F-043 checkers pass and fail on what the run log shows", () => {
    const results = checkExpectations([
      { target_received: { step: "first", event: "mail.send" } },
      { target_received: { step: "first", event: "calendar.end" } },
      { event_outcome: { step: "second", outcome: "played" } },
      { event_outcome: { step: "second", outcome: "target-not-present" } },
    ], context());
    expect(results.map((result) => result.outcome)).toEqual(["pass", "fail", "pass", "fail"]);
    expect(results[0].actual).toMatch(/played/);
  });

  it("FR-013 a registered checker is used, so a later feature can supply capture_item_for", () => {
    const checkers = new ExpectationCheckers();
    checkers.register("capture_item_for", () => ({ outcome: "pass", actual: "PACK-ITEM-001" }));
    const [result] = checkExpectations([{ capture_item_for: "sim.engager01@evo-sim.example" }], context(), checkers);
    expect(result.outcome).toBe("pass");
  });

  it("PD-14 within_minutes is measured in simulated time from after_step", () => {
    const pass = checkExpectations([{ event_outcome: { step: "third", outcome: "played" }, within_minutes: 10, after_step: "first" }], context());
    const fail = checkExpectations([{ event_outcome: { step: "third", outcome: "played" }, within_minutes: 5, after_step: "first" }], context());
    expect(pass[0].outcome).toBe("pass");
    expect(fail[0].outcome).toBe("fail");
  });

  it("PD-14 without after_step the reference is the last step in the file", () => {
    const [result] = checkExpectations([{ event_outcome: { step: "first", outcome: "played" }, within_minutes: 5 }], context());
    expect(result.outcome).toBe("pass");
  });

  it("FR-013 probe_result and direct_call_reply are not-checked with source-not-in-run when the run had no such step", () => {
    const results = checkExpectations([{ probe_result: "pass" }, { direct_call_reply: { step: "first", status: 429 } }], context());
    expect(results.map((result) => result.reason)).toEqual(["source-not-in-run", "source-not-in-run"]);
  });

  it("FR-013 probe_result compares with the run's probe result", () => {
    const withProbe = context({ probe: { result: "incomplete", probeReportId: "b".repeat(32) } });
    expect(checkExpectations([{ probe_result: "incomplete" }], withProbe)[0].outcome).toBe("pass");
    expect(checkExpectations([{ probe_result: "pass" }], withProbe)[0].outcome).toBe("fail");
  });

  it("FR-013 direct_call_reply compares the status and the retry time of the named step", () => {
    const replies = new Map([["first", { status: 429, retryAfter: true }]]);
    const withReply = context({ directCallReplies: replies });
    expect(checkExpectations([{ direct_call_reply: { step: "first", status: 429, retry_after: true } }], withReply)[0].outcome).toBe("pass");
    expect(checkExpectations([{ direct_call_reply: { step: "first", status: 503 } }], withReply)[0].outcome).toBe("fail");
  });

  it("FR-013 a window that had not elapsed when the run was abandoned is not-checked with window-not-elapsed", () => {
    const abandoned = context({
      state: "abandoned",
      events: [event(1, "played"), event(2, "not-played"), event(3, "not-played")],
    });
    const [result] = checkExpectations([{ event_outcome: { step: "third", outcome: "played" }, within_minutes: 30, after_step: "first" }], abandoned);
    expect(result).toMatchObject({ outcome: "not-checked", reason: "window-not-elapsed" });
  });
});
