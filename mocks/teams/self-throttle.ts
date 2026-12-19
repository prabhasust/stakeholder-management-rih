// TM-04, the Teams mock's own request limit (Proposal P-03, DEC-F032-07). SYS-003 records no Teams limit, so the mock
// uses the value F-017 chose for the Outlook mocks (DEC-F017-06): more than 30 requests in 1,000 ms get 429 with
// Retry-After 1. One simulated Graph limit is used across the Graph mocks. It is a setting of the mock: a test gives its own.

export interface RequestLimit {
  requests: number;
  perMilliseconds: number;
  retryAfterSeconds: number;
}

/** The default limit, with the reason it is only a Proposal. */
export const DEFAULT_REQUEST_LIMIT: RequestLimit & { label: "Proposal"; reason: string } = {
  requests: 30,
  perMilliseconds: 1000,
  retryAfterSeconds: 1,
  label: "Proposal",
  reason: "SIM v1.5 gives no Teams value; this is the value F-017 chose for the Outlook mocks, so one simulated Graph limit is used (P-03, DEC-F017-06). Teams' real limit is measured in the sandbox and by F-036.",
};

/** Counts calls in a sliding window. The key is the run, so runs never share a count. */
export class RequestLimiter {
  private readonly calls = new Map<string, number[]>();

  public constructor(private readonly limit: RequestLimit) {}

  /** True when this call may go ahead; false when it is over the limit. */
  public allow(runId: string, nowMilliseconds: number): boolean {
    const windowStart = nowMilliseconds - this.limit.perMilliseconds;
    const recent = (this.calls.get(runId) ?? []).filter((at) => at > windowStart);
    const allowed = recent.length < this.limit.requests;
    if (allowed) recent.push(nowMilliseconds);
    this.calls.set(runId, recent);
    return allowed;
  }

  /** Forgets the counts of one run (reset or end). */
  public clearRun(runId: string): void {
    this.calls.delete(runId);
  }
}
