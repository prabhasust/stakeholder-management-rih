// The proxy's faults (FR-026, SIM-DIR-02, PD-10). One fault per scenario run, selected by the `x-scenario-run-id` header
// on each call, so one run's fault never changes another run's calls (FR-015, TM-15).
export type ProxyFaultMode = "none" | "error" | "throttled" | "slow";

/** `error` is "service unavailable" (proposal P-03). */
export const ERROR_FAULT_STATUS = 503;
/** `throttled` carries a retry time of 30 seconds, the same as F-002's throttled mock fault (proposal P-03). */
export const THROTTLED_RETRY_AFTER_SECONDS = 30;
/** `slow` holds the call for 10 seconds, then forwards it. */
export const SLOW_FAULT_MILLISECONDS = 10_000;

export function isProxyFaultMode(value: unknown): value is ProxyFaultMode {
  return value === "none" || value === "error" || value === "throttled" || value === "slow";
}

export class ProxyFaults {
  private readonly byRun = new Map<string, Exclude<ProxyFaultMode, "none">>();

  /** Setting a mode replaces the run's earlier one; `none` clears it. */
  public set(scenarioRunId: string, mode: ProxyFaultMode): void {
    if (mode === "none") this.byRun.delete(scenarioRunId);
    else this.byRun.set(scenarioRunId, mode);
  }

  /** The fault in force for a run; a call with no run has none. */
  public get(scenarioRunId: string | undefined): ProxyFaultMode {
    return (scenarioRunId === undefined ? undefined : this.byRun.get(scenarioRunId)) ?? "none";
  }

  /** One entry per run that has a fault; a run with none is absent. */
  public active(): Array<{ scenarioRunId: string; mode: Exclude<ProxyFaultMode, "none"> }> {
    return [...this.byRun].map(([scenarioRunId, mode]) => ({ scenarioRunId, mode }));
  }
}
