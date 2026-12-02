// Per-run simulated clock (FR-005, research R4). One mock run owns one clock, so two scenario runs never share a time.

export type ClockSetResult = { ok: true } | { ok: false; reason: "time-backwards" | "invalid-clock" };

interface ClockState {
  simulatedTime: string;
  simulatedMs: number;
  rate: number;
  setAt: number;
}

/** Mock "now" is simulatedTime + (real now − time it was set) × rate. */
export class SimulatedClock {
  private state: ClockState | undefined;

  /** `realNow` is injected so tests move time without waiting. */
  public constructor(private readonly realNow: () => number = Date.now) {}

  public set(simulatedTime: string, rate: number): ClockSetResult {
    const simulatedMs = Date.parse(simulatedTime);
    if (Number.isNaN(simulatedMs) || !(rate >= 0 && rate <= 10000)) return { ok: false, reason: "invalid-clock" };
    // Compared with the time last set, not the time it has since run on to, so scheduling jitter never refuses an event.
    if (this.state && simulatedMs < this.state.simulatedMs) return { ok: false, reason: "time-backwards" };
    this.state = { simulatedTime, simulatedMs, rate, setAt: this.realNow() };
    return { ok: true };
  }

  public now(): Date | undefined {
    if (!this.state) return undefined;
    return new Date(this.state.simulatedMs + (this.realNow() - this.state.setAt) * this.state.rate);
  }

  public read(): { simulatedTime: string; rate: number } | undefined {
    return this.state ? { simulatedTime: this.state.simulatedTime, rate: this.state.rate } : undefined;
  }

  public clear(): void {
    this.state = undefined;
  }
}
