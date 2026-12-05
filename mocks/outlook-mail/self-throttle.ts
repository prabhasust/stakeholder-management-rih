// OM-06, the Outlook mocks' own throttle (DEC-F017-06, Proposal P-05): more than 30 requests by one user in 1,000 ms
// get 429 with Retry-After 1. Both Outlook mocks use this file; the calendar mock re-exports it.

/** The self-throttle values. Proposal: no approved source gives Outlook's real limits (Q8). */
export const SELF_THROTTLE = {
  requests: 30,
  perMilliseconds: 1000,
  retryAfterSeconds: 1,
  label: "Proposal" as const,
  reason: "Microsoft does not publish a fixed per-user limit for these calls; 30 per second is low enough for a short test to reach and high enough that ordinary suites never do (P-05, Q8).",
};

/** Counts each user's calls in a sliding window. The key is the run and the user, so runs never share a count. */
export class SelfThrottle {
  private readonly calls = new Map<string, number[]>();

  /** True when this call may go ahead; false when it is the 31st within the window. */
  public allow(key: string, nowMilliseconds: number): boolean {
    const windowStart = nowMilliseconds - SELF_THROTTLE.perMilliseconds;
    const recent = (this.calls.get(key) ?? []).filter((at) => at > windowStart);
    if (recent.length >= SELF_THROTTLE.requests) {
      this.calls.set(key, recent);
      return false;
    }
    recent.push(nowMilliseconds);
    this.calls.set(key, recent);
    return true;
  }

  /** Forgets the counts of one run (reset or end). */
  public clearRun(runId: string): void {
    for (const key of this.calls.keys()) if (key.startsWith(`${runId}|`)) this.calls.delete(key);
  }
}
