// F-042 T029 (T-FLT-01 to T-FLT-03, T-RATE-01; FR-014, FR-021, NFR-INT-03, NFR-AVL-11, NFR-PERF-10, SIM-CON-05): the rules the three
// wider-backend connectors share, tested on the guard itself with a stand-in `send`: attempts, time-outs, Retry-After, the breaker
// and the per-user limiter. The connectors' own use of them is in tests/integration/wider-backends-faults.test.ts.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createWiderGuard, WIDER_LIMITS, widerLimitsWithLowerValues } from "../../connectors/shared/wider-guard";
import { categoryOfResponse, type WiderResponse } from "../../connectors/shared/wider-backend";

afterEach(() => { vi.useRealTimers(); });

const reply = (status: number, headers: Record<string, string> = {}): WiderResponse => ({ kind: "reply", status, headers, body: "{}" });
const OK = reply(200);
const DOWN = reply(503);
const THROTTLED = (seconds: number) => reply(429, { "retry-after": String(seconds) });
const FAST = { backOffMilliseconds: 1, breakerOpenMilliseconds: 200 };

/** A `send` that answers from a list, then repeats the last answer, and counts its calls and the time it was given. */
function sender(...answers: WiderResponse[]) {
  const seen = { calls: 0, timeouts: [] as number[] };
  return {
    seen,
    send: async (timeout: number): Promise<WiderResponse> => { seen.calls += 1; seen.timeouts.push(timeout); return answers[Math.min(seen.calls, answers.length) - 1]; },
  };
}
const call = (guard: ReturnType<typeof createWiderGuard>, send: (timeout: number) => Promise<WiderResponse>, extra: { user?: string; callLimits?: { maxAttempts?: number; timeoutMilliseconds?: number } } = {}) =>
  guard.run({ operation: "load", user: extra.user ?? "user-1", startedAt: Date.now(), callLimits: extra.callLimits, failureOf: categoryOfResponse, send });

describe("the approved limits (DEC-F042-08)", () => {
  it("are 8,000 ms an attempt, 2 retries, 500 ms back-off, a 30,000 ms budget and a breaker of 5 failures open for 30,000 ms", () => {
    expect(WIDER_LIMITS).toEqual({ attemptTimeoutMilliseconds: 8000, callBudgetMilliseconds: 30000, retryLimit: 2, backOffMilliseconds: 500, breakerFailureThreshold: 5, breakerOpenMilliseconds: 30000 });
  });
  it("can be lowered by a test and never raised", () => {
    expect(widerLimitsWithLowerValues({ retryLimit: 0, attemptTimeoutMilliseconds: 50 })).toMatchObject({ retryLimit: 0, attemptTimeoutMilliseconds: 50 });
    expect(widerLimitsWithLowerValues({ retryLimit: 9, attemptTimeoutMilliseconds: 99_999, breakerFailureThreshold: 50 })).toEqual(WIDER_LIMITS);
  });
});

describe("T-FLT-01 throttled", () => {
  it("waits at least Retry-After before the next attempt, and the work is done once", async () => {
    vi.useFakeTimers();
    const { send, seen } = sender(THROTTLED(2), OK);
    const guard = createWiderGuard();
    const started = Date.now();
    const pending = call(guard, send);
    await vi.advanceTimersByTimeAsync(1999);
    expect(seen.calls).toBe(1);
    await vi.advanceTimersByTimeAsync(1500);
    const outcome = await pending;
    expect(outcome.ok && outcome.response).toEqual(OK);
    expect(outcome.ok && outcome.retryCount).toBe(1);
    expect(seen.calls).toBe(2);
    expect(Date.now() - started).toBeGreaterThanOrEqual(2000);
  });

  it("is throttled, never success, when the retries run out", async () => {
    const { send, seen } = sender(THROTTLED(0.001 as never));
    const outcome = await call(createWiderGuard({ lowerLimits: FAST }), send);
    expect(outcome.ok).toBe(false);
    expect(!outcome.ok && outcome.failure.error.category).toBe("throttled");
    expect(seen.calls).toBe(3);
  });

  it("is throttled with the retry time, and no wait, when Retry-After is longer than the budget", async () => {
    const { send, seen } = sender(THROTTLED(120));
    const outcome = await call(createWiderGuard(), send);
    expect(!outcome.ok && outcome.failure.error).toMatchObject({ category: "throttled", retryAfterMilliseconds: 120_000 });
    expect(seen.calls).toBe(1);
  });
});

