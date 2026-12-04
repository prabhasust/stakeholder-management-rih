// F-013, found by T030's throttled save (Story 4 scenario 4, FR-025). The records mock answers 429 with Retry-After 30 s,
// and CON-08's whole-call budget is 30 s. When the 429 comes back within the same millisecond, the time left is exactly
// 30 s. Waiting that long can never reach a retry, so the call must end as `throttled` at once; before the fix it waited
// the whole budget and ended as a timeout, which the user saw as "The hub could not confirm the change." instead of
// "The hub is busy right now." (Observed in the e2e log: listRecords, outcome timeout, 30,002 ms, retryCount 0).
// The fix is one comparison in F-002's connectors/shared/retry.ts; see implementation-notes.md, PROPOSAL CR-F013-04.
import { afterEach, describe, expect, it, vi } from "vitest";
import { retryConnectorCall } from "../../connectors/shared/retry";

afterEach(() => { vi.useRealTimers(); });

describe("a Retry-After equal to the time left", () => {
  it("ends the call as throttled after one attempt, without waiting", async () => {
    // The clock stands still, so no time passes between the reply and the check: the time left is the whole budget.
    vi.useFakeTimers({ toFake: ["Date"] });
    let attempts = 0;
    const throttledAtOnce = async (): Promise<never> => {
      attempts += 1;
      throw { category: "throttled", retryAfterMilliseconds: 30_000 };
    };
    await expect(retryConnectorCall(throttledAtOnce, {
      retryLimit: 2,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 30_000,
      throttledWhenRetryAfterExceedsBudget: true,
    })).rejects.toMatchObject({ category: "throttled", retryAfterMilliseconds: 30_000 });
    expect(attempts).toBe(1);
  });

  it("still waits and retries when Retry-After is shorter than the time left", async () => {
    let attempts = 0;
    const throttledOnce = async (): Promise<string> => {
      attempts += 1;
      if (attempts === 1) throw { category: "throttled", retryAfterMilliseconds: 5 };
      return "done";
    };
    await expect(retryConnectorCall(throttledOnce, {
      retryLimit: 2,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 30_000,
      throttledWhenRetryAfterExceedsBudget: true,
    })).resolves.toBe("done");
    expect(attempts).toBe(2);
  });
});