describe("T-FLT-02 slow", () => {
  it("gives each attempt the 8,000 ms limit, and with maxAttempts 1 and 1,000 ms sends exactly one request cut off at 1,000", async () => {
    const plain = sender({ kind: "timeout" });
    await call(createWiderGuard({ lowerLimits: FAST }), plain.send);
    expect(plain.seen.timeouts).toEqual([8000, 8000, 8000]);

    const tight = sender({ kind: "timeout" });
    const outcome = await call(createWiderGuard({ lowerLimits: FAST }), tight.send, { callLimits: { maxAttempts: 1, timeoutMilliseconds: 1000 } });
    expect(tight.seen).toEqual({ calls: 1, timeouts: [1000] });
    expect(!outcome.ok && outcome.failure.error.category).toBe("timeout");
  });

  it("can only tighten: a caller asking for 20,000 ms and 9 attempts still gets 8,000 ms and 3 attempts", async () => {
    const wide = sender({ kind: "timeout" });
    await call(createWiderGuard({ lowerLimits: FAST }), wide.send, { callLimits: { maxAttempts: 9, timeoutMilliseconds: 20_000 } });
    expect(wide.seen).toEqual({ calls: 3, timeouts: [8000, 8000, 8000] });
  });
});

describe("T-FLT-03 down", () => {
  it("opens on the 5th failed call, which carries BREAKER-OPENED; the next is BREAKER-OPEN and sends no request", async () => {
    const { send, seen } = sender(DOWN);
    const guard = createWiderGuard({ lowerLimits: { ...FAST, retryLimit: 0 } });
    const answers = [];
    for (let n = 0; n < 5; n += 1) answers.push(await call(guard, send));
    expect(answers.map((outcome) => !outcome.ok && outcome.failure.error.ruleId)).toEqual([undefined, undefined, undefined, undefined, "BREAKER-OPENED"]);
    expect(seen.calls).toBe(5);
    const refused = await call(guard, send);
    expect(!refused.ok && [refused.failure.error.category, refused.failure.error.ruleId]).toEqual(["unavailable", "BREAKER-OPEN"]);
    expect(seen.calls).toBe(5);
    expect(guard.held().breaker).toBe("open");
  });

  it("counts one failure for a call however many retries it made", async () => {
    const { send, seen } = sender(DOWN);
    const guard = createWiderGuard({ lowerLimits: FAST });
    for (let n = 0; n < 4; n += 1) await call(guard, send);
    expect(seen.calls).toBe(12);
    expect(guard.held().breaker).toBe("closed");
  });

  it("closes again after the open period, and a success resets the count", async () => {
    const down = sender(DOWN);
    const guard = createWiderGuard({ lowerLimits: { ...FAST, retryLimit: 0, breakerOpenMilliseconds: 30 } });
    for (let n = 0; n < 5; n += 1) await call(guard, down.send);
    expect(guard.held().breaker).toBe("open");
    await new Promise((resolve) => setTimeout(resolve, 60));
    const up = sender(OK);
    expect((await call(guard, up.send)).ok).toBe(true);
    expect(guard.held().breaker).toBe("closed");
    for (let n = 0; n < 4; n += 1) await call(guard, down.send);
    expect(guard.held().breaker).toBe("closed");
  });

  it("does not count an answer the target gave (bad data, forbidden) as the target being down", async () => {
    const { send } = sender(reply(400));
    const guard = createWiderGuard({ lowerLimits: { ...FAST, retryLimit: 0 } });
    for (let n = 0; n < 8; n += 1) expect((await call(guard, send)).ok).toBe(true);
    expect(guard.held().breaker).toBe("closed");
  });
});

describe("T-RATE-01 the per-user limiter", () => {
  it("with 4 a minute (2 a user) holds back the third call for a user without sending it, and leaves another user alone", async () => {
    const { send, seen } = sender(OK);
    const guard = createWiderGuard({ requestLimit: { requests: 4, unit: "minute" } });
    expect((await call(guard, send, { user: "user-1" })).ok).toBe(true);
    expect((await call(guard, send, { user: "user-1" })).ok).toBe(true);
    const held = await call(guard, send, { user: "user-1" });
    expect(!held.ok && held.failure.error.category).toBe("throttled");
    expect(!held.ok && held.failure.error.retryAfterMilliseconds).toBeGreaterThan(0);
    expect(seen.calls).toBe(2);
    expect((await call(guard, send, { user: "user-2" })).ok).toBe(true);
    expect(guard.held().requestsByUser).toEqual({ "user-1": 2, "user-2": 1 });
  });

  it("refuses a limit of less than 2, which cannot be halved", () => {
    expect(() => createWiderGuard({ requestLimit: { requests: 1, unit: "minute" } })).toThrow();
  });
});
